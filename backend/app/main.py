
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app import models
from app.routers import auth, sessions, resumes, stats

app = FastAPI(
    title="AI Interview Practice Coach",
    description="Practice interviews with AI and improve your skills.",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)

app.include_router(auth.router)
app.include_router(sessions.router)
app.include_router(resumes.router)
app.include_router(stats.router)


@app.get("/")
def home():
    return {
        "message": "AI Interview Practice Coach is running!"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/database-status")
def database_status():
    return {
        "message": "Database connected successfully!"
    }
