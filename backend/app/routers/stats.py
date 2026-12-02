
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from collections import defaultdict

from app.database import get_db
from app.auth import get_current_user
from app.models import User, InterviewSession, SessionQuestion

router = APIRouter(prefix="/stats", tags=["Statistics"])


@router.get("/dashboard")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Get only the current user's interview sessions
    sessions = (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .all()
    )

    # Include only completed interviews
    completed = [
        session for session in sessions
        if session.status == "completed"
    ]

    # Calculate overall statistics
    scores = [
        session.overall_score
        for session in completed
        if session.overall_score is not None
    ]

    average_score = (
        round(sum(scores) / len(scores), 2)
        if scores else 0
    )

    best_score = max(scores) if scores else 0
    lowest_score = min(scores) if scores else 0

    # Recent completed interviews
    recent_interviews = []

    for session in sorted(
        completed,
        key=lambda x: x.created_at,
        reverse=True
    )[:5]:

        recent_interviews.append({
            "id": session.id,
            "role": session.role,
            "difficulty": session.difficulty,
            "score": session.overall_score,
            "date": (
                session.created_at.isoformat()
                if session.created_at else None
            )
        })

    # Calculate average score by topic
    topic_scores = defaultdict(list)

    completed_session_ids = [
        session.id for session in completed
    ]

    if completed_session_ids:
        questions = (
            db.query(SessionQuestion)
            .filter(
                SessionQuestion.session_id.in_(
                    completed_session_ids
                )
            )
            .all()
        )

        for question in questions:
            topic = question.topic or "General"

            if question.score is not None:
                topic_scores[topic].append(question.score)

            if question.follow_up_score is not None:
                topic_scores[topic].append(
                    question.follow_up_score
                )

    topic_performance = []

    for topic, topic_marks in topic_scores.items():
        topic_performance.append({
            "topic": topic,
            "average_score": round(
                sum(topic_marks) / len(topic_marks), 2
            ),
            "total_answers": len(topic_marks)
        })

    topic_performance.sort(
        key=lambda item: item["average_score"],
        reverse=True
    )

    return {
        "total_interviews": len(completed),
        "average_score": average_score,
        "best_score": best_score,
        "lowest_score": lowest_score,
        "recent_interviews": recent_interviews,
        "topic_performance": topic_performance
    }
