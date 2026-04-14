import httpx
from app.core.config import settings
from app.core.logging import get_logger
from .base import BaseLLMProvider

logger = get_logger(__name__)

class GeminiProvider(BaseLLMProvider):
    async def generate(self, prompt: str) -> str:
        if not settings.GEMINI_API_KEY:
            raise ValueError("Gemini API key not configured")

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_MODEL}:generateContent"

        async with httpx.AsyncClient(timeout=60) as client:
            try:
                response = await client.post(
                    url,
                    params={"key": settings.GEMINI_API_KEY},
                    json={
                        "contents": [{"parts": [{"text": prompt}]}],
                        "generationConfig": {
                            "temperature": 0.4,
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
                return raw
            except Exception as e:
                logger.error(f"Gemini generation failed: {e}")
                raise
