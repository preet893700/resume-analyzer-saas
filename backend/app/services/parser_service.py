"""
Resume parser service.
Extracts structured data from PDF/DOCX or manual input.
"""

import io
import re
from typing import Optional
from app.core.logging import get_logger
from app.schemas.resume_schema import ParsedResumeData

logger = get_logger(__name__)

# Common tech skills for extraction
KNOWN_SKILLS = [
    # Languages
    "python", "javascript", "typescript", "java", "c++", "c#", "go", "rust",
    "ruby", "php", "swift", "kotlin", "scala", "r", "matlab", "sql", "bash",
    # Web
    "react", "reactjs", "next.js", "nextjs", "vue", "vuejs", "angular", "svelte",
    "html", "css", "tailwind", "bootstrap", "jquery",
    # Backend
    "fastapi", "django", "flask", "express", "nodejs", "spring", "rails",
    "graphql", "rest", "grpc",
    # Cloud / DevOps
    "aws", "gcp", "azure", "docker", "kubernetes", "terraform", "ansible",
    "ci/cd", "github actions", "jenkins", "helm",
    # Data
    "postgresql", "mysql", "mongodb", "redis", "elasticsearch", "cassandra",
    "kafka", "spark", "hadoop", "airflow", "dbt",
    # AI/ML
    "machine learning", "deep learning", "pytorch", "tensorflow", "scikit-learn",
    "pandas", "numpy", "langchain", "llm", "nlp", "computer vision",
    # Tools
    "git", "jira", "figma", "linux", "agile", "scrum",
]


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text from PDF bytes using pypdf."""
    try:
        import pypdf
        reader = pypdf.PdfReader(io.BytesIO(file_bytes))
        text = ""
        for page in reader.pages:
            text += page.extract_text() + "\n"
        return text.strip()
    except Exception as e:
        logger.error(f"PDF extraction failed: {e}")
        raise ValueError(f"Failed to parse PDF: {e}")


def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract text from DOCX bytes using python-docx."""
    try:
        import docx
        doc = docx.Document(io.BytesIO(file_bytes))
        text = "\n".join([para.text for para in doc.paragraphs])
        return text.strip()
    except Exception as e:
        logger.error(f"DOCX extraction failed: {e}")
        raise ValueError(f"Failed to parse DOCX: {e}")


def extract_skills(text: str) -> list[str]:
    """Heuristic skill extraction from resume text."""
    text_lower = text.lower()
    found = []
    for skill in KNOWN_SKILLS:
        if skill in text_lower:
            # Get the properly capitalized version
            found.append(skill)
    return list(set(found))


def extract_years_experience(text: str) -> float:
    """Extract years of experience from text."""
    patterns = [
        r"(\d+)\+?\s*years?\s+of\s+(?:professional\s+)?experience",
        r"(\d+)\+?\s*years?\s+(?:in|of)\s+(?:the\s+)?(?:industry|field|software|tech)",
        r"experience[:\s]+(\d+)\+?\s*years?",
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return float(match.group(1))

    # Fallback: count job positions (rough estimate)
    job_patterns = len(re.findall(
        r"\b(20\d\d|19\d\d)\s*[-–]\s*(20\d\d|present|current)\b",
        text, re.IGNORECASE
    ))
    if job_patterns > 0:
        return float(job_patterns * 2)  # Rough estimate of 2 years per role

    return 0.0


def extract_roles(text: str) -> list[str]:
    """Extract job titles/roles from resume text."""
    role_keywords = [
        "software engineer", "senior engineer", "junior engineer",
        "frontend engineer", "backend engineer", "full stack engineer",
        "data scientist", "data engineer", "ml engineer", "ai engineer",
        "devops engineer", "platform engineer", "site reliability engineer",
        "product manager", "engineering manager", "tech lead", "architect",
        "developer", "programmer", "analyst",
    ]
    text_lower = text.lower()
    found = [r for r in role_keywords if r in text_lower]
    return list(set(found))


def extract_education(text: str) -> list[str]:
    """Extract education credentials from text."""
    degrees = [
        "bachelor", "master", "phd", "doctorate", "associate",
        "b.s.", "m.s.", "b.e.", "m.e.", "b.tech", "m.tech",
        "computer science", "software engineering", "information technology",
    ]
    text_lower = text.lower()
    return [d for d in degrees if d in text_lower]


def parse_resume_text(text: str) -> ParsedResumeData:
    """Parse raw resume text into structured data."""
    skills = extract_skills(text)
    years = extract_years_experience(text)
    roles = extract_roles(text)
    education = extract_education(text)

    # Keywords = skills + roles combined for ATS
    keywords = list(set(skills + roles))

    return ParsedResumeData(
        skills=skills,
        years_experience=years,
        roles=roles,
        education=education,
        keywords=keywords,
        raw_text=text[:5000],  # store first 5k chars
    )


async def parse_resume_file(
    file_bytes: bytes,
    file_extension: str,
) -> ParsedResumeData:
    """Parse uploaded resume file."""
    ext = file_extension.lower().lstrip(".")

    if ext == "pdf":
        text = extract_text_from_pdf(file_bytes)
    elif ext == "docx":
        text = extract_text_from_docx(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: {ext}")

    if not text.strip():
        raise ValueError("Resume file appears to be empty or unreadable")

    return parse_resume_text(text)


def parse_manual_input(manual_data: dict) -> ParsedResumeData:
    """Convert manual form input to ParsedResumeData."""
    summary = manual_data.get("summary", "")
    skills = manual_data.get("skills", [])
    roles = manual_data.get("roles", [])
    education = manual_data.get("education", [])

    keywords = list(set(skills + roles))

    return ParsedResumeData(
        skills=skills,
        years_experience=manual_data.get("years_experience", 0),
        roles=roles,
        education=education,
        keywords=keywords,
        raw_text=f"{manual_data.get('full_name', '')} {' '.join(skills)} {summary}",
    )