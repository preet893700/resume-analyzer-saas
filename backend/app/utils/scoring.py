"""
Hybrid Scoring Engine - Deterministic scoring logic.
LLM is only used for suggestions, NOT for scoring.
"""

from typing import List, Tuple
import re


def normalize_skill(skill: str) -> str:
    """Normalize a skill string for comparison."""
    return re.sub(r"[^a-z0-9+#.]", "", skill.lower().strip())


def compute_skill_match(
    resume_skills: List[str],
    jd_skills: List[str],
) -> Tuple[float, List[str], List[str]]:
    """
    Compute skill overlap between resume and JD.
    Returns: (match_percentage, matched_skills, missing_skills)
    """
    if not jd_skills:
        return 100.0, [], []

    normalized_resume = {normalize_skill(s): s for s in resume_skills if s}
    normalized_jd = {normalize_skill(s): s for s in jd_skills if s}

    matched = []
    missing = []

    for norm_jd, orig_jd in normalized_jd.items():
        if norm_jd in normalized_resume:
            matched.append(orig_jd)
        else:
            # Partial match check (e.g., "react" in "reactjs")
            partial = any(
                norm_jd in nr or nr in norm_jd
                for nr in normalized_resume
                if len(norm_jd) > 2 and len(nr) > 2
            )
            if partial:
                matched.append(orig_jd)
            else:
                missing.append(orig_jd)

    match_pct = (len(matched) / len(jd_skills)) * 100 if jd_skills else 100.0
    return round(match_pct, 2), matched, missing


def compute_experience_gap(
    resume_years: float,
    jd_years_required: float,
) -> float:
    """
    Compute experience gap in years.
    Positive = under-qualified, Negative = over-qualified.
    """
    return round(jd_years_required - resume_years, 1)


def compute_keyword_density(
    resume_text: str,
    jd_keywords: List[str],
) -> float:
    """
    Score keyword coverage of resume vs JD keywords.
    Returns 0-100.
    """
    if not jd_keywords or not resume_text:
        return 0.0

    resume_lower = resume_text.lower()
    found = sum(1 for kw in jd_keywords if kw.lower() in resume_lower)
    return round((found / len(jd_keywords)) * 100, 2)


def compute_ats_score(
    resume_text: str,
    jd_keywords: List[str],
    matched_skills: List[str],
) -> float:
    """
    Estimate ATS (Applicant Tracking System) compatibility score.
    Based on: keyword presence, formatting signals, skill density.
    Returns 0-100.
    """
    if not resume_text:
        return 0.0

    score = 0.0

    # 40% weight: keyword match
    kw_score = compute_keyword_density(resume_text, jd_keywords)
    score += kw_score * 0.40

    # 30% weight: skill density (matched skills in text)
    if matched_skills:
        skill_hits = sum(1 for s in matched_skills if s.lower() in resume_text.lower())
        skill_score = (skill_hits / len(matched_skills)) * 100
        score += skill_score * 0.30
    else:
        score += 30.0  # benefit of doubt if no JD skills

    # 15% weight: standard section presence
    sections = ["experience", "education", "skills", "summary", "objective"]
    found_sections = sum(1 for s in sections if s in resume_text.lower())
    score += (found_sections / len(sections)) * 100 * 0.15

    # 15% weight: length appropriateness (500-2000 words is ideal)
    word_count = len(resume_text.split())
    if 500 <= word_count <= 2000:
        score += 15.0
    elif word_count < 200:
        score += 5.0
    else:
        score += 10.0

    return round(min(score, 100.0), 2)


def compute_composite_score(
    skill_match_pct: float,
    ats_score: float,
    experience_gap: float,
    keyword_density: float,
) -> float:
    """
    Compute final composite score (0-100).
    Weighted combination of all sub-scores.
    """
    # Experience penalty (cap at 30 points penalty for 5+ year gap)
    exp_penalty = min(max(experience_gap * 5, 0), 30)

    raw = (
        skill_match_pct * 0.40
        + ats_score * 0.30
        + keyword_density * 0.20
        - exp_penalty
    )

    return round(max(min(raw, 100.0), 0.0), 2)


def extract_years_required_from_jd(jd_text: str) -> float:
    """Heuristic extraction of required years from JD text."""
    patterns = [
        r"(\d+)\+?\s*years?\s+of\s+experience",
        r"(\d+)\+?\s*years?\s+experience",
        r"minimum\s+(\d+)\s+years?",
        r"at\s+least\s+(\d+)\s+years?",
    ]
    for pattern in patterns:
        match = re.search(pattern, jd_text, re.IGNORECASE)
        if match:
            return float(match.group(1))
    return 0.0