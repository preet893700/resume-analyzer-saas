"""Analysis MongoDB model."""

from pydantic import BaseModel, Field
from datetime import datetime, timezone
from typing import Optional, List, Literal


class AnalysisResultModel(BaseModel):
    score: float = Field(ge=0, le=100)
    skill_match_percentage: float = Field(ge=0, le=100)
    missing_skills: List[str]
    matched_skills: List[str]
    experience_gap_years: float
    ats_score: float = Field(ge=0, le=100)
    keyword_density_score: float = Field(ge=0, le=100)
    improvement_suggestions: List[str]
    ai_explanation: Optional[str] = None


class AnalysisModel(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    user_id: str
    clerk_user_id: str
    resume_id: str

    job_description: str
    job_title: Optional[str] = None
    company_name: Optional[str] = None

    status: Literal["pending", "processing", "completed", "failed"] = "pending"
    result: Optional[AnalysisResultModel] = None
    error_message: Optional[str] = None

    ai_provider_used: Optional[str] = None  # which provider succeeded
    processing_time_ms: Optional[float] = None

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed_at: Optional[datetime] = None

    class Config:
        populate_by_name = True