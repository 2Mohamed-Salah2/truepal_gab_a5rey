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

# 2. Define the Database URL
# SQLite (old):
# DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./truepal.db")
# PostgreSQL (new):
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://truepal_user:truepal_password@localhost:5432/truepal_db")

connect_args = {}
if "sqlite" in DATABASE_URL:
    connect_args["check_same_thread"] = False

engine = create_engine(
    DATABASE_URL, 
    connect_args=connect_args, 
    echo=True
)
 
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()