"""Resume MongoDB model."""

from pydantic import BaseModel, Field
from datetime import datetime, timezone
from typing import Optional, List, Literal


class ResumeModel(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    user_id: str  # MongoDB user _id
    clerk_user_id: str

    # Input type
    input_type: Literal["upload", "linkedin", "manual"] = "upload"

    # File info (for upload)
    file_name: Optional[str] = None
    file_size: Optional[int] = None
    file_type: Optional[str] = None  # pdf | docx
    file_content: Optional[str] = None  # raw extracted text

    # Structured extracted data
    parsed_data: Optional[dict] = None

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Config:
        populate_by_name = True