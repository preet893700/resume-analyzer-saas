from typing import Tuple
from app.core.logging import get_logger
from .ollama_provider import OllamaProvider
from .fallback_provider import GeminiProvider

logger = get_logger(__name__)

class LLMOrchestrator:
    def __init__(self):
        self.primary = OllamaProvider()
        self.fallback = GeminiProvider()

    async def generate(self, prompt: str) -> Tuple[str, str]:
        """
        Generates content using primary provider, falling back on error.
        Returns (content, provider_name)
        """
        try:
            logger.info("Interprep: Trying primary provider (Ollama)")
            content = await self.primary.generate(prompt)
            if not content:
                raise ValueError("Ollama returned empty response")
            return content, "ollama"
        except Exception as e:
            logger.warning(f"Interprep: Ollama failed ({e}), trying fallback (Gemini)")
            try:
                content = await self.fallback.generate(prompt)
                return content, "gemini"
            except Exception as e2:
                logger.error(f"Interprep: Fallback also failed ({e2})")
                raise Exception("Both AI providers failed.")
