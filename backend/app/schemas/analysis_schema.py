"""Analysis request/response schemas."""

from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Literal
from datetime import datetime


class AnalysisRequest(BaseModel):
    resume_id: str
    job_description: str = Field(min_length=50, max_length=10000)
    job_title: Optional[str] = Field(default=None, max_length=200)
    company_name: Optional[str] = Field(default=None, max_length=200)

    @field_validator("job_description")
    @classmethod
    def sanitize_jd(cls, v):
        return v.strip()


class AnalysisResultResponse(BaseModel):
    score: float
    skill_match_percentage: float
    missing_skills: List[str]
    matched_skills: List[str]
    experience_gap_years: float
    ats_score: float
    keyword_density_score: float
    improvement_suggestions: List[str]
    ai_explanation: Optional[str] = None


class AnalysisResponse(BaseModel):
    analysis_id: str
    status: Literal["pending", "processing", "completed", "failed"]
    result: Optional[AnalysisResultResponse] = None
    error_message: Optional[str] = None
    ai_provider_used: Optional[str] = None
    processing_time_ms: Optional[float] = None
    created_at: datetime
    completed_at: Optional[datetime] = None
    job_title: Optional[str] = None
    company_name: Optional[str] = None


class AnalysisListItem(BaseModel):
    analysis_id: str
    status: str
    score: Optional[float] = None
    job_title: Optional[str] = None
    company_name: Optional[str] = None
    created_at: datetime