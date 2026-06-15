import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from typing import Generator
from dotenv import load_dotenv
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass

# 1. Load environment variables
load_dotenv()

# 2. Define the Database URL (required from environment, no hardcoded credentials)
DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise ValueError("\u26a0\ufe0f  CRITICAL: DATABASE_URL is missing from the environment / .env file!")

# 3. SQL echo is opt-in via env (never enable verbose SQL logging by default in production)
SQL_ECHO = os.getenv("SQL_ECHO", "false").lower() == "true"

connect_args = {}
if "sqlite" in DATABASE_URL:
    connect_args["check_same_thread"] = False

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
    echo=SQL_ECHO,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
