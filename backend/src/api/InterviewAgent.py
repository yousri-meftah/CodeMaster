from fastapi import APIRouter, Depends, Header
from sqlalchemy.orm import Session

from app.controllers.interview_agent import add_transcript_turn, build_agent_context, save_ai_evaluation, verify_agent_secret
from database import get_db
from schemas import AgentContextIn, AgentContextOut, AgentEvaluationIn, AgentTranscriptTurnIn, InterviewTranscriptTurnOut

router = APIRouter()


def require_agent(x_agent_secret: str | None = Header(default=None)) -> None:
    verify_agent_secret(x_agent_secret)


@router.post("/context", response_model=AgentContextOut, dependencies=[Depends(require_agent)])
def agent_context(payload: AgentContextIn, db: Session = Depends(get_db)):
    return build_agent_context(db=db, token=payload.token, include_transcript=payload.include_transcript)


@router.post("/transcript", response_model=InterviewTranscriptTurnOut, dependencies=[Depends(require_agent)])
def agent_transcript(payload: AgentTranscriptTurnIn, db: Session = Depends(get_db)):
    return add_transcript_turn(
        db=db,
        token=payload.token,
        role=payload.role,
        text=payload.text,
        language=payload.language,
    )


@router.post("/evaluation", dependencies=[Depends(require_agent)])
def agent_evaluation(payload: AgentEvaluationIn, db: Session = Depends(get_db)):
    evaluation = payload.model_dump(exclude={"token"})
    return save_ai_evaluation(db=db, token=payload.token, evaluation=evaluation)
