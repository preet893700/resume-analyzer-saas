"""
AI Orchestrator - Multi-LLM fallback with circuit breaker.
Priority: Ollama → Gemini → OpenAI
"""

import asyncio
import json
import time
from typing import Optional, Tuple
from enum import Enum

import httpx
from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)

# ─── Circuit Breaker State ────────────────────────────────────────────────────

class CircuitState(Enum):
    CLOSED = "closed"    # normal operation
    OPEN = "open"        # failing, skip provider
    HALF_OPEN = "half_open"  # testing recovery


class CircuitBreaker:
    def __init__(self, threshold: int, reset_timeout: int):
        self.threshold = threshold
        self.reset_timeout = reset_timeout
        self.failure_count = 0
        self.last_failure_time: float = 0
        self.state = CircuitState.CLOSED

    def is_available(self) -> bool:
        if self.state == CircuitState.CLOSED:
            return True
        if self.state == CircuitState.OPEN:
            if time.time() - self.last_failure_time > self.reset_timeout:
                self.state = CircuitState.HALF_OPEN
                return True
            return False
        return True  # HALF_OPEN

    def record_success(self):
        self.failure_count = 0
        self.state = CircuitState.CLOSED

    def record_failure(self):
        self.failure_count += 1
        self.last_failure_time = time.time()
        if self.failure_count >= self.threshold:
            self.state = CircuitState.OPEN
            logger.warning(f"Circuit breaker OPENED after {self.failure_count} failures")


# Initialize circuit breakers per provider
_circuit_breakers = {
    "ollama": CircuitBreaker(
        settings.CIRCUIT_BREAKER_THRESHOLD,
        settings.CIRCUIT_BREAKER_RESET_TIMEOUT,
    ),
    "gemini": CircuitBreaker(
        settings.CIRCUIT_BREAKER_THRESHOLD,
        settings.CIRCUIT_BREAKER_RESET_TIMEOUT,
    ),
    "openai": CircuitBreaker(
        settings.CIRCUIT_BREAKER_THRESHOLD,
        settings.CIRCUIT_BREAKER_RESET_TIMEOUT,
    ),
}

# ─── Response Schema ──────────────────────────────────────────────────────────

REQUIRED_AI_FIELDS = {"improvement_suggestions", "ai_explanation"}

def validate_ai_response(data: dict) -> bool:
    """Validate that AI response contains required fields."""
    return all(k in data for k in REQUIRED_AI_FIELDS)


def sanitize_json_response(raw: str) -> Optional[dict]:
    """Extract and parse JSON from LLM response."""
    raw = raw.strip()

    # Remove markdown code fences
    if raw.startswith("```"):
        lines = raw.split("\n")
        lines = [l for l in lines if not l.startswith("```")]
        raw = "\n".join(lines).strip()

    try:
        data = json.loads(raw)
        return data if isinstance(data, dict) else None
    except json.JSONDecodeError:
        # Try to find JSON object within text
        import re
        match = re.search(r"\{.*\}", raw, re.DOTALL)
        if match:
            try:
                return json.loads(match.group())
            except json.JSONDecodeError:
                return None
    return None


# ─── Provider Implementations ─────────────────────────────────────────────────

async def call_ollama(prompt: str) -> dict:
    """Call Ollama local LLM."""
    async with httpx.AsyncClient(timeout=settings.OLLAMA_TIMEOUT) as client:
        response = await client.post(
            f"{settings.OLLAMA_BASE_URL}/api/generate",
            json={
                "model": settings.OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "format": "json",
            },
        )
        response.raise_for_status()
        data = response.json()
        raw = data.get("response", "")
        if not raw:
            raise ValueError("Empty response from Ollama")

        parsed = sanitize_json_response(raw)
        if not parsed:
            raise ValueError("Ollama returned invalid JSON")
        if not validate_ai_response(parsed):
            raise ValueError(f"Ollama response missing required fields")
        return parsed


