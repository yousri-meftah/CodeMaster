"""Add the AI interviewer's evaluation to interview candidates

Revision ID: 5b8d2e4f6a1c
Revises: 3e5a7c9b1d2f
Create Date: 2026-12-04 00:00:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "5b8d2e4f6a1c"
down_revision: Union[str, None] = "3e5a7c9b1d2f"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("interview_candidates", sa.Column("ai_evaluation", sa.JSON(), nullable=True))
    op.add_column("interview_candidates", sa.Column("ai_evaluated_at", sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column("interview_candidates", "ai_evaluated_at")
    op.drop_column("interview_candidates", "ai_evaluation")
