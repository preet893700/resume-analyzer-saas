"""Auth router - user profile and session management."""

from fastapi import APIRouter, Depends
from app.core.security import get_current_user

router = APIRouter()


@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current authenticated user profile."""
    return {
        "user_id": current_user["_id"],
        "clerk_user_id": current_user["clerk_user_id"],
        "email": current_user["email"],
        "role": current_user["role"],
        "created_at": current_user["created_at"],
    }