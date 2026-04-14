from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.security import get_current_user
from app.db.mongodb import get_database
from app.core.logging import get_logger

from .schemas import (
    AnalysisRequest, AnalysisResponse, 
    SessionStartRequest, SessionStartResponse,
    SessionStartRequest, SessionStartResponse,
    AnswerRequest, AnswerResponse,
    EvaluationResponse, InterviewSessionListItem
)
from .service import InterviewPrepService
from .session_manager import SessionManager
from .evaluator import InterviewEvaluator

logger = get_logger(__name__)
router = APIRouter()

@router.post("/analyze", response_model=AnalysisResponse)
async def analyze_jd(
    req: AnalysisRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Analyze JD and generate question bank."""
    service = InterviewPrepService(db)
    return await service.run_full_analysis(current_user["clerk_user_id"], req)

@router.post("/start", response_model=SessionStartResponse)
async def start_session(
    req: SessionStartRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Initiate an interview session."""
    clerk_id = current_user["clerk_user_id"]
    
    # Fetch analysis to get questions
    analysis = await db["interview_preps"].find_one({"_id": req.analysis_id})
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")
    
    if analysis["clerk_user_id"] != clerk_id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Combine questions but limit to a reasonable number (e.g., 10) to ensure high-quality AI analysis
    # We take a mix of overall and targeted questions
    o_qs = analysis.get("overall_questions", [])[:5]
    t_qs = analysis.get("missing_skill_questions", [])[:5]
    all_questions = o_qs + t_qs
    
    if not all_questions:
        raise HTTPException(status_code=400, detail="No questions generated for this analysis")

    manager = SessionManager(db)
    session_id = await manager.create_session(
        clerk_id, 
        req.analysis_id, 
        all_questions,
        job_title=analysis.get("metadata", {}).get("job_title", "Untitled Interview"),
        company_name=analysis.get("metadata", {}).get("company_name", "N/A")
    )
    
    return SessionStartResponse(
        session_id=session_id,
        first_question=all_questions[0]
    )

@router.post("/answer", response_model=AnswerResponse)
async def submit_answer(
    req: AnswerRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Submit an answer and get the next question."""
    manager = SessionManager(db)
    session = await manager.get_session(req.session_id)
    
    if not session or session["clerk_user_id"] != current_user["clerk_user_id"]:
        raise HTTPException(status_code=404, detail="Session not found")

    if session["status"] == "completed":
        return AnswerResponse(next_question=None, completed=True)

    completed = await manager.add_answer(req.session_id, req.answer)
    
    next_q = None
    if not completed:
        idx = session["current_question_index"] + 1
        next_q = session["questions"][idx]

    return AnswerResponse(next_question=next_q, completed=completed)

@router.get("/evaluate/{session_id}", response_model=EvaluationResponse)
async def evaluate_interview(
    session_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Generate final evaluation for a completed session."""
    manager = SessionManager(db)
    session = await manager.get_session(session_id)
    
    if not session or session["clerk_user_id"] != current_user["clerk_user_id"]:
        raise HTTPException(status_code=404, detail="Session not found")

    if not session["answers"]:
        raise HTTPException(status_code=400, detail="No answers to evaluate")

    # Return existing evaluation if available to avoid re-running LLM
    if session.get("evaluation"):
        return session["evaluation"]

    evaluator = InterviewEvaluator()
    result = await evaluator.evaluate_session(session["answers"])
    
    # Save evaluation to session doc
    await db["interview_sessions"].update_one(
        {"_id": session["_id"]},
        {"$set": {"evaluation": result.model_dump()}}
    )
    
    return result

@router.get("/sessions", response_model=List[InterviewSessionListItem])
async def list_sessions(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """List all interview sessions for the current user."""
    sessions_cursor = db["interview_sessions"].find(
        {"clerk_user_id": current_user["clerk_user_id"]}
    ).sort("created_at", -1)
    
    sessions = await sessions_cursor.to_list(length=100)
    
    return [
        InterviewSessionListItem(
            session_id=str(s["_id"]),
            job_title=s.get("job_title", "Untitled Interview"),
            company_name=s.get("company_name", "N/A"),
            status=s.get("status", "active"),
            score=s.get("evaluation", {}).get("score") if s.get("evaluation") else None,
            created_at=s["created_at"]
        ) for s in sessions
    ]