async def call_gemini(prompt: str) -> dict:
    """Call Google Gemini API."""
    if not settings.GEMINI_API_KEY:
        raise ValueError("Gemini API key not configured")

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent"

    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            url,
            params={"key": settings.GEMINI_API_KEY},
            json={
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {
                    "temperature": 0.3,
                    "responseMimeType": "application/json",
                },
            },
        )
        response.raise_for_status()
        data = response.json()

        raw = (
            data.get("candidates", [{}])[0]
            .get("content", {})
            .get("parts", [{}])[0]
            .get("text", "")
        )
        if not raw:
            raise ValueError("Empty response from Gemini")

        parsed = sanitize_json_response(raw)
        if not parsed:
            raise ValueError("Gemini returned invalid JSON")
        if not validate_ai_response(parsed):
            raise ValueError("Gemini response missing required fields")
        return parsed


async def call_openai(prompt: str) -> dict:
    """Call OpenAI API."""
    if not settings.OPENAI_API_KEY:
        raise ValueError("OpenAI API key not configured")

    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
            json={
                "model": settings.OPENAI_MODEL,
                "messages": [
                    {
                        "role": "system",
                        "content": "You are a professional resume analyst. Always respond with valid JSON only.",
                    },
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.3,
                "response_format": {"type": "json_object"},
            },
        )
        response.raise_for_status()
        data = response.json()

        raw = data["choices"][0]["message"]["content"]
        parsed = sanitize_json_response(raw)
        if not parsed:
            raise ValueError("OpenAI returned invalid JSON")
        if not validate_ai_response(parsed):
            raise ValueError("OpenAI response missing required fields")
        return parsed


# ─── Orchestrator ─────────────────────────────────────────────────────────────

PROVIDERS = [
    ("ollama", call_ollama),
    ("gemini", call_gemini),
    ("openai", call_openai),
]

MAX_RETRIES = 2


async def get_ai_suggestions(prompt: str) -> Tuple[dict, str]:
    """
    Orchestrate AI calls with fallback and circuit breaker.
    Returns: (result_dict, provider_name)
    Raises: Exception if all providers fail.
    """
    last_error = None

    for provider_name, provider_fn in PROVIDERS:
        breaker = _circuit_breakers[provider_name]

        if not breaker.is_available():
            logger.info(f"Skipping {provider_name} - circuit breaker OPEN")
            continue

        for attempt in range(1, MAX_RETRIES + 1):
            try:
                logger.info(f"Trying {provider_name} (attempt {attempt}/{MAX_RETRIES})")
                result = await provider_fn(prompt)
                breaker.record_success()
                logger.info(f"AI response from {provider_name}")
                return result, provider_name

            except (httpx.TimeoutException, asyncio.TimeoutError) as e:
                logger.warning(f"{provider_name} timeout (attempt {attempt}): {e}")
                last_error = e
                breaker.record_failure()
                if attempt < MAX_RETRIES:
                    await asyncio.sleep(0.5 * attempt)

            except Exception as e:
                logger.warning(f"{provider_name} error (attempt {attempt}): {e}")
                last_error = e
                breaker.record_failure()
                break  # Don't retry non-timeout errors

    raise Exception(
        f"All AI providers failed. Last error: {last_error}"
    )


def build_analysis_prompt(
    resume_structured: dict,
    jd_structured: dict,
    matched_skills: list,
    missing_skills: list,
    experience_gap: float,
) -> str:
    """Build the prompt sent to AI - only asks for suggestions, NOT scoring."""
    return f"""You are a professional resume analyst and career coach.

Given the following structured comparison between a candidate's resume and a job description, provide actionable improvement suggestions and a brief explanation.

RESUME DATA:
- Skills: {resume_structured.get('skills', [])}
- Years Experience: {resume_structured.get('years_experience', 0)}
- Roles: {resume_structured.get('roles', [])}
- Education: {resume_structured.get('education', [])}

JOB DESCRIPTION DATA:
- Required Skills: {jd_structured.get('skills', [])}
- Roles Targeted: {jd_structured.get('roles', [])}

COMPUTED ANALYSIS:
- Matched Skills: {matched_skills}
- Missing Skills: {missing_skills}
- Experience Gap: {experience_gap} years (positive = under-qualified)

Respond with ONLY valid JSON in this exact format:
{{
  "improvement_suggestions": [
    "Specific, actionable suggestion 1",
    "Specific, actionable suggestion 2",
    "Specific, actionable suggestion 3",
    "Specific, actionable suggestion 4",
    "Specific, actionable suggestion 5"
  ],
  "ai_explanation": "2-3 sentence professional summary of the candidate's fit for this role and top priorities."
}}

Be specific, professional, and constructive. Focus on the most impactful improvements."""