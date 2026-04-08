"""
Job Description parser service.
Extracts structured data from JD text.
"""

import re
from app.services.parser_service import (
    extract_skills, extract_roles, extract_education, KNOWN_SKILLS
)
from app.utils.scoring import extract_years_required_from_jd
from app.schemas.resume_schema import ParsedResumeData


def parse_job_description(jd_text: str) -> ParsedResumeData:
    """
    Parse job description text into structured data.
    Reuses the same ParsedResumeData structure for symmetric comparison.
    """
    skills = extract_skills(jd_text)
    roles = extract_roles(jd_text)
    education = extract_education(jd_text)
    years = extract_years_required_from_jd(jd_text)

    # Additional keyword extraction for JDs
    keywords = list(set(skills + roles + _extract_jd_keywords(jd_text)))

    return ParsedResumeData(
        skills=skills,
        years_experience=years,
        roles=roles,
        education=education,
        keywords=keywords,
        raw_text=jd_text[:3000],
    )


def _extract_jd_keywords(text: str) -> list[str]:
    """Extract additional relevant keywords from JD."""
    keyword_patterns = [
        r"experience with\s+([a-zA-Z0-9\s+#.]+?)[\.,\n]",
        r"proficiency in\s+([a-zA-Z0-9\s+#.]+?)[\.,\n]",
        r"knowledge of\s+([a-zA-Z0-9\s+#.]+?)[\.,\n]",
        r"familiarity with\s+([a-zA-Z0-9\s+#.]+?)[\.,\n]",
    ]
    keywords = []
    for pattern in keyword_patterns:
        matches = re.findall(pattern, text, re.IGNORECASE)
        for m in matches:
            kw = m.strip().lower()
            if 2 < len(kw) < 50:
                keywords.append(kw)
    return keywords[:20]  # cap at 20 extra keywords