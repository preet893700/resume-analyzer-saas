"""Resume request/response schemas."""

from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Literal
from datetime import datetime


class ParsedResumeData(BaseModel):
    """Structured data extracted from a resume."""
    skills: List[str] = []
    years_experience: float = 0.0
    roles: List[str] = []
    education: List[str] = []
    keywords: List[str] = []
    raw_text: Optional[str] = None


class ResumeUploadResponse(BaseModel):
    resume_id: str
    message: str
    parsed_data: Optional[ParsedResumeData] = None


class ManualResumeInput(BaseModel):
    """Manual structured resume input."""
    full_name: str = Field(min_length=1, max_length=200)
    email: str
    skills: List[str] = Field(min_length=1)
    years_experience: float = Field(ge=0, le=60)
    roles: List[str] = []
    education: List[str] = []
    summary: Optional[str] = None

    @field_validator("skills")
    @classmethod
    def validate_skills(cls, v):
        return [s.strip() for s in v if s.strip()]


class ResumeListItem(BaseModel):
    resume_id: str
    input_type: str
    file_name: Optional[str] = None
    created_at: datetime
    skills_count: int = 0
    years_experience: float = 0.0