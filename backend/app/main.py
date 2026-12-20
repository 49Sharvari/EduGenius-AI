
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import initialize_database
from .seed import seed_database

from .routers import (
    auth,
    subjects,
    quizzes,
    recommendations,
    gamification,
    physics_quest,
    admin,
    ai_tutor,
    educational_games
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    seed_database()
    yield


app = FastAPI(
    title="EduGenius API",
    description="AI-powered Personalized Learning Platform",
    version="1.0.0",
    lifespan=lifespan
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://edugenius-ai-ten.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


app.include_router(auth.router)
app.include_router(subjects.router)
app.include_router(quizzes.router)
app.include_router(recommendations.router)
app.include_router(gamification.router)
app.include_router(physics_quest.router)
app.include_router(admin.router)
app.include_router(ai_tutor.router)
app.include_router(educational_games.router)


@app.get("/")
def home():
    return {
        "message": "Welcome to EduGenius!",
        "status": "Backend is running successfully"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}
