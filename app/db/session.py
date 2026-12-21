from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

DATABASE_URL = settings.DATABASE_URL.strip('"').strip("'")

# Normalize Prisma file: and legacy postgres:// URLs for SQLAlchemy 2.0 compatibility
if DATABASE_URL.startswith("file:"):
    db_path = DATABASE_URL.replace("file:", "")
    DATABASE_URL = f"sqlite:///{db_path}"
elif DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False}
    )
else:
    # Use connection pooling and pre-ping to optimize remote/cloud PostgreSQL connections
    engine = create_engine(
        DATABASE_URL,
        pool_size=5,
        max_overflow=10,
        pool_recycle=300,
        pool_pre_ping=True
    )

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)