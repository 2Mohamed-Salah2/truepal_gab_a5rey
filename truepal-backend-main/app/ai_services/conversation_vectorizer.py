import json
import logging
import os
from datetime import date
from typing import Optional, List
from pinecone import Pinecone
from sqlalchemy.orm import Session
from openai import AsyncOpenAI

from ..models.models import VectorizedConversation, ThreadArchive
from ..constants import RELEVANT_SUMMARIES_COUNT

logger = logging.getLogger(__name__)


class ConversationVectorizer:
    """Vectorizes and stores conversations for semantic search using Pinecone"""

    def __init__(self, client: AsyncOpenAI, db: Session):
        self.client = client
        self.db = db
        # Initialize Pinecone
        self.pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
        self.index = self.pc.Index(os.getenv("PINECONE_INDEX_NAME"))

    async def vectorize_daily_conversation(
        self,
        user_id: int,
        thread_id: str,
        conversation_mode: str,
        conversation_date: date,
    ) -> Optional[VectorizedConversation]:
        """
        Vectorize a day's conversation and store in Pinecone.
        
        Args:
            user_id: User ID
            thread_id: OpenAI thread ID
            conversation_mode: "parent_mode" or "child_mode"
            conversation_date: Date of conversation
            
        Returns:
            VectorizedConversation record or None if failed
        """
        try:
            # 1. Retrieve messages from thread
            messages_response = await self.client.beta.threads.messages.list(
                thread_id=thread_id
            )
            messages = messages_response.data

            if not messages:
                logger.warning(f"No messages found in thread {thread_id}")
                return None

            # 2. Build conversation text for summary
            conversation_text = self._build_conversation_text(messages)

            # 3. Generate summary using OpenAI (robust parse)
            summary, sentiment, topics = await self._generate_summary(
                conversation_text, conversation_mode
            )

            # 4. Generate Embedding via OpenAI
            embedding_response = await self.client.embeddings.create(
                input=summary,
                model="text-embedding-3-small"
            )
            vector = embedding_response.data[0].embedding

            # 5. Store in Pinecone with embeddings (upsert behavior)
            chroma_id = f"conv_{user_id}_{conversation_date.isoformat()}_{conversation_mode}"

            metadata_obj = {
                "user_id": str(user_id),
                "conversation_date": conversation_date.isoformat(),
                "conversation_mode": conversation_mode,
                "sentiment": sentiment,
                "topics": json.dumps(topics),
                "message_count": str(len(messages)),
                "text": summary,  # Store original summary text in metadata
            }

            try:
                # Upsert to Pinecone
                self.index.upsert(
                    vectors=[
                        {
                            "id": chroma_id,
                            "values": vector,
                            "metadata": metadata_obj
                        }
                    ]
                )
            except Exception as e:
                logger.error(f"Pinecone upsert failed for {chroma_id}: {e}")
                # We continue to SQLite even if Pinecone fails, but return None? 
                # Better to return the SQL record if that works.

            # 6. Store in SQLite (upsert by vector_db_id)
            existing_sql = (
                self.db.query(VectorizedConversation)
                .filter(VectorizedConversation.vector_db_id == chroma_id)
                .first()
            )

            if existing_sql:
                existing_sql.summary = summary
                existing_sql.dominant_sentiment = sentiment
                existing_sql.key_topics = json.dumps(topics)
                existing_sql.message_count = len(messages)
                self.db.commit()
                vectorized = existing_sql
            else:
                vectorized = VectorizedConversation(
                    user_id=user_id,
                    conversation_date=conversation_date,
                    conversation_mode=conversation_mode,
                    summary=summary,
                    vector_db_id=chroma_id,
                    dominant_sentiment=sentiment,
                    key_topics=json.dumps(topics),
                    message_count=len(messages),
                )
                self.db.add(vectorized)
                self.db.commit()

            logger.info(
                f"Vectorized conversation for user {user_id} on {conversation_date}"
            )
            return vectorized

        except Exception as e:
            logger.error(
                f"Failed to vectorize conversation for user {user_id}, "
                f"thread {thread_id}: {e}"
            )
            try:
                self.db.rollback()
            except Exception:
                pass
            return None

    def _build_conversation_text(self, messages: list) -> str:
        """
        Build concatenated conversation text from OpenAI messages.
        
        Args:
            messages: List of OpenAI message objects
            
        Returns:
            Concatenated conversation string
        """
        conversation_parts = []
        
        # Reverse to get chronological order
        for msg in reversed(messages):
            role = "User" if msg.role == "user" else "AI"
            content = msg.content[0].text.value if msg.content else ""
            conversation_parts.append(f"{role}: {content}")
        
        return "\n".join(conversation_parts)

    async def _generate_summary(
        self, conversation_text: str, mode: str
    ) -> tuple[str, str, list]:
        """
        Generate summary and extract metadata using OpenAI.
        
        Args:
            conversation_text: Full conversation
            mode: "parent_mode" or "child_mode"
            
        Returns:
            Tuple of (summary, sentiment, topics)
        """
        try:
            mode_context = (
                "parent-child guidance conversation"
                if mode == "parent_mode"
                else "child learning conversation"
            )

            response = await self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {
                        "role": "system",
                        "content": f"""You are analyzing a {mode_context}. 
                        Extract:
                        1. A concise 2-3 sentence summary
                        2. Overall sentiment (positive/neutral/negative)
                        3. 3-5 key topics discussed
                        
                        Return as JSON: {{"summary": "...", "sentiment": "...", "topics": ["...", "..."]}}""",
                    },
                    {"role": "user", "content": f"Analyze this conversation:\n\n{conversation_text}"},
                ],
                temperature=0.3,
            )

            raw = response.choices[0].message.content
            try:
                result = json.loads(raw)
            except Exception:
                # Try to extract JSON substring
                start = raw.find("{")
                end = raw.rfind("}")
                if start != -1 and end != -1 and end > start:
                    try:
                        result = json.loads(raw[start : end + 1])
                    except Exception:
                        result = {}
                else:
                    result = {}

            # Fallback summary if missing
            if not result:
                # Create a simple fallback: first 2 lines of conversation
                parts = conversation_text.splitlines()
                fallback_summary = " ".join(parts[:2])[:500]
                return (fallback_summary or "", "unknown", [])

            return (
                result.get("summary", ""),
                result.get("sentiment", "neutral"),
                result.get("topics", []),
            )

        except Exception as e:
            logger.error(f"Failed to generate summary: {e}")
            return ("", "unknown", [])

    async def search_conversations(
        self, user_id: int, query: str, n_results: int = RELEVANT_SUMMARIES_COUNT
    ) -> List[dict]:
        """
        Semantic search over past conversations using Pinecone.
        
        Args:
            user_id: User ID to search within
            query: Natural language search query
            n_results: Number of results to return
            
        Returns:
            List of relevant conversations with metadata
        """
        try:
            # 1. Generate Query Embedding
            embedding_response = await self.client.embeddings.create(
                input=query,
                model="text-embedding-3-small"
            )
            query_vector = embedding_response.data[0].embedding

            # 2. Query Pinecone
            results = self.index.query(
                vector=query_vector,
                top_k=n_results,
                filter={"user_id": str(user_id)},
                include_metadata=True
            )

            conversations = []
            if results and results.get("matches"):
                for match in results["matches"]:
                    metadata = match.get("metadata", {})
                    conversations.append({
                        "vector_db_id": match["id"],
                        "summary": metadata.get("text", ""),  # Summary stored in 'text' field
                        "distance": match.get("score", 0.0),  # Pinecone returns score (similarity)
                        "metadata": metadata,
                    })

            return conversations

        except Exception as e:
            logger.error(f"Failed to search conversations for user {user_id}: {e}")
            return []

    def get_recent_context(
        self, user_id: int, days: int = 7, mode: Optional[str] = None
    ) -> str:
        """
        Get recent conversation summaries for context injection from SQLite.
        
        Args:
            user_id: User ID
            days: Number of recent days to retrieve
            mode: Optional mode filter ("parent_mode" or "child_mode")
            
        Returns:
            Concatenated summaries as context string
        """
        try:
            from datetime import datetime, timedelta
            
            cutoff_date = datetime.utcnow().date() - timedelta(days=days)
            query = self.db.query(VectorizedConversation).filter(
                VectorizedConversation.user_id == user_id,
                VectorizedConversation.conversation_date >= cutoff_date,
            )
            
            if mode:
                query = query.filter(VectorizedConversation.conversation_mode == mode)
            
            conversations = query.order_by(
                VectorizedConversation.conversation_date.desc()
            ).all()

            context_parts = []
            for conv in conversations:
                context_parts.append(
                    f"[{conv.conversation_date}] {conv.summary}"
                )

            return "\n".join(context_parts)

        except Exception as e:
            logger.error(f"Failed to retrieve recent context for user {user_id}: {e}")
            return ""


    def get_recent_context(
        self, user_id: int, days: int = 7, mode: Optional[str] = None
    ) -> str:
        """
        Get recent conversation summaries for context injection.
        
        Args:
            user_id: User ID
            days: Number of recent days to retrieve
            mode: Optional mode filter ("parent_mode" or "child_mode")
            
        Returns:
            Concatenated summaries as context string
        """
        try:
            from datetime import datetime, timedelta
            
            cutoff_date = datetime.utcnow().date() - timedelta(days=days)
            query = self.db.query(VectorizedConversation).filter(
                VectorizedConversation.user_id == user_id,
                VectorizedConversation.conversation_date >= cutoff_date,
            )
            
            if mode:
                query = query.filter(VectorizedConversation.conversation_mode == mode)
            
            conversations = query.order_by(
                VectorizedConversation.conversation_date.desc()
            ).all()

            context_parts = []
            for conv in conversations:
                context_parts.append(
                    f"[{conv.conversation_date}] {conv.summary}"
                )

            return "\n".join(context_parts)

        except Exception as e:
            logger.error(f"Failed to retrieve recent context for user {user_id}: {e}")
            return ""
