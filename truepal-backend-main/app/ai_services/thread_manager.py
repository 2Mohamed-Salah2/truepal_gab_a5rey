"""
ThreadManagementService: Handles OpenAI thread lifecycle (create, archive, summarize)

Responsibilities:
- Get or create daily threads per user and conversation mode
- Archive old threads to ThreadArchive model
- Prepare threads for vectorization
- Inject memory primers before conversations
"""

import asyncio
import logging
from datetime import date, datetime
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_, desc
from openai import AsyncOpenAI

from ..models.models import ThreadArchive, User

logger = logging.getLogger(__name__)


class ThreadManagementService:
    """Manages OpenAI thread lifecycle with daily partitioning"""

    def __init__(self, client: AsyncOpenAI, db: Session):
        self.client = client
        self.db = db

    async def get_or_create_daily_thread(
        self,
        user: User,
        mode: str = "child_mode",
    ) -> str:
        """
        Get existing thread for today or create a new one.
        
        Args:
            user: User object
            mode: "parent_mode" or "child_mode"
            
        Returns:
            thread_id: OpenAI thread ID
        """
        today = date.today()

        # Check if user has existing thread for today in this mode
        if (
            user.current_thread_id
            and user.thread_date == today
            # Could extend this to track mode per thread if needed
        ):
            logger.info(f"Reusing thread {user.current_thread_id} for user {user.id}")
            return user.current_thread_id

        # Archive old thread if exists
        if user.current_thread_id and user.thread_date and user.thread_date < today:
            await self._archive_thread(user, mode)

        # Create new thread
        try:
            thread = await self.client.beta.threads.create()
            thread_id = thread.id

            # Update user's current thread
            user.current_thread_id = thread_id
            user.thread_date = today
            self.db.commit()

            logger.info(
                f"Created new thread {thread_id} for user {user.id} on {today}"
            )
            return thread_id

        except Exception as e:
            logger.error(f"Failed to create OpenAI thread for user {user.id}: {e}")
            raise

    async def _archive_thread(self, user: User, mode: str) -> None:
        """
        Archive old thread to ThreadArchive model.
        This preserves thread metadata before cleanup.
        """
        try:
            if not user.current_thread_id:
                return

            # Get message count from OpenAI
            messages = await self.client.beta.threads.messages.list(
                thread_id=user.current_thread_id
            )
            message_count = len(messages.data)

            # Create archive record
            archive = ThreadArchive(
                user_id=user.id,
                thread_id=user.current_thread_id,
                archived_date=user.thread_date,
                conversation_mode=mode,
                message_count=message_count,
            )
            self.db.add(archive)
            self.db.commit()

            logger.info(
                f"Archived thread {user.current_thread_id} for user {user.id} "
                f"with {message_count} messages"
            )

        except Exception as e:
            logger.error(f"Failed to archive thread for user {user.id}: {e}")

    async def get_thread_messages(self, thread_id: str) -> list:
        """
        Retrieve all messages from a thread.
        
        Args:
            thread_id: OpenAI thread ID
            
        Returns:
            List of message objects
        """
        try:
            messages = await self.client.beta.threads.messages.list(
                thread_id=thread_id
            )
            return messages.data
        except Exception as e:
            logger.error(f"Failed to retrieve messages from thread {thread_id}: {e}")
            raise

    async def send_message(
        self, thread_id: str, content: str, mode: str = "text"
    ) -> None:
        """
        Send a message to a thread.
        
        Args:
            thread_id: OpenAI thread ID
            content: Message content
            mode: "text" or "voice" (affects message formatting)
        """
        try:
            await self.client.beta.threads.messages.create(
                thread_id=thread_id, role="user", content=content
            )
            logger.debug(f"Message sent to thread {thread_id}")
        except Exception as e:
            logger.error(f"Failed to send message to thread {thread_id}: {e}")
            raise

    async def get_last_archived_thread(
        self, user_id: int, mode: str = "child_mode"
    ) -> Optional[ThreadArchive]:
        """
        Get the most recent archived thread for a user.
        Used for context injection in new conversations.
        
        Args:
            user_id: User ID
            mode: "parent_mode" or "child_mode"
            
        Returns:
            Most recent ThreadArchive record or None
        """
        archive = (
            self.db.query(ThreadArchive)
            .filter(
                and_(
                    ThreadArchive.user_id == user_id,
                    ThreadArchive.conversation_mode == mode,
                )
            )
            .order_by(desc(ThreadArchive.archived_date))
            .first()
        )
        return archive

    async def cleanup_old_threads(self, days_old: int = 30) -> None:
        """
        Cleanup old archived threads (optional maintenance task).
        
        Args:
            days_old: Archive threads older than this many days
        """
        try:
            cutoff_date = datetime.utcnow().date()
            from datetime import timedelta

            cutoff_date = cutoff_date - timedelta(days=days_old)

            deleted = (
                self.db.query(ThreadArchive)
                .filter(ThreadArchive.archived_date < cutoff_date)
                .delete()
            )
            self.db.commit()

            logger.info(f"Cleaned up {deleted} archived threads older than {days_old} days")

        except Exception as e:
            logger.error(f"Failed to cleanup old threads: {e}")
