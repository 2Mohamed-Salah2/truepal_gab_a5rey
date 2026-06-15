"""
ChatRouter: Endpoints for conversation management

Endpoints:
- POST /chat/initiate - Start/initialize daily conversation
- POST /chat/send - Send message to AI
- GET /chat/history - Retrieve conversation history
- POST /chat/end-day - End day and vectorize conversation
- POST /chat/search - Search past conversations
"""

import json
import asyncio
import logging
import tempfile
import os
from datetime import date
from urllib.parse import quote
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Request
from fastapi.responses import Response, StreamingResponse
from sqlalchemy.orm import Session
from ..database import get_db
from ..dependencies import get_current_user
from ..models.models import User, VectorizedConversation, ChatMessage
from ..schemas.chat_schema import (
    ChatMessageRequest,
    ChatMessageResponse,
    InitiateChatRequest,
    InitiateChatResponse,
    ThreadMetadata,
    ConversationHistoryRequest,
    ConversationHistoryResponse,
    MessageInHistory,
    EndDayConversationRequest,
    EndDayConversationResponse,
    ConversationSearchRequest,
    ConversationSearchResponse,
    ConversationSearchResult,
    VectorizedConversationResponse,
)
from ..schemas.schemas import ChatRequest
from ..ai_services.ai_core_v3 import CoreAIEngineV3
from ..ai_services.thread_manager import ThreadManagementService
from ..ai_services.conversation_vectorizer import ConversationVectorizer

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/chat", tags=["Chat"])


