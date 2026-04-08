"""Analysis router - create and retrieve analyses."""

from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, status
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.security import get_current_user
from app.core.logging import get_logger
from app.db.mongodb import get_database
from app.services.analyzer_service import run_analysis
from app.schemas.analysis_schema import (
    AnalysisRequest,
    AnalysisResponse,
    AnalysisListItem,
    AnalysisResultResponse,
)

logger = get_logger(__name__)
router = APIRouter()


def _serialize_analysis(doc: dict) -> AnalysisResponse:
    result = None
    if doc.get("result"):
        result = AnalysisResultResponse(**doc["result"])

    return AnalysisResponse(
        analysis_id=str(doc["_id"]),
        status=doc.get("status", "pending"),
        result=result,
        error_message=doc.get("error_message"),
        ai_provider_used=doc.get("ai_provider_used"),
        processing_time_ms=doc.get("processing_time_ms"),
        created_at=doc["created_at"],
        completed_at=doc.get("completed_at"),
        job_title=doc.get("job_title"),
        company_name=doc.get("company_name"),
    )


def _user_owns_doc(doc: dict, clerk_user_id: str) -> bool:
    """
    Check if a document belongs to the current user.
    Handles both old docs (user_id = MongoDB string) and
    new docs (clerk_user_id = Clerk user string).
    """
    # Primary: match clerk_user_id field (new documents)
    if doc.get("clerk_user_id") == clerk_user_id:
        return True
    # Fallback: match user_id field (may equal clerk_user_id in new docs,
    # or may be old MongoDB _id string in legacy docs — still try)
    if doc.get("user_id") == clerk_user_id:
        return True
    return False


# ── LIST must be declared BEFORE /{analysis_id} ──────────────────────────────

@router.get("", response_model=List[AnalysisListItem])
@router.get("/", response_model=List[AnalysisListItem])
async def list_analyses(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
    skip: int = 0,
    limit: int = 20,
):
    """List user's past analyses."""
    clerk_user_id = current_user["clerk_user_id"]

    # Query matches both old (user_id field) and new (clerk_user_id field) docs
    cursor = (
        db["analyses"]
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
    docs = await cursor.to_list(length=limit)

    return [
        AnalysisListItem(
            analysis_id=str(d["_id"]),
            status=d.get("status", "pending"),
            score=d.get("result", {}).get("score") if d.get("result") else None,
            job_title=d.get("job_title"),
            company_name=d.get("company_name"),
            created_at=d["created_at"],
        )
        for d in docs
    ]


@router.post("", response_model=AnalysisResponse, status_code=status.HTTP_202_ACCEPTED)
@router.post("/", response_model=AnalysisResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_analysis(
    req: AnalysisRequest,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """Submit a new resume analysis job. Processes asynchronously."""
    clerk_user_id = current_user["clerk_user_id"]

    try:
        resume_oid = ObjectId(req.resume_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid resume ID")

    resume = await db["resumes"].find_one({"_id": resume_oid})
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    # Verify ownership
    if not _user_owns_doc(resume, clerk_user_id):
        logger.warning(
            f"Ownership check failed for resume {req.resume_id}: "
            f"clerk_user_id={clerk_user_id}, "
            f"doc.clerk_user_id={resume.get('clerk_user_id')}, "
            f"doc.user_id={resume.get('user_id')}"
        )
        raise HTTPException(status_code=404, detail="Resume not found")

    doc = {
        "clerk_user_id": clerk_user_id,
        "user_id": clerk_user_id,
        "resume_id": req.resume_id,
        "job_description": req.job_description,
        "job_title": req.job_title,
        "company_name": req.company_name,
        "status": "pending",
        "result": None,
        "error_message": None,
        "ai_provider_used": None,
        "processing_time_ms": None,
        "created_at": datetime.now(timezone.utc),
        "completed_at": None,
    }

    result = await db["analyses"].insert_one(doc)
    analysis_id = str(result.inserted_id)

    background_tasks.add_task(run_analysis, analysis_id, db)
    logger.info(f"Analysis queued: {analysis_id} for clerk_user_id={clerk_user_id}")
    doc["_id"] = result.inserted_id

    return _serialize_analysis(doc)


@router.get("/{analysis_id}", response_model=AnalysisResponse)
async def get_analysis(
    analysis_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """Get analysis by ID."""
    clerk_user_id = current_user["clerk_user_id"]

    try:
        oid = ObjectId(analysis_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid analysis ID")

    # Fetch by _id only — then verify ownership in Python
    # This avoids MongoDB query type-mismatch issues with mixed user_id formats
    doc = await db["analyses"].find_one({"_id": oid})

    if not doc:
        logger.warning(f"Analysis {analysis_id} not found in DB")
        raise HTTPException(status_code=404, detail="Analysis not found")

    if not _user_owns_doc(doc, clerk_user_id):
        logger.warning(
            f"Ownership check failed for analysis {analysis_id}: "
            f"clerk_user_id={clerk_user_id}, "
            f"doc.clerk_user_id={doc.get('clerk_user_id')}, "
            f"doc.user_id={doc.get('user_id')}"
        )
        raise HTTPException(status_code=404, detail="Analysis not found")

    return _serialize_analysis(doc)


@router.delete("/{analysis_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_analysis(
    analysis_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """Delete an analysis."""
    clerk_user_id = current_user["clerk_user_id"]

    try:
        oid = ObjectId(analysis_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid analysis ID")

    doc = await db["analyses"].find_one({"_id": oid})
    if not doc or not _user_owns_doc(doc, clerk_user_id):
        raise HTTPException(status_code=404, detail="Analysis not found")

    await db["analyses"].delete_one({"_id": oid})