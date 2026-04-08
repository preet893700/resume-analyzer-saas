"""
Analyzer service - coordinates the full analysis pipeline.
1. Parse JD
2. Compute deterministic scores
3. Get AI suggestions
4. Assemble final result
"""

import time
from datetime import datetime, timezone
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.logging import get_logger
from app.services.jd_parser import parse_job_description
from app.services.ai_orchestrator import get_ai_suggestions, build_analysis_prompt
from app.utils.scoring import (
    compute_skill_match,
    compute_experience_gap,
    compute_keyword_density,
    compute_ats_score,
    compute_composite_score,
)
from app.models.analysis import AnalysisResultModel

logger = get_logger(__name__)


async def run_analysis(analysis_id: str, db: AsyncIOMotorDatabase) -> None:
    """
    Background task: run the full analysis pipeline.
    Updates the analysis document in MongoDB when complete.
    """
    start_time = time.perf_counter()
    analyses_col = db["analyses"]
    resumes_col = db["resumes"]

    try:
        # Update status to processing
        await analyses_col.update_one(
            {"_id": ObjectId(analysis_id)},
            {"$set": {"status": "processing"}},
        )

        # Fetch analysis doc
        analysis = await analyses_col.find_one({"_id": ObjectId(analysis_id)})
        if not analysis:
            raise ValueError(f"Analysis {analysis_id} not found")

        # Fetch resume doc
        resume = await resumes_col.find_one({"_id": ObjectId(analysis["resume_id"])})
        if not resume:
            raise ValueError(f"Resume {analysis['resume_id']} not found")

        parsed_resume = resume.get("parsed_data", {})
        jd_text = analysis["job_description"]

        # ── Step 1: Parse JD ──────────────────────────────────────────────────
        jd_data = parse_job_description(jd_text)

        resume_skills = parsed_resume.get("skills", [])
        jd_skills = jd_data.skills
        resume_years = parsed_resume.get("years_experience", 0)
        jd_years = jd_data.years_experience
        jd_keywords = jd_data.keywords
        resume_text = parsed_resume.get("raw_text", "")

        # ── Step 2: Deterministic scoring ─────────────────────────────────────
        skill_match_pct, matched_skills, missing_skills = compute_skill_match(
            resume_skills, jd_skills
        )
        experience_gap = compute_experience_gap(resume_years, jd_years)
        keyword_density = compute_keyword_density(resume_text, jd_keywords)
        ats_score = compute_ats_score(resume_text, jd_keywords, matched_skills)
        composite_score = compute_composite_score(
            skill_match_pct, ats_score, experience_gap, keyword_density
        )

        # ── Step 3: AI suggestions (non-critical) ─────────────────────────────
        improvement_suggestions = []
        ai_explanation = None
        ai_provider = None

        try:
            prompt = build_analysis_prompt(
                resume_structured={
                    "skills": resume_skills,
                    "years_experience": resume_years,
                    "roles": parsed_resume.get("roles", []),
                    "education": parsed_resume.get("education", []),
                },
                jd_structured={
                    "skills": jd_skills,
                    "roles": jd_data.roles,
                },
                matched_skills=matched_skills,
                missing_skills=missing_skills,
                experience_gap=experience_gap,
            )
            ai_result, ai_provider = await get_ai_suggestions(prompt)
            improvement_suggestions = ai_result.get("improvement_suggestions", [])
            ai_explanation = ai_result.get("ai_explanation", "")

        except Exception as e:
            logger.warning(f"AI suggestions failed (non-fatal): {e}")
            # Generate fallback suggestions deterministically
            improvement_suggestions = _generate_fallback_suggestions(
                missing_skills, experience_gap, skill_match_pct
            )
            ai_provider = "fallback"

        # ── Step 4: Assemble result ───────────────────────────────────────────
        elapsed_ms = (time.perf_counter() - start_time) * 1000

        result = AnalysisResultModel(
            score=composite_score,
            skill_match_percentage=skill_match_pct,
            missing_skills=missing_skills[:20],  # cap for storage
            matched_skills=matched_skills[:20],
            experience_gap_years=experience_gap,
            ats_score=ats_score,
            keyword_density_score=keyword_density,
            improvement_suggestions=improvement_suggestions[:10],
            ai_explanation=ai_explanation,
        )

        await analyses_col.update_one(
            {"_id": ObjectId(analysis_id)},
            {
                "$set": {
                    "status": "completed",
                    "result": result.model_dump(),
                    "ai_provider_used": ai_provider,
                    "processing_time_ms": round(elapsed_ms, 2),
                    "completed_at": datetime.now(timezone.utc),
                }
            },
        )
        logger.info(
            f"Analysis {analysis_id} completed in {elapsed_ms:.0f}ms via {ai_provider}"
        )

    except Exception as e:
        logger.error(f"Analysis {analysis_id} failed: {e}", exc_info=True)
        await analyses_col.update_one(
            {"_id": ObjectId(analysis_id)},
            {
                "$set": {
                    "status": "failed",
                    "error_message": str(e),
                    "completed_at": datetime.now(timezone.utc),
                }
            },
        )


def _generate_fallback_suggestions(
    missing_skills: list,
    experience_gap: float,
    skill_match_pct: float,
) -> list[str]:
    """Deterministic fallback suggestions when AI is unavailable."""
    suggestions = []

    if missing_skills:
        top_missing = missing_skills[:3]
        suggestions.append(
            f"Add the following missing skills to your resume: {', '.join(top_missing)}."
        )

    if experience_gap > 1:
        suggestions.append(
            f"This role requires approximately {experience_gap:.0f} more years of experience. "
            "Consider highlighting projects or freelance work to bridge this gap."
        )

    if skill_match_pct < 50:
        suggestions.append(
            "Your skill match is below 50%. Tailor your resume to include more keywords from the job description."
        )

    if skill_match_pct < 80:
        suggestions.append(
            "Review the job description carefully and incorporate relevant industry keywords throughout your resume."
        )

    suggestions.append(
        "Ensure your resume includes clear sections: Summary, Experience, Skills, and Education."
    )
    suggestions.append(
        "Quantify your achievements with numbers and metrics where possible (e.g., 'reduced load time by 40%')."
    )

    return suggestions