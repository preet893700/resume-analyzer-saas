import httpx
from app.core.config import settings
from app.core.logging import get_logger
from .base import BaseLLMProvider

logger = get_logger(__name__)

class OllamaProvider(BaseLLMProvider):
    async def generate(self, prompt: str) -> str:
        async with httpx.AsyncClient(timeout=settings.OLLAMA_TIMEOUT) as client:
            try:
                response = await client.post(
                    f"{settings.OLLAMA_BASE_URL}/api/generate",
                    json={
                        "model": settings.OLLAMA_MODEL,
                        "prompt": prompt,
                        "stream": False,
                    },
                )
                response.raise_for_status()
                data = response.json()
                return data.get("response", "")
            except Exception as e:
                logger.error(f"Ollama generation failed: {e}")
                raise