@router.post("/send", response_model=ChatMessageResponse)
async def send_message(
    request: Request,
    chat_request_body: ChatMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Send a message and get AI response.
    This uses the existing CoreAIEngine but ensures thread management is updated.
    """
    try:
        # Toggle between legacy and new AI core
        USE_V3 = os.getenv("USE_AI_CORE_V3", "true").lower() == "true"
        ai_engine = CoreAIEngineV3(db)
       
        # Create ChatRequest for CoreAIEngine
        chat_request = ChatRequest(
            user_id=current_user.id,
            message=chat_request_body.message,
            is_voice=chat_request_body.is_voice,
            is_parent=(current_user.role == "parent"),
            target_child_id=getattr(chat_request_body, "target_child_id", None),
            image_url=chat_request_body.image_url,
        )

        # Process through existing engine
        response = await ai_engine.process_message(chat_request)

        # Make audio URL absolute if present
        action_data = response.client_action_data
        if action_data and "audio_url" in action_data:
            base_url = str(request.base_url).rstrip("/")
            if action_data["audio_url"].startswith("/"):
                action_data["audio_url"] = f"{base_url}{action_data['audio_url']}"

        return ChatMessageResponse(
            response_text=response.response_text,
            client_action_type=response.client_action_type,
            client_action_data=action_data,
        )

    except Exception as e:
        logger.error(f"Error processing message for user {current_user.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to process message")


@router.get("/messages")
async def get_today_messages(
    child_id: int | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Return the current user's persisted chat messages for TODAY, in chronological order.

    The frontend uses this to rehydrate the chat when the user returns to the screen.
    Only today's messages are returned (24h per-day session); older rows are retained in
    the DB for the memory/analytics system but are not displayed.

    Parents may pass `child_id` to load the conversation associated with a specific child.
    """
    try:
        query = db.query(ChatMessage).filter(
            ChatMessage.user_id == current_user.id,
            ChatMessage.conversation_date == date.today(),
        )
        if child_id is not None:
            query = query.filter(ChatMessage.child_id == child_id)

        messages = query.order_by(ChatMessage.created_at.asc()).all()

        return [
            {
                "id": m.id,
                "sender": "user" if m.role == "user" else "ai",
                "role": m.role,
                "content_type": m.content_type,
                "content": m.content,
                "media_url": m.media_url,
                "child_id": m.child_id,
                "created_at": m.created_at,
            }
            for m in messages
        ]
    except Exception as e:
        logger.error(f"Error retrieving today's messages for user {current_user.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve messages")


@router.post("/history", response_model=ConversationHistoryResponse)
async def get_conversation_history(
    request: ConversationHistoryRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Retrieve conversation history for the current or specified thread.
    """
    try:
        from openai import AsyncOpenAI
        import os

        if not current_user.current_thread_id:
            raise HTTPException(
                status_code=404, detail="No active thread found"
            )

        openai_client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
        thread_manager = ThreadManagementService(openai_client, db)

        # Get messages from thread
        messages = await thread_manager.get_thread_messages(
            current_user.current_thread_id
        )

        # Convert to response format
        history_messages = []
        for msg in reversed(messages):  # Chronological order
            history_messages.append(
                MessageInHistory(
                    sender="user" if msg.role == "user" else "ai",
                    content=msg.content[0].text.value if msg.content else "",
                    created_at=msg.created_at,
                )
            )

        return ConversationHistoryResponse(
            thread_id=current_user.current_thread_id,
            thread_date=current_user.thread_date,
            conversation_mode=request.mode or "child_mode",
            messages=history_messages[-request.limit :],  # Last N messages
            total_count=len(history_messages),
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error retrieving history for user {current_user.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve history")


@router.post("/end-day", response_model=EndDayConversationResponse)
async def end_day_conversation(
    request: EndDayConversationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    End daily conversation and vectorize it.
    Called when user ends their chat session for the day.
    Summarizes conversation, stores to ChromaDB, and archives thread.
    """
    try:
        from openai import AsyncOpenAI
        import os

        if not current_user.current_thread_id:
            raise HTTPException(
                status_code=404, detail="No active thread to end"
            )

        # Initialize services
        openai_client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
        thread_manager = ThreadManagementService(openai_client, db)
        vectorizer = ConversationVectorizer(openai_client, db)

        # Vectorize the conversation
        vectorized = await vectorizer.vectorize_daily_conversation(
            user_id=current_user.id,
            thread_id=current_user.current_thread_id,
            conversation_mode=request.mode,
            conversation_date=current_user.thread_date,
        )

        # Archive thread
        await thread_manager._archive_thread(current_user, request.mode)

        return EndDayConversationResponse(
            success=vectorized is not None,
            summary=vectorized.summary if vectorized else None,
            vector_db_id=vectorized.vector_db_id if vectorized else None,
            thread_archived=True,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error ending conversation for user {current_user.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to end conversation")


@router.post("/search", response_model=ConversationSearchResponse)
async def search_conversations(
    request: ConversationSearchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Semantic search over past conversations.
    Uses ChromaDB for similarity matching.
    """
    try:
        from openai import AsyncOpenAI
        import os

        # Initialize services
        openai_client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
        vectorizer = ConversationVectorizer(openai_client, db)

        # Search conversations
        search_results = await vectorizer.search_conversations(
            user_id=current_user.id,
            query=request.query,
            n_results=request.n_results,
        )

        # Convert to response format
        results = []
        for result in search_results:
            metadata = result["metadata"]
            topics = json.loads(metadata.get("topics", "[]"))
            results.append(
                ConversationSearchResult(
                    conversation_date=metadata["conversation_date"],
                    conversation_mode=metadata["conversation_mode"],
                    summary=result["summary"],
                    sentiment=metadata.get("sentiment", "unknown"),
                    topics=topics,
                    relevance_score=result["distance"],  # Pinecone returns similarity score
                )
            )

        return ConversationSearchResponse(query=request.query, results=results)

    except Exception as e:
        logger.error(f"Error searching conversations for user {current_user.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to search conversations")


@router.get("/vectorized-history", response_model=list[VectorizedConversationResponse])
async def get_vectorized_conversation_history(
    mode: str | None = None,
    limit: int = 30,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get list of all vectorized conversations for a user.
    Useful for analytics and review.
    """
    try:
        query = db.query(VectorizedConversation).filter(
            VectorizedConversation.user_id == current_user.id
        )

        if mode:
            query = query.filter(VectorizedConversation.conversation_mode == mode)

        conversations = (
            query.order_by(VectorizedConversation.conversation_date.desc())
            .limit(limit)
            .all()
        )

        result = []
        for conv in conversations:
            topics = json.loads(conv.key_topics) if conv.key_topics else []
            result.append(
                VectorizedConversationResponse(
                    id=conv.id,
                    user_id=conv.user_id,
                    conversation_date=conv.conversation_date,
                    conversation_mode=conv.conversation_mode,
                    summary=conv.summary,
                    vector_db_id=conv.vector_db_id,
                    dominant_sentiment=conv.dominant_sentiment,
                    key_topics=topics,
                    message_count=conv.message_count,
                )
            )

        return result

    except Exception as e:
        logger.error(f"Error retrieving vectorized history for user {current_user.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve history")

@router.post("/voice/process")
async def process_voice_message(
    audio_file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Process voice input and return voice audio response.
    
    This endpoint:
    1. Receives audio file from frontend (WebM, MP3, WAV, etc.)
    2. Transcribes audio to text using OpenAI Whisper (STT)
    3. Processes text through AI with voice constraints
    4. Converts AI response to audio using OpenAI TTS
    5. Returns audio file
    
    Full voice → voice pipeline handled by backend.
    """
    try:
        from openai import AsyncOpenAI
        
        # Initialize OpenAI client
        openai_client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
        
        # Save uploaded audio to temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix=".webm") as temp_audio:
            content = await audio_file.read()
            temp_audio.write(content)
            temp_audio_path = temp_audio.name

        try:
            # Step 1: Transcribe audio to text (STT) using Whisper
            logger.info(f"Transcribing audio for user {current_user.id}")
            with open(temp_audio_path, "rb") as audio:
                transcription = await openai_client.audio.transcriptions.create(
                    model="whisper-1",
                    file=audio,
                    language="en"  # Change to None for auto-detect or specify user's language
                )
            
            transcribed_text = transcription.text
            logger.info(f"Transcribed text: {transcribed_text}")

            # Step 2: Process through AI
            USE_V3 = os.getenv("USE_AI_CORE_V3", "true").lower() == "true"
            ai_engine = CoreAIEngineV3(db)


            chat_request = ChatRequest(
                user_id=current_user.id,
                message=transcribed_text,
                is_voice=True,
                is_parent=(current_user.role == "parent"),
            )

            response = await ai_engine.process_message(chat_request)
            response_text = response.response_text
            
            logger.info(f"AI response: {response_text}")

            # Step 3: Convert response to audio (TTS)
            # Prefer ElevenLabs TTS (streamed directly to client)
            try:
                from app.ai_services.tts_service import stream_elevenlabs_audio

                audio_stream = stream_elevenlabs_audio(response_text, current_user.gender)

                return StreamingResponse(
                    content=audio_stream,
                    media_type="audio/mpeg",
                    headers={
                        "Content-Disposition": "attachment; filename=response.mp3",
                        "X-Transcribed-Text": quote(transcribed_text, safe=''),
                        "X-Response-Text": quote(response_text, safe='')
                    }
                )

            except Exception as e:
                logger.warning(f"ElevenLabs TTS failed, falling back to OpenAI TTS: {e}")

            # Fallback: OpenAI TTS (keeps existing behavior if ElevenLabs not available)
            tts_response = await openai_client.audio.speech.create(
                model="tts-1",
                voice="nova",
                input=response_text,
                response_format="mp3"
            )

            audio_content = tts_response.content

            return Response(
                content=audio_content,
                media_type="audio/mpeg",
                headers={
                    "Content-Disposition": "attachment; filename=response.mp3",
                    "X-Transcribed-Text": quote(transcribed_text, safe=''),
                    "X-Response-Text": quote(response_text, safe='')
                }
            )

        finally:
            # Clean up temporary file
            if os.path.exists(temp_audio_path):
                os.unlink(temp_audio_path)

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error processing voice message for user {current_user.id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to process voice message: {str(e)}")


@router.get("/voice/constraints")
async def get_voice_constraints():
    """
    Get current voice output constraints.
    Useful for frontend to understand limitations.
    """
    from app.ai_services.voice_adapter import VoiceConstraintAdapter

    adapter = VoiceConstraintAdapter()
    
    return {
        "max_sentence_length_words": adapter.MAX_SENTENCE_LENGTH,
        "max_response_length_words": adapter.MAX_RESPONSE_LENGTH,
        "recommendations": {
            "use_simple_sentences": True,
            "avoid_complex_punctuation": True,
            "expand_abbreviations": True,
            "spell_out_numbers": True,
            "no_special_characters": True,
        },
        "system_prompt_addendum": adapter.add_voice_context_to_prompt(True),
    }