"""Chat request/response schemas for conversation endpoints"""

from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field


class ChatMessageRequest(BaseModel):
    """Request to send a message to the AI"""
    message: str = Field(..., description="User message content")
    mode: str = Field(default="child_mode", description="Conversation mode: parent_mode or child_mode")
    is_voice: bool = Field(default=False, description="Whether message came from voice input")
    image_url: Optional[str] = Field(None, description="Optional image URL or base64 string")
    target_child_id: Optional[int] = Field(None, description="PARENT mode: optional UI hint for which child is being discussed. The AI may also resolve the child from conversation context.")
    
    class Config:
        json_schema_extra = {
            "example": {
                "message": "I want to work on my patience",
                "mode": "child_mode",
                "is_voice": False,
                "image_url": None,
            }
        }


class ChatMessageResponse(BaseModel):
    """Response from AI"""
    response_text: str
    client_action_type: Optional[str] = None
    client_action_data: Optional[dict] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    
    class Config:
        json_schema_extra = {
            "example": {
                "response_text": "That's great! Let's work on your patience...",
                "client_action_type": None,
                "client_action_data": None,
                "timestamp": "2025-12-24T10:30:00"
            }
        }


class ThreadMetadata(BaseModel):
    """Metadata about current thread"""
    thread_id: str
    thread_date: date
    message_count: int
    conversation_mode: str


class InitiateChatRequest(BaseModel):
    """Request to start/initialize a daily conversation"""
    mode: str = Field(default="child_mode", description="parent_mode or child_mode")
    
    class Config:
        json_schema_extra = {
            "example": {
                "mode": "child_mode"
            }
        }


class InitiateChatResponse(BaseModel):
    """Response when initializing chat"""
    thread_id: str
    thread_metadata: ThreadMetadata
    greeting_message: str
    
    class Config:
        json_schema_extra = {
            "example": {
                "thread_id": "thread_abc123",
                "thread_metadata": {
                    "thread_id": "thread_abc123",
                    "thread_date": "2025-12-24",
                    "message_count": 0,
                    "conversation_mode": "child_mode"
                },
                "greeting_message": "Hello! How can I help you today?"
            }
        }


class ConversationHistoryRequest(BaseModel):
    """Request to retrieve conversation history"""
    mode: Optional[str] = Field(None, description="Filter by mode")
    limit: int = Field(default=50, description="Number of recent messages")
    
    class Config:
        json_schema_extra = {
            "example": {
                "mode": "child_mode",
                "limit": 50
            }
        }


class MessageInHistory(BaseModel):
    """Individual message in conversation history"""
    sender: str  # "user" or "ai"
    content: str
    created_at: datetime


class ConversationHistoryResponse(BaseModel):
    """Response with conversation history"""
    thread_id: str
    thread_date: date
    conversation_mode: str
    messages: List[MessageInHistory]
    total_count: int
    
    class Config:
        json_schema_extra = {
            "example": {
                "thread_id": "thread_abc123",
                "thread_date": "2025-12-24",
                "conversation_mode": "child_mode",
                "messages": [
                    {
                        "sender": "user",
                        "content": "Hi",
                        "created_at": "2025-12-24T10:00:00"
                    }
                ],
                "total_count": 1
            }
        }


class EndDayConversationRequest(BaseModel):
    """Request to end conversation and vectorize it"""
    mode: str = Field(default="child_mode")
    
    class Config:
        json_schema_extra = {
            "example": {
                "mode": "child_mode"
            }
        }


class EndDayConversationResponse(BaseModel):
    """Response when ending conversation"""
    success: bool
    summary: Optional[str] = None
    vector_db_id: Optional[str] = None
    thread_archived: bool
    
    class Config:
        json_schema_extra = {
            "example": {
                "success": True,
                "summary": "Child discussed goals and practiced patience exercises",
                "vector_db_id": "conv_123_2025-12-24_child_mode",
                "thread_archived": True
            }
        }


class VectorizedConversationResponse(BaseModel):
    """Response with vectorized conversation data"""
    id: int
    user_id: int
    conversation_date: date
    conversation_mode: str
    summary: str
    vector_db_id: str
    dominant_sentiment: Optional[str]
    key_topics: Optional[List[str]]
    message_count: int
    
    class Config:
        from_attributes = True


class ConversationSearchRequest(BaseModel):
    """Request to search past conversations"""
    query: str = Field(..., description="Natural language search query")
    n_results: int = Field(default=5, description="Number of results")
    mode: Optional[str] = Field(None, description="Filter by mode")
    
    class Config:
        json_schema_extra = {
            "example": {
                "query": "conversations about patience",
                "n_results": 5
            }
        }


class ConversationSearchResult(BaseModel):
    """Single search result"""
    conversation_date: date
    conversation_mode: str
    summary: str
    sentiment: str
    topics: List[str]
    relevance_score: float  # 0-1, lower is better match
    
    class Config:
        json_schema_extra = {
            "example": {
                "conversation_date": "2025-12-23",
                "conversation_mode": "child_mode",
                "summary": "Discussed patience...",
                "sentiment": "positive",
                "topics": ["patience", "progress"],
                "relevance_score": 0.15
            }
        }


class ConversationSearchResponse(BaseModel):
    """Response with search results"""
    query: str
    results: List[ConversationSearchResult]
    
    class Config:
        json_schema_extra = {
            "example": {
                "query": "conversations about patience",
                "results": []
            }
        }
