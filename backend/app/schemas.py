
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import Optional, List


# ---------------- USER SCHEMAS ----------------

class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


# ---------------- INTERVIEW SESSION SCHEMAS ----------------

class InterviewSessionCreate(BaseModel):
    role: str = Field(min_length=2, max_length=100)
    difficulty: str
    total_questions: int = Field(ge=1, le=20)
    resume_id: Optional[int] = None


class SessionQuestionResponse(BaseModel):
    id: int
    order_no: int
    question: str
    topic: Optional[str] = None

    answer: Optional[str] = None
    score: Optional[float] = None
    feedback: Optional[str] = None

    follow_up_question: Optional[str] = None
    follow_up_answer: Optional[str] = None
    follow_up_score: Optional[float] = None
    follow_up_feedback: Optional[str] = None

    class Config:
        from_attributes = True


class InterviewSessionResponse(BaseModel):
    id: int
    role: str
    difficulty: str
    total_questions: int
    status: str
    overall_score: Optional[float] = None
    summary: Optional[str] = None
    created_at: datetime

    questions: List[SessionQuestionResponse] = []

    class Config:
        from_attributes = True


# ---------------- ANSWER SUBMISSION ----------------

class AnswerSubmit(BaseModel):
    answer: str = Field(min_length=1, max_length=5000)


class FollowUpAnswerSubmit(BaseModel):
    answer: str = Field(min_length=1, max_length=5000)


# ---------------- AI EVALUATION RESPONSES ----------------

class AnswerEvaluation(BaseModel):
    score: float = Field(ge=0, le=10)
    strengths: List[str]
    weaknesses: List[str]
    sample_answer: str
    follow_up_question: Optional[str] = None


class FollowUpEvaluation(BaseModel):
    score: float = Field(ge=0, le=10)
    strengths: List[str]
    weaknesses: List[str]
    sample_answer: str


# ---------------- RESUME SCHEMA ----------------

class ResumeResponse(BaseModel):
    id: int
    filename: str
    extracted_text: str
    uploaded_at: datetime

    class Config:
        from_attributes = True
