
import json
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth import get_current_user

from app.models import (
    InterviewSession,
    SessionQuestion,
    Resume
)

from app.schemas import (
    InterviewSessionCreate,
    InterviewSessionResponse,
    AnswerSubmit,
    AnswerEvaluation,
    FollowUpAnswerSubmit,
    FollowUpEvaluation
)

from app.ai_service import (
    generate_interview_questions,
    evaluate_interview_answer,
    generate_interview_summary,
    generate_follow_up_question
)


router = APIRouter(
    prefix="/sessions",
    tags=["Interview Sessions"]
)


# =====================================================
# HELPER: SAVE FEEDBACK AS VALID JSON
# =====================================================

def save_feedback(evaluation):

    return json.dumps(
        {
            "strengths": evaluation.get("strengths", []),
            "weaknesses": evaluation.get("weaknesses", []),
            "sample_answer": evaluation.get("sample_answer", "")
        },
        ensure_ascii=False
    )


# =====================================================
# CREATE INTERVIEW SESSION
# =====================================================

@router.post("/", response_model=InterviewSessionResponse)
def create_session(
    data: InterviewSessionCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    resume_text = None

    if data.resume_id is not None:

        resume = db.query(Resume).filter(
            Resume.id == data.resume_id,
            Resume.user_id == current_user.id
        ).first()

        if not resume:
            raise HTTPException(
                status_code=404,
                detail="Resume not found"
            )

        resume_text = resume.extracted_text

    try:
        generated_questions = generate_interview_questions(
            role=data.role,
            difficulty=data.difficulty,
            total_questions=data.total_questions,
            resume_text=resume_text
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Question generation failed: {str(error)}"
        )

    session = InterviewSession(
        user_id=current_user.id,
        resume_id=data.resume_id,
        role=data.role,
        difficulty=data.difficulty,
        total_questions=data.total_questions,
        status="in_progress"
    )

    db.add(session)
    db.commit()
    db.refresh(session)

    for index, question_data in enumerate(
        generated_questions,
        start=1
    ):

        question = SessionQuestion(
            session_id=session.id,
            order_no=index,
            question=question_data["question"],
            topic=question_data.get("topic", "General")
        )

        db.add(question)

    db.commit()
    db.refresh(session)

    return session


# =====================================================
# GET ALL INTERVIEW SESSIONS
# =====================================================

@router.get("/", response_model=list[InterviewSessionResponse])
def get_sessions(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    return db.query(InterviewSession).filter(
        InterviewSession.user_id == current_user.id
    ).order_by(
        InterviewSession.created_at.desc()
    ).all()


# =====================================================
# GET SINGLE INTERVIEW SESSION
# =====================================================

@router.get(
    "/{session_id}",
    response_model=InterviewSessionResponse
)
def get_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == current_user.id
    ).first()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Interview session not found"
        )

    return session


# =====================================================
# SUBMIT MAIN ANSWER AND GENERATE FOLLOW-UP
# =====================================================

@router.post(
    "/{session_id}/questions/{question_id}/answer",
    response_model=AnswerEvaluation
)
def submit_answer(
    session_id: int,
    question_id: int,
    data: AnswerSubmit,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == current_user.id
    ).first()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Interview session not found"
        )

    if session.status == "completed":
        raise HTTPException(
            status_code=400,
            detail="This interview has already been completed"
        )

    question = db.query(SessionQuestion).filter(
        SessionQuestion.id == question_id,
        SessionQuestion.session_id == session_id
    ).first()

    if not question:
        raise HTTPException(
            status_code=404,
            detail="Question not found"
        )

    try:
        evaluation = evaluate_interview_answer(
            question=question.question,
            answer=data.answer,
            role=session.role
        )

        follow_up = generate_follow_up_question(
            question=question.question,
            answer=data.answer,
            role=session.role,
            difficulty=session.difficulty
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Answer evaluation or follow-up generation failed: {str(error)}"
        )

    question.answer = data.answer
    question.score = evaluation["score"]
    question.feedback = save_feedback(evaluation)
    question.answered_at = datetime.now()

    question.follow_up_question = follow_up

    # Clear previous follow-up data if the main answer is resubmitted
    question.follow_up_answer = None
    question.follow_up_score = None
    question.follow_up_feedback = None
    question.follow_up_answered_at = None

    db.commit()

    return {
        "score": evaluation["score"],
        "strengths": evaluation["strengths"],
        "weaknesses": evaluation["weaknesses"],
        "sample_answer": evaluation["sample_answer"],
        "follow_up_question": follow_up
    }


