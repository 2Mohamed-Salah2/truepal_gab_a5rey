from datetime import datetime, date
from typing import List, Optional
from sqlalchemy import ForeignKey, String, DateTime, Date, Boolean, Integer, Float, Text, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship
from ..database import Base


class ChatMessage(Base):
    """Persisted chat messages.

    Rows are kept permanently for the memory / analytics system. The frontend only
    DISPLAYS messages whose conversation_date is today (a 24h per-day session), but old
    rows are never deleted here.
    """
    __tablename__ = "chat_messages"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    # For parent messages: which child this conversation is about (nullable for child's own chat)
    child_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True, index=True)
    role: Mapped[str] = mapped_column(String(10))  # "user" | "assistant"
    content_type: Mapped[str] = mapped_column(String(10), default="text")  # "text" | "image" | "audio"
    content: Mapped[str] = mapped_column(Text)  # message text or transcript
    media_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)  # image/audio URL
    conversation_date: Mapped[date] = mapped_column(Date, index=True)
    is_parent: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        Index("ix_chat_messages_user_conversation_date", "user_id", "conversation_date"),
    )

class User(Base):
    __tablename__ = "users"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(50), unique=True)
    name: Mapped[str] = mapped_column(String(255))
    email: Mapped[str] = mapped_column(String(100), unique=True)
    hashed_password: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(10))  # "parent" | "child"
    date_of_birth: Mapped[date] = mapped_column(Date)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    # OpenAI thread tracking (nullable for fresh users)
    current_thread_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    thread_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    countery: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    city: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    gender: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    # Emotion analysis tracking
    message_count_today: Mapped[int] = mapped_column(Integer, default=0)
    last_emotion_analysis_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    # Relationships
    sessions: Mapped[List["AuthSession"]] = relationship(back_populates="user")
    wallet: Mapped["Wallet"] = relationship(back_populates="user")

class ParentChildLink(Base):
    __tablename__ = "parent_children"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    parent_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    child_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class AuthSession(Base):
    __tablename__ = "auth_sessions"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    refresh_token: Mapped[str] = mapped_column(String(255))
    device_info: Mapped[Optional[str]] = mapped_column(String(255))
    expires_at: Mapped[datetime] = mapped_column(DateTime)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    
    user: Mapped["User"] = relationship(back_populates="sessions")

class EmotionLog(Base):
    __tablename__ = "emotion_logs"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    # session_id removed - ChatSession model was deprecated in favor of ThreadArchive
    emotion_type: Mapped[str] = mapped_column(String(50))  # e.g., "joy", "sadness", "anxiety"
    confidence: Mapped[float] = mapped_column(Float)  # 0-100
    intensity: Mapped[float] = mapped_column(Float)  # 0-100
    risk_level: Mapped[str] = mapped_column(String(20))  # "low" | "medium" | "high"
    is_detected_from_chat: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class Alert(Base):
    __tablename__ = "alerts"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    child_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    type: Mapped[str] = mapped_column(String(20)) # "stress" | "sadness"
    severity: Mapped[str] = mapped_column(String(10)) # "low" | "high"
    message: Mapped[str] = mapped_column(Text)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

# ========================================
# DEPRECATED MODELS - Kept for backwards compatibility only
# Use MissionPlan instead of Mission/Goal for all new features
# ========================================

class Wallet(Base):
    __tablename__ = "wallet"
    
    child_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    total_points: Mapped[int] = mapped_column(Integer, default=0)
    level: Mapped[int] = mapped_column(Integer, default=1)
    streak_days: Mapped[int] = mapped_column(Integer, default=0)
    last_activity_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    user: Mapped["User"] = relationship(back_populates="wallet")

class Achievement(Base):
    """PARTIALLY IMPLEMENTED: Data is created but no GET endpoint exists to display achievements to users."""
    __tablename__ = "achievements"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    child_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    name: Mapped[str] = mapped_column(String(100))
    earned_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class ParentChildRequest(Base):
    __tablename__ = "parent_child_requests"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    parent_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    child_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    status: Mapped[str] = mapped_column(String(20), default="pending") # pending | approved | rejected
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class ThreadArchive(Base):
    """Archived OpenAI thread records for daily conversation tracking"""
    __tablename__ = "thread_archives"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    thread_id: Mapped[str] = mapped_column(String(255))
    archived_date: Mapped[date] = mapped_column(Date)
    conversation_mode: Mapped[str] = mapped_column(String(20))  # "parent_mode" | "child_mode"
    message_count: Mapped[int] = mapped_column(Integer, default=0)
    vector_db_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)  # ChromaDB ID
    summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class VectorizedConversation(Base):
    """Vectorized and summarized daily conversations stored for semantic search"""
    __tablename__ = "vectorized_conversations"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    conversation_date: Mapped[date] = mapped_column(Date)
    conversation_mode: Mapped[str] = mapped_column(String(20))  # "parent_mode" | "child_mode"
    summary: Mapped[str] = mapped_column(Text)
    vector_db_id: Mapped[str] = mapped_column(String(255), unique=True)  # ChromaDB collection ID
    dominant_sentiment: Mapped[str] = mapped_column(String(50), nullable=True)  # "positive" | "neutral" | "negative"
    key_topics: Mapped[str] = mapped_column(Text, nullable=True)  # JSON array of topics
    message_count: Mapped[int] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class TraitScore(Base):
    """Tracks scores for 5 core traits per child"""
    __tablename__ = "trait_scores"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    child_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    trait_name: Mapped[str] = mapped_column(String(50))  # Patience, Responsibility, Emotional Control, Social Skills, Confidence
    score: Mapped[int] = mapped_column(Integer)  # 0-100
    history: Mapped[str] = mapped_column(Text, nullable=True)  # JSON array of historical scores
    last_updated: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class MissionPlan(Base):
    """Mission with plan details, trait targeting, and difficulty assessment"""
    __tablename__ = "mission_plans"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    child_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    parent_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id"), nullable=True)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text)
    target_trait: Mapped[str] = mapped_column(String(50))  # Which trait this targets
    requires_plan: Mapped[bool] = mapped_column(Boolean)  # True if multi-step plan, False if quick task
    difficulty_level: Mapped[str] = mapped_column(String(20))  # "easy", "medium", "hard"
    points_reward: Mapped[int] = mapped_column(Integer)  # Points earned on completion
    status: Mapped[str] = mapped_column(String(20), default="proposed")  # proposed, accepted, in_progress, completed, rejected
    created_by: Mapped[str] = mapped_column(String(10))  # "parent" or "child"
    negotiation_status: Mapped[str] = mapped_column(String(50), nullable=True)  # For parent-initiated plans: agreed, objecting, modified
    objection_count: Mapped[int] = mapped_column(Integer, default=0)  # How many times child objected
    proposed_modifications: Mapped[str] = mapped_column(Text, nullable=True)  # JSON with AI's easier versions offered
    due_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

class StorySession(Base):
    """Interactive story sessions for trait learning"""
    __tablename__ = "story_sessions"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    child_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    story_type: Mapped[str] = mapped_column(String(50))  # "trait_remediation", "problem_solving", "emotion_management", "user_requested"
    target_trait: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # Which trait if applicable
    target_problem: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)  # What problem being addressed
    story_content: Mapped[str] = mapped_column(Text)  # The full story text
    current_segment: Mapped[int] = mapped_column(Integer, default=0)  # Which segment we're on
    child_responses: Mapped[str] = mapped_column(Text, nullable=True)  # JSON array of child's responses
    status: Mapped[str] = mapped_column(String(20), default="in_progress")  # in_progress, completed, paused
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

class RedemptionRequest(Base):
    """Child's reward redemption requests"""
    __tablename__ = "redemption_requests"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    child_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    reward_id: Mapped[Optional[int]] = mapped_column(ForeignKey("rewards.id"), nullable=True)
    reward_name: Mapped[str] = mapped_column(String(200))
    points_cost: Mapped[int] = mapped_column(Integer)
    points_frozen: Mapped[int] = mapped_column(Integer)  # Amount frozen pending approval
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending, approved, rejected
    requested_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    responded_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    parent_response_note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

class Reward(Base):
    """Parent-created rewards children can redeem"""
    __tablename__ = "rewards"
    
    id: Mapped[int] = mapped_column(primary_key=True)
    parent_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    child_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    name: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text, nullable=True)
    points_cost: Mapped[int] = mapped_column(Integer)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
