"""User MongoDB model."""

from pydantic import BaseModel, Field, EmailStr
from datetime import datetime, timezone
from typing import Optional, Literal
from bson import ObjectId


class UserModel(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")
    clerk_user_id: str
    email: EmailStr
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    role: Literal["user", "admin"] = "user"

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True  