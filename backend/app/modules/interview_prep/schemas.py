from pydantic import BaseModel, Field
from typing import List, Optional, Dict
from datetime import datetime

# --- Analysis Models ---

class AnalysisRequest(BaseModel):
    job_description: str
    user_profile: Optional[str] = None
    job_title: Optional[str] = None
    company_name: Optional[str] = None

class SkillGapItem(BaseModel):
    skill: str
    gap_type: str  # "missing", "partial", "present"
    context: str

class AnalysisResponse(BaseModel):
    analysis_id: str
    overall_questions: List[str]
    missing_skill_questions: List[str]
    skill_gap_analysis: List[SkillGapItem]
    metadata: Dict = {}

# --- Session Models ---

class SessionStartRequest(BaseModel):
    analysis_id: str

class SessionStartResponse(BaseModel):
    session_id: str
    first_question: str

class AnswerRequest(BaseModel):
    session_id: str
    answer: str

class AnswerResponse(BaseModel):
    next_question: Optional[str]
    completed: bool

# --- Evaluation Models ---

class FeedbackItem(BaseModel):
    question: str
    user_answer: str
    evaluation: str
    ideal_answer: str

class EvaluationResponse(BaseModel):
    score: float
    strengths: List[str]
    weaknesses: List[str]
    improvement_areas: List[str]
    detailed_feedback: List[FeedbackItem]
    hiring_readiness: str

class InterviewSessionListItem(BaseModel):
    session_id: str
    job_title: Optional[str] = "Untitled Interview"
    company_name: Optional[str] = "N/A"
    status: str
    score: Optional[float] = None
    created_at: datetime
