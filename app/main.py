from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from fastapi_cache import FastAPICache
from fastapi_cache.backends.redis import RedisBackend
from redis import asyncio as aioredis

from app.api.v1.endpoints.resume import router as resume_router
from app.api.v1.endpoints.auth import router as auth_router
from app.api.v1.endpoints.ai import router as ai_router
from app.api.v1.endpoints.mock_interview import router as mock_interview_router
from app.api.v1.endpoints.workspace import router as workspace_router

from sqlalchemy import inspect, text
from app.core.security import hash_password
from app.db.base import Base
from app.db.session import engine
from app.models.user import User
from app.models.resume import Resume
from app.models.skill import Skill
from app.models.interview_question import InterviewQuestion
from app.models.mock_interview import MockInterviewSession, MockInterviewTurn, MockInterviewReport

Base.metadata.create_all(bind=engine)

# Ensure legacy databases have newer columns, remove obsolete payment tables,
# and hash any leftover plaintext passwords.
try:
    with engine.begin() as conn:
        cols = {c["name"] for c in inspect(conn).get_columns("users")}
        if "full_name" not in cols:
            conn.execute(text("ALTER TABLE users ADD COLUMN full_name VARCHAR"))
        conn.execute(text("DROP TABLE IF EXISTS payment_orders"))
        conn.execute(text("DROP TABLE IF EXISTS minute_usage"))
        rows = conn.execute(text("SELECT id, password FROM users WHERE password IS NOT NULL")).fetchall()
        for uid, pw in rows:
            if pw and not str(pw).startswith(("$2a$", "$2b$", "$2y$")):
                conn.execute(
                    text("UPDATE users SET password = :hashed WHERE id = :uid"),
                    {"hashed": hash_password(str(pw)), "uid": uid},
                )
except Exception:
    pass

@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        redis = aioredis.from_url("redis://localhost", encoding="utf8", decode_responses=True)
        FastAPICache.init(RedisBackend(redis), prefix="fastapi-cache")
    except Exception as e:
        print(f"Redis cache skipped: {e}")
    yield

app = FastAPI(lifespan=lifespan)

@app.get("/")
def home():
    return {
        "message": "AI Interview Assistant API Running Successfully"
    }

@app.get("/health")
def health():
    return {"status": "ok"}

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(resume_router)
app.include_router(auth_router)
app.include_router(ai_router, prefix="/ai")
app.include_router(mock_interview_router)
app.include_router(workspace_router)