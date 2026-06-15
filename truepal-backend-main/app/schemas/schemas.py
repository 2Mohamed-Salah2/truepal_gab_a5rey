from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import List, Optional
from datetime import datetime, date
from enum import Enum

# --- ENUMS (For Strict Validation) ---
class RoleEnum(str, Enum):
    PARENT = "parent"
    CHILD = "child"

class SenderEnum(str, Enum):
    USER = "user"
    AI = "ai"

class AlertSeverityEnum(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"

class ChatContextEnum(str, Enum):
    PARENT = "parent_mode"
    CHILD = "child_mode"

class RequestStatusEnum(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"

# --- 1. USER & AUTH ---

class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr
    role: RoleEnum
    date_of_birth: date
    gender: Optional[str] = None
    countery: Optional[str] = None
    city: Optional[str] = None

class UserCreate(UserBase):
    password: str = Field(..., min_length=8, description="Plain text password")

class UserUpdate(BaseModel):
    username: Optional[str] = Field(None, min_length=3)
    email: Optional[EmailStr] = None
    is_active: Optional[bool] = None

class UserRead(UserBase):
    id: int
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str
    refresh_token: Optional[str] = None

class RefreshRequest(BaseModel):
    refresh_token: str

class TokenData(BaseModel):
    username: Optional[str] = None

# --- 2. PARENT-CHILD RELATIONSHIPS ---

class ParentChildRequestCreate(BaseModel):
    child_email: EmailStr


class ParentChildRequestUpdate(BaseModel):
    status: RequestStatusEnum

class ParentChildRequestRead(BaseModel):
    id: int
    parent_id: int
    child_id: int
    status: str
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

# --- 3. CHAT & AI ---

class ChatRequest(BaseModel):
    """Request to send message to AI (used internally by CoreAIEngine)"""
    user_id: int
    message: str
    is_voice: bool = False
    is_parent: bool = False
    target_child_id: Optional[int] = None  # For parent mode: which child to discuss
    image_url: Optional[str] = None

class ChatResponse(BaseModel):
    """Response from AI (used internally by CoreAIEngine)"""
    response_text: str
    client_action_type: Optional[str] = None
    client_action_data: Optional[dict] = None

# --- 4. EMOTIONS & ALERTS ---

class AlertCreate(BaseModel):
    """Create new alert for child"""
    type: str = Field(..., min_length=3, description="Alert type e.g. 'anxiety', 'stress'")
    severity: AlertSeverityEnum
    message: str

class AlertRead(BaseModel):
    id: int
    type: str
    severity: str  # "low" | "medium" | "high"
    message: str
    is_read: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

# --- 5. GAMIFICATION (WALLET) ---

class WalletRead(BaseModel):
    child_id: int
    total_points: int
    level: int
    streak_days: int
    model_config = ConfigDict(from_attributes=True)

# --- 6. TRAITS ---

class EmotionLogCreate(BaseModel):
    emotion_type: str
    confidence: float = Field(..., ge=0, le=100)
    intensity: float = Field(..., ge=0, le=100)
    risk_level: str  # "low" | "medium" | "high"

class EmotionLogRead(BaseModel):
    id: int
    user_id: int
    emotion_type: str
    confidence: float
    intensity: float
    risk_level: str
    is_detected_from_chat: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class EmotionData(BaseModel):
    """Single emotion data point"""
    type: str
    count: int
    avg_intensity: float
    avg_confidence: float

class DailyEmotionResponse(BaseModel):
    """Summary of emotions for a single day"""
    emotion_count: int
    dominant_emotion: Optional[str]
    average_intensity: float
    high_risk_count: int
    emotions: List[EmotionData]

class EmotionPatternResponse(BaseModel):
    """Emotion patterns over time"""
    day: str
    emotions: List[str]
    avg_intensity: float
    dominant_emotion: Optional[str]
    high_risk_count: int
