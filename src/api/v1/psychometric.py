"""Psychometric API endpoints — Attitude (A) questionnaire assessment."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from src.core.auth import get_current_user
from src.core.database import get_db
from src.core.logging import get_logger
from src.models.assessment import UserAssessment
from src.models.user import User
from src.modules.habits.psychometric.scorer import PsychometricScorer
from src.modules.habits.psychometric.questions import PSYCHOMETRIC_QUESTIONS, DIMENSION_DESCRIPTIONS

logger = get_logger(__name__)

router = APIRouter(prefix="/habits/psychometric", tags=["habits-psychometric"])


class PsychometricResponse(BaseModel):
    question_id: str
    answer: int = Field(ge=1, le=5, description="Likert scale: 1=Strongly Disagree, 5=Strongly Agree")


class PsychometricSubmitRequest(BaseModel):
    responses: List[PsychometricResponse]
    save: bool = Field(default=True, description="Set to false to try the questionnaire without recording the result")


@router.get("/questions")
async def get_psychometric_questions():
    """Get the psychometric questionnaire (20 questions across 7 dimensions)."""
    return [
        {
            "id": q["id"],
            "text": q["text"],
            "dimension": q["dimension"],
            "subscale": q["subscale"],
            "reverse": q["reverse"],
            "scale": {"min": 1, "max": 5, "labels": ["Pas du tout d'accord", "Pas d'accord", "Neutre", "D'accord", "Tout à fait d'accord"]},
        }
        for q in PSYCHOMETRIC_QUESTIONS
    ]


@router.get("/dimensions")
async def get_psychometric_dimensions():
    """Get description of all psychometric dimensions."""
    return DIMENSION_DESCRIPTIONS


@router.post("/submit")
async def submit_psychometric_questionnaire(
    request: PsychometricSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Submit, score and record the Attitude questionnaire.

    Returns a comprehensive habits profile with:
    - Overall habits score (0-100)
    - Discipline level (excellent/strong/moderate/developing/weak)
    - Per-dimension scores (Big Five + Grit + Self-Discipline)
    - Strengths and improvement areas
    - Personalized habit recommendations
    """
    if len(request.responses) < 10:
        raise HTTPException(status_code=422, detail="At least 10 responses are required")

    scorer = PsychometricScorer()
    profile = scorer.score_questionnaire([r.model_dump() for r in request.responses])

    result = {
        "overall_habits_score": profile.overall_habits_score,
        "discipline_level": profile.discipline_level,
        "routine_strength": profile.routine_strength,
        "perseverance_score": profile.perseverance_score,
        "stress_management_capacity": profile.stress_management_capacity,
        "learning_openness": profile.learning_openness,
        "social_engagement": profile.social_engagement,
        "dimension_scores": profile.dimension_scores,
        "strengths": profile.strengths,
        "improvement_areas": profile.improvement_areas,
        "habit_recommendations": profile.habit_recommendations,
        "recommendation": profile.recommendation,
    }

    if request.save:
        now = datetime.now()
        # Attitude results are stored under the historical 'abilities' type.
        db.add(UserAssessment(
            id=uuid.uuid4(),
            user_id=current_user.id,
            assessment_type="abilities",
            assessment_name="Attitude Questionnaire",
            assessment_version="1.0",
            status="completed",
            created_at=now,
            started_at=now,
            completed_at=now,
            input_data={
                "quiz_type": "behavioral",
                "domain": "attitude",
                "responses": [r.model_dump() for r in request.responses],
            },
            # 'percentage' is the field the Attitude profile reads.
            result_data={**result, "percentage": profile.overall_habits_score},
            raw_score=profile.overall_habits_score,
            normalized_score=profile.overall_habits_score,
            confidence_score=min(len(request.responses) / len(PSYCHOMETRIC_QUESTIONS), 1.0),
        ))
        db.commit()

    return result
