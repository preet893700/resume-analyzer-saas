import asyncio
import uuid
import json
from datetime import datetime, timezone
from typing import List, Dict, Any, Tuple

from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.logging import get_logger
from app.services.ai_orchestrator import sanitize_json_response
from .llm.orchestrator import LLMOrchestrator
from .prompts import build_overall_questions_prompt, build_skill_gap_prompt
from .schemas import AnalysisRequest, AnalysisResponse, SkillGapItem

logger = get_logger(__name__)

class InterviewPrepService:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.orchestrator = LLMOrchestrator()

    async def run_full_analysis(self, user_id: str, req: AnalysisRequest) -> AnalysisResponse:
        """Runs parallel analysis for overall and skill-gap questions."""
        analysis_id = str(uuid.uuid4())
        
        # Define tasks for parallel execution
        tasks = [
            self._generate_overall_questions(req.job_description),
            self._generate_skill_gap_analysis(req.job_description, req.user_profile)
        ]
        
        # Execute in parallel
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        overall_data = results[0] if not isinstance(results[0], Exception) else {"questions": []}
        gap_data = results[1] if not isinstance(results[1], Exception) else {"gap_analysis": [], "targeted_questions": []}

        if isinstance(results[0], Exception):
            logger.error(f"Overall analysis failed: {results[0]}")
        if isinstance(results[1], Exception):
            logger.error(f"Skill gap analysis failed: {results[1]}")

        # Construct response
        response = AnalysisResponse(
            analysis_id=analysis_id,
            overall_questions=overall_data.get("questions", []),
            missing_skill_questions=gap_data.get("targeted_questions", []),
            skill_gap_analysis=[SkillGapItem(**item) for item in gap_data.get("gap_analysis", [])],
            metadata={
                "job_title": req.job_title,
                "company_name": req.company_name,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
        )

        # Store in DB
        doc = response.model_dump()
        doc["clerk_user_id"] = user_id
        doc["_id"] = analysis_id
        await self.db["interview_preps"].insert_one(doc)

        return response

    async def _generate_overall_questions(self, jd_text: str) -> Dict:
        prompt = build_overall_questions_prompt(jd_text)
        content, _ = await self.orchestrator.generate(prompt)
        return sanitize_json_response(content) or {"questions": []}

    async def _generate_skill_gap_analysis(self, jd_text: str, user_profile: str) -> Dict:
        prompt = build_skill_gap_prompt(jd_text, user_profile)
        content, _ = await self.orchestrator.generate(prompt)
        return sanitize_json_response(content) or {"gap_analysis": [], "targeted_questions": []}
