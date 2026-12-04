from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from . import Base


class InterviewTranscriptTurn(Base):
    """One spoken turn between the candidate and the AI interviewer."""

    __tablename__ = "interview_transcript_turns"

    id = Column(Integer, primary_key=True)
    candidate_id = Column(ForeignKey("interview_candidates.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(16), nullable=False)  # "candidate" or "interviewer"
    text = Column(Text, nullable=False)
    language = Column(String(8), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    candidate = relationship("InterviewCandidate", back_populates="transcript_turns")