# =====================================================
# SUBMIT FOLLOW-UP ANSWER AND EVALUATE
# =====================================================

@router.post(
    "/{session_id}/questions/{question_id}/follow-up",
    response_model=FollowUpEvaluation
)
def submit_follow_up_answer(
    session_id: int,
    question_id: int,
    data: FollowUpAnswerSubmit,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == current_user.id
    ).first()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Interview session not found"
        )

    if session.status == "completed":
        raise HTTPException(
            status_code=400,
            detail="This interview has already been completed"
        )

    question = db.query(SessionQuestion).filter(
        SessionQuestion.id == question_id,
        SessionQuestion.session_id == session_id
    ).first()

    if not question:
        raise HTTPException(
            status_code=404,
            detail="Question not found"
        )

    if question.answer is None or question.score is None:
        raise HTTPException(
            status_code=400,
            detail="Please submit the main answer first"
        )

    if not question.follow_up_question:
        raise HTTPException(
            status_code=400,
            detail="Follow-up question has not been generated"
        )

    try:
        evaluation = evaluate_interview_answer(
            question=question.follow_up_question,
            answer=data.answer,
            role=session.role
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Follow-up evaluation failed: {str(error)}"
        )

    question.follow_up_answer = data.answer
    question.follow_up_score = evaluation["score"]
    question.follow_up_feedback = save_feedback(evaluation)
    question.follow_up_answered_at = datetime.now()

    db.commit()

    return {
        "score": evaluation["score"],
        "strengths": evaluation["strengths"],
        "weaknesses": evaluation["weaknesses"],
        "sample_answer": evaluation["sample_answer"]
    }


# =====================================================
# COMPLETE INTERVIEW AND GENERATE FINAL SUMMARY
# =====================================================

@router.post("/{session_id}/complete")
def complete_interview(
    session_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):

    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == current_user.id
    ).first()

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Interview session not found"
        )

    if session.status == "completed":
        raise HTTPException(
            status_code=400,
            detail="This interview has already been completed"
        )

    questions = db.query(SessionQuestion).filter(
        SessionQuestion.session_id == session_id
    ).order_by(
        SessionQuestion.order_no
    ).all()

    if not questions:
        raise HTTPException(
            status_code=400,
            detail="This interview has no questions"
        )

    # Check that all main and follow-up answers are submitted
    for question in questions:

        if question.answer is None or question.score is None:
            raise HTTPException(
                status_code=400,
                detail=f"Please answer main question {question.order_no}"
            )

        if (
            question.follow_up_answer is None
            or question.follow_up_score is None
        ):
            raise HTTPException(
                status_code=400,
                detail=f"Please answer the follow-up for question {question.order_no}"
            )

    scores = []
    questions_data = []

    for question in questions:

        scores.append(question.score)
        scores.append(question.follow_up_score)

        questions_data.append({
            "question": question.question,
            "topic": question.topic,
            "answer": question.answer,
            "score": question.score,
            "feedback": question.feedback,
            "follow_up_question": question.follow_up_question,
            "follow_up_answer": question.follow_up_answer,
            "follow_up_score": question.follow_up_score,
            "follow_up_feedback": question.follow_up_feedback
        })

    overall_score = round(
        sum(scores) / len(scores),
        2
    ) if scores else 0

    try:
        ai_summary = generate_interview_summary(
            role=session.role,
            scores=scores,
            questions_data=questions_data
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Interview summary generation failed: {str(error)}"
        )

    session.overall_score = overall_score
    session.status = "completed"

    session.summary = json.dumps(
        ai_summary,
        ensure_ascii=False
    )

    db.commit()
    db.refresh(session)

    return {
        "message": "Interview completed successfully",
        "session_id": session.id,
        "role": session.role,
        "total_questions": session.total_questions,
        "overall_score": session.overall_score,
        "status": session.status,
        "summary": ai_summary,
        "questions": questions_data
    }
