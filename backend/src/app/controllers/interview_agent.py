"""Internal endpoints used by the interview-agent service (the AI voice interviewer).

The agent authenticates with a shared secret and acts on behalf of a candidate
identified by their interview token.
"""

import hmac

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import InterviewSubmission, InterviewTranscriptTurn
from app.services.interview import compute_expires_at, require_started_candidate
from config import settings

SUPPORTED_LANGUAGES = ("en", "fr", "ar")
TRANSCRIPT_ROLES = {"candidate", "interviewer"}
MAX_TURN_CHARS = 8000


def verify_agent_secret(provided: str | None) -> None:
    expected = settings.INTERVIEW_AGENT_SECRET
    if not expected:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Interview agent is not configured")
    if not provided or not hmac.compare_digest(provided.encode(), expected.encode()):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid agent secret")


def ai_interviewer_settings(interview_settings: dict | None) -> dict:
    raw = (interview_settings or {}).get("ai_interviewer") or {}
    languages = [lang for lang in (raw.get("languages") or SUPPORTED_LANGUAGES) if lang in SUPPORTED_LANGUAGES]
    return {
        "enabled": bool(raw.get("enabled")),
        "instructions": (raw.get("instructions") or "").strip(),
        "languages": languages or list(SUPPORTED_LANGUAGES),
    }


def build_agent_context(*, db: Session, token: str) -> dict:
    candidate = require_started_candidate(db, token)
    interview = candidate.interview
    ai = ai_interviewer_settings(interview.settings)
    if not ai["enabled"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="AI interviewer is not enabled for this interview")

    latest_code = {
        row.problem_id: row
        for row in db.query(InterviewSubmission).filter(InterviewSubmission.candidate_id == candidate.id).all()
    }
    problems = []
    for link in sorted(interview.interview_problems, key=lambda item: item.order):
        problem = link.problem
        saved = latest_code.get(problem.id)
        problems.append(
            {
                "id": problem.id,
                "title": problem.title,
                "difficulty": problem.difficulty,
                "description": problem.description,
                "constraints": problem.constraints,
                "order": link.order,
                "code": saved.code if saved else None,
                "code_language": saved.language if saved else None,
                "code_updated_at": (saved.updated_at or saved.created_at) if saved else None,
            }
        )

    return {
        "candidate_id": candidate.id,
        "interview_id": interview.id,
        "title": interview.title,
        "description": interview.description,
        "difficulty": interview.difficulty,
        "duration_minutes": interview.duration_minutes,
        "started_at": candidate.started_at,
        "expires_at": compute_expires_at(candidate),
        "instructions": ai["instructions"],
        "languages": ai["languages"],
        "problems": problems,
    }


def add_transcript_turn(*, db: Session, token: str, role: str, text: str, language: str | None) -> InterviewTranscriptTurn:
    if role not in TRANSCRIPT_ROLES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid transcript role")
    text = (text or "").strip()
    if not text:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Transcript text is empty")
    candidate = require_started_candidate(db, token)
    turn = InterviewTranscriptTurn(
        candidate_id=candidate.id,
        role=role,
        text=text[:MAX_TURN_CHARS],
        language=language if language in SUPPORTED_LANGUAGES else None,
    )
    db.add(turn)
    db.commit()
    db.refresh(turn)
    return turn
