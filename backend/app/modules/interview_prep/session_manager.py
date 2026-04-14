from datetime import datetime, timezone
from typing import List, Optional, Dict
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.logging import get_logger

logger = get_logger(__name__)

class SessionManager:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.collection = db["interview_sessions"]

    async def create_session(
        self, 
        clerk_user_id: str, 
        analysis_id: str, 
        questions: List[str],
        job_title: str = "Untitled Interview",
        company_name: str = "N/A"
    ) -> str:
        doc = {
            "clerk_user_id": clerk_user_id,
            "analysis_id": analysis_id,
            "job_title": job_title,
            "company_name": company_name,
            "questions": questions,
            "answers": [],
            "current_question_index": 0,
            "status": "active",
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc),
        }
        result = await self.collection.insert_one(doc)
        return str(result.inserted_id)

    async def get_session(self, session_id: str) -> Optional[dict]:
        try:
            return await self.collection.find_one({"_id": ObjectId(session_id)})
        except Exception:
            return None

    async def add_answer(self, session_id: str, answer: str):
        session = await self.get_session(session_id)
        if not session:
            raise ValueError("Session not found")

        current_index = session["current_question_index"]
        questions = session["questions"]
        
        answer_obj = {
            "question": questions[current_index],
            "answer": answer,
            "timestamp": datetime.now(timezone.utc)
        }

        new_index = current_index + 1
        is_completed = new_index >= len(questions)

        update_data = {
            "$push": {"answers": answer_obj},
            "$set": {
                "current_question_index": new_index,
                "status": "completed" if is_completed else "active",
                "updated_at": datetime.now(timezone.utc)
            }
        }

        await self.collection.update_one({"_id": ObjectId(session_id)}, update_data)
        return is_completed
