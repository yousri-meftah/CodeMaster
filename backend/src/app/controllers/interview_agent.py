"""AI interview mode, and the internal endpoints used by the interview-agent service.

An interview is either a coding interview (problems + editor) or an AI interview
(a spoken conversation with the AI interviewer about recruiter-chosen topics).
The agent authenticates with a shared secret and acts on behalf of a candidate
identified by their interview token.
"""

import hmac
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import InterviewTranscriptTurn
from app.services.interview import compute_expires_at, get_candidate_by_token, require_started_candidate
from config import settings

SUPPORTED_LANGUAGES = ("en", "fr", "ar")
TRANSCRIPT_ROLES = {"candidate", "interviewer"}
MAX_TURN_CHARS = 8000
MAX_TOPICS = 15
MAX_TOPIC_CHARS = 200
MAX_QUESTIONS = 20
MAX_QUESTION_CHARS = 500
MAX_ROLE_CHARS = 200
MAX_INSTRUCTIONS_CHARS = 4000
MAX_CONTEXT_TRANSCRIPT_TURNS = 200


def verify_agent_secret(provided: str | None) -> None:
    expected = settings.INTERVIEW_AGENT_SECRET
    if not expected:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Interview agent is not configured")
    if not provided or not hmac.compare_digest(provided.encode(), expected.encode()):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid agent secret")


def interview_mode(interview_settings: dict | None) -> str:
    return "ai" if (interview_settings or {}).get("mode") == "ai" else "coding"


def ai_interviewer_settings(interview_settings: dict | None) -> dict:
    raw = (interview_settings or {}).get("ai_interviewer") or {}
    languages = [lang for lang in (raw.get("languages") or SUPPORTED_LANGUAGES) if lang in SUPPORTED_LANGUAGES]
    topics = [str(topic).strip()[:MAX_TOPIC_CHARS] for topic in (raw.get("topics") or []) if str(topic).strip()]
    questions = [str(q).strip()[:MAX_QUESTION_CHARS] for q in (raw.get("questions") or []) if str(q).strip()]
    return {
        "enabled": interview_mode(interview_settings) == "ai",
        "role": (raw.get("role") or "").strip()[:MAX_ROLE_CHARS],
        "topics": topics[:MAX_TOPICS],
        "questions": questions[:MAX_QUESTIONS],
        "instructions": (raw.get("instructions") or "").strip()[:MAX_INSTRUCTIONS_CHARS],
        "languages": languages or list(SUPPORTED_LANGUAGES),
    }


def normalize_interview_settings(raw_settings: dict | None, problems: list) -> dict:
    """Validate the interview mode on create/update and store a clean ai_interviewer block."""
    result = dict(raw_settings or {})
    mode = interview_mode(result)
    result["mode"] = mode
    if mode == "ai":
        ai = ai_interviewer_settings(result)
        if not ai["topics"] and not ai["questions"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="An AI interview needs at least one topic or question"
            )
        result["ai_interviewer"] = {key: ai[key] for key in ("role", "topics", "questions", "instructions", "languages")}
    else:
        result.pop("ai_interviewer", None)
        if not problems:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="A coding interview needs at least one problem")
    return result


def problems_for_mode(interview_settings: dict | None, problems: list) -> list:
    return [] if interview_mode(interview_settings) == "ai" else problems


def _require_ai_interview(interview) -> dict:
    ai = ai_interviewer_settings(interview.settings)
    if not ai["enabled"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This interview is not an AI interview")
    return ai


def build_agent_context(*, db: Session, token: str, include_transcript: bool = False) -> dict:
    candidate = require_started_candidate(db, token)
    interview = candidate.interview
    ai = _require_ai_interview(interview)

    turns = (
        db.query(InterviewTranscriptTurn)
        .filter(InterviewTranscriptTurn.candidate_id == candidate.id)
        .order_by(InterviewTranscriptTurn.created_at, InterviewTranscriptTurn.id)
        .all()
    )
    transcript = [{"role": turn.role, "text": turn.text} for turn in turns][-MAX_CONTEXT_TRANSCRIPT_TURNS:] if include_transcript else []

    return {
        "candidate_id": candidate.id,
        "interview_id": interview.id,
        "title": interview.title,
        "description": interview.description,
        "difficulty": interview.difficulty,
        "duration_minutes": interview.duration_minutes,
        "started_at": candidate.started_at,
        "expires_at": compute_expires_at(candidate),
        "mode": "ai",
        "role": ai["role"],
        "topics": ai["topics"],
        "questions": ai["questions"],
        "instructions": ai["instructions"],
        "languages": ai["languages"],
        "candidate_turns": sum(1 for turn in turns if turn.role == "candidate"),
        "transcript": transcript,
        "problems": [],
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


def save_ai_evaluation(*, db: Session, token: str, evaluation: dict) -> dict:
    """Store the AI's evaluation. Allowed while started or after submit: the agent
    writes it when the call ends, which is usually right after the candidate submits."""
    candidate = get_candidate_by_token(db, token, allow_expired=True)
    if candidate.started_at is None or candidate.status not in {"started", "submitted", "expired"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Interview not started")
    _require_ai_interview(candidate.interview)
    candidate.ai_evaluation = evaluation
    candidate.ai_evaluated_at = datetime.now(timezone.utc)
    db.commit()
    return {"status": "ok"}
