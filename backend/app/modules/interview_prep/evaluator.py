from typing import List, Dict
from app.core.logging import get_logger
from app.services.ai_orchestrator import sanitize_json_response
from .llm.orchestrator import LLMOrchestrator
from .prompts import build_evaluation_prompt
from .schemas import EvaluationResponse

logger = get_logger(__name__)

class InterviewEvaluator:
    def __init__(self):
        self.orchestrator = LLMOrchestrator()

    async def evaluate_session(self, qa_history: List[Dict]) -> EvaluationResponse:
        """Evaluates the candidate's performance across all questions."""
        prompt = build_evaluation_prompt(qa_history)
        content, _ = await self.orchestrator.generate(prompt)
        
        parsed = sanitize_json_response(content)
        if not parsed:
            raise ValueError("Evaluator returned invalid JSON")
        
        return EvaluationResponse(**parsed)
