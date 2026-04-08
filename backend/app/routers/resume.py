"""Resume router - upload and manage resumes."""

from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.security import get_current_user
from app.core.config import settings
from app.core.logging import get_logger
from app.db.mongodb import get_database
from app.services.parser_service import parse_resume_file, parse_manual_input
from app.schemas.resume_schema import (
    ResumeUploadResponse,
    ManualResumeInput,
    ResumeListItem,
)

logger = get_logger(__name__)
router = APIRouter()


def _validate_file(file: UploadFile) -> str:
    name = file.filename or ""
    ext = name.rsplit(".", 1)[-1].lower() if "." in name else ""
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type not allowed. Supported: {', '.join(settings.ALLOWED_EXTENSIONS)}",
        )
    return ext


@router.post("/upload", response_model=ResumeUploadResponse)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """Upload and parse a resume file (PDF or DOCX)."""
    ext = _validate_file(file)
    file_bytes = await file.read()
    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024

    if len(file_bytes) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File too large. Maximum size: {settings.MAX_FILE_SIZE_MB}MB",
        )

    parsed = await parse_resume_file(file_bytes, ext)
    clerk_user_id = current_user["clerk_user_id"]

    doc = {
        "clerk_user_id": clerk_user_id,
        "user_id": clerk_user_id,
        "input_type": "upload",
        "file_name": file.filename,
        "file_size": len(file_bytes),
        "file_type": ext,
        "parsed_data": parsed.model_dump(),
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
    }

    result = await db["resumes"].insert_one(doc)
    resume_id = str(result.inserted_id)
    logger.info(f"Resume uploaded: {resume_id} by {clerk_user_id}")

    return ResumeUploadResponse(
        resume_id=resume_id,
        message="Resume uploaded and parsed successfully",
        parsed_data=parsed,
    )


@router.post("/manual", response_model=ResumeUploadResponse)
async def submit_manual_resume(
    data: ManualResumeInput,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """Submit resume via structured manual form."""
    parsed = parse_manual_input(data.model_dump())
    clerk_user_id = current_user["clerk_user_id"]

    doc = {
        "clerk_user_id": clerk_user_id,
        "user_id": clerk_user_id,
        "input_type": "manual",
        "file_name": None,
        "file_size": None,
        "file_type": None,
        "parsed_data": parsed.model_dump(),
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
    }

    result = await db["resumes"].insert_one(doc)
    resume_id = str(result.inserted_id)

    return ResumeUploadResponse(
        resume_id=resume_id,
        message="Resume submitted successfully",
        parsed_data=parsed,
    )


@router.get("", response_model=List[ResumeListItem])
@router.get("/", response_model=List[ResumeListItem])
async def list_resumes(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
    skip: int = 0,
    limit: int = 20,
):
    """List user's resumes."""
    clerk_user_id = current_user["clerk_user_id"]
    cursor = (
        db["resumes"]
        .find({
            "$or": [
                {"clerk_user_id": clerk_user_id},
                {"user_id": clerk_user_id},
            ]
        })
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )
    resumes = await cursor.to_list(length=limit)

    return [
        ResumeListItem(
            resume_id=str(r["_id"]),
            input_type=r.get("input_type", "upload"),
            file_name=r.get("file_name"),
            created_at=r["created_at"],
            skills_count=len(r.get("parsed_data", {}).get("skills", [])),
            years_experience=r.get("parsed_data", {}).get("years_experience", 0),
        )
        for r in resumes
    ]


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_resume(
    resume_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """Delete a resume."""
    clerk_user_id = current_user["clerk_user_id"]
    try:
        oid = ObjectId(resume_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid resume ID")

    doc = await db["resumes"].find_one({"_id": oid})
    if not doc:
        raise HTTPException(status_code=404, detail="Resume not found")

    if doc.get("clerk_user_id") != clerk_user_id and doc.get("user_id") != clerk_user_id:
        raise HTTPException(status_code=404, detail="Resume not found")

    await db["resumes"].delete_one({"_id": oid})