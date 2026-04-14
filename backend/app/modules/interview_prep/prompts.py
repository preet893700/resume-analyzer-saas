import json
from typing import List, Dict, Optional

def build_overall_questions_prompt(jd_text: str) -> str:
    return f"""
    You are a Senior Technical Recruiter. Analyze the following Job Description and generate 10 high-quality interview questions.
    Focus on: Core competencies, behavioral aspects, and situational judgment.

    JOB DESCRIPTION:
    {jd_text}

    Respond ONLY with a JSON object in this format:
    {{
      "questions": ["Question 1?", "Question 2?", ...]
    }}
    """

def build_skill_gap_prompt(jd_text: str, user_profile: Optional[str]) -> str:
    profile_info = user_profile if user_profile else "Not provided"
    return f"""
    You are a Career Consultant. Compare the Job Description against the User Profile.
    1. Identify skill gaps (missing or partial skills).
    2. Analyze context for each gap.
    3. Generate 10 targeted interview questions specifically designed to test the candidate's proficiency or potential in these missing areas.

    JOB DESCRIPTION:
    {jd_text}

    USER PROFILE:
    {profile_info}

    Respond ONLY with a JSON object in this format:
    {{
      "gap_analysis": [
        {{ "skill": "Skill Name", "gap_type": "missing|partial", "context": "Reasoning" }}
      ],
      "targeted_questions": ["Question 1?", "Question 2?", ...]
    }}
    """

def build_evaluation_prompt(qa_history: List[Dict]) -> str:
    # Clean history of non-serializable objects (like datetime) for the prompt
    clean_history = [
        {"question": i["question"], "answer": i["answer"]}
        for i in qa_history
    ]
    history_str = json.dumps(clean_history, indent=2)
    return f"""
    You are an Interview Evaluator. Based on the following interview history (Question vs User Answer), provide a comprehensive evaluation.
    
    CRITICAL: You MUST provide a detailed feedback entry for EVERY SINGLE QUESTION in the history. Do not truncate the list. If there are multiple questions, there must be an equal number of entries in 'detailed_feedback'.

    INTERVIEW HISTORY:
    {history_str}

    Respond ONLY with a JSON object in this format:
    {{
      "score": 0.0 to 100.0,
      "strengths": ["Strength 1", ...],
      "weaknesses": ["Weakness 1", ...],
      "improvement_areas": ["Area 1", ...],
      "hiring_readiness": "Low|Medium|High",
      "detailed_feedback": [
        {{
          "question": "...",
          "user_answer": "...",
          "evaluation": "How well did they answer?",
          "ideal_answer": "What would a perfect answer look like?"
        }}
      ]
    }}
    """
