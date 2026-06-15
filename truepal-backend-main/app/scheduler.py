"""
Background Scheduler for Automatic Daily Tasks

Handles:
- Automatic conversation summarization at midnight
- Daily cleanup tasks
"""

import logging
import asyncio
from datetime import datetime, time
from typing import Optional
from sqlalchemy.orm import Session
from openai import AsyncOpenAI
import os

from app.database import SessionLocal
from app.models.models import User
from app.ai_services.conversation_vectorizer import ConversationVectorizer
from app.ai_services.thread_manager import ThreadManagementService

logger = logging.getLogger(__name__)


class DailyScheduler:
    """Handles scheduled daily tasks"""
    
    def __init__(self):
        self.is_running = False
        self.task: Optional[asyncio.Task] = None
    
    async def start(self):
        """Start the scheduler"""
        if self.is_running:
            logger.warning("Scheduler already running")
            return
        
        self.is_running = True
        self.task = asyncio.create_task(self._schedule_loop())
        logger.info("✅ Daily scheduler started")
    
    async def stop(self):
        """Stop the scheduler"""
        self.is_running = False
        if self.task:
            self.task.cancel()
            try:
                await self.task
            except asyncio.CancelledError:
                pass
        logger.info("Scheduler stopped")
    
    async def _schedule_loop(self):
        """Main scheduling loop"""
        while self.is_running:
            try:
                # Calculate time until midnight
                now = datetime.now()
                midnight = datetime.combine(now.date(), time(0, 0, 0))
                
                # If it's past midnight today, target tomorrow's midnight
                if now >= midnight:
                    from datetime import timedelta
                    midnight = midnight + timedelta(days=1)
                
                seconds_until_midnight = (midnight - now).total_seconds()
                
                logger.info(f"Next summarization in {seconds_until_midnight/3600:.1f} hours (at {midnight})")
                
                # Sleep until midnight
                await asyncio.sleep(seconds_until_midnight)
                
                # Run the daily summarization
                if self.is_running:
                    await self._run_daily_summarization()
                
                # Small buffer to avoid running twice
                await asyncio.sleep(60)
                
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error in scheduler loop: {e}")
                # Wait 1 hour before retrying on error
                await asyncio.sleep(3600)
    
    async def _run_daily_summarization(self):
        """
        Run automatic conversation summarization for all users with active threads.
        Called at midnight each day.
        """
        logger.info("🌙 Running automatic daily conversation summarization...")
        
        db = SessionLocal()
        try:
            # Get all users with active threads from yesterday
            from datetime import date, timedelta
            yesterday = date.today() - timedelta(days=1)
            
            users = db.query(User).filter(
                User.current_thread_id.isnot(None),
                User.thread_date == yesterday
            ).all()
            
            if not users:
                logger.info("No active threads from yesterday to summarize")
                return
            
            logger.info(f"Found {len(users)} users with threads to summarize")
            
            # Initialize services
            openai_client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
            thread_manager = ThreadManagementService(openai_client, db)
            vectorizer = ConversationVectorizer(openai_client, db)
            
            success_count = 0
            fail_count = 0
            
            for user in users:
                try:
                    logger.info(f"Summarizing conversation for user {user.id} (thread: {user.current_thread_id})")
                    
                    # Determine conversation mode (default to child_mode if not specified)
                    mode = "child_mode" if user.role == "child" else "parent_mode"
                    
                    # Vectorize the conversation
                    vectorized = await vectorizer.vectorize_daily_conversation(
                        user_id=user.id,
                        thread_id=user.current_thread_id,
                        conversation_mode=mode,
                        conversation_date=yesterday,
                    )
                    
                    if vectorized:
                        # Archive the thread
                        await thread_manager._archive_thread(user, mode)
                        success_count += 1
                        logger.info(f"✅ Successfully summarized and archived conversation for user {user.id}")
                    else:
                        fail_count += 1
                        logger.warning(f"Failed to vectorize conversation for user {user.id}")
                
                except Exception as e:
                    fail_count += 1
                    logger.error(f"Error summarizing conversation for user {user.id}: {e}")
            
            logger.info(
                f"🎉 Daily summarization complete: {success_count} successful, "
                f"{fail_count} failed out of {len(users)} total"
            )
            
        except Exception as e:
            logger.error(f"Fatal error in daily summarization: {e}")
        finally:
            db.close()


# Global scheduler instance
_scheduler: Optional[DailyScheduler] = None


async def start_scheduler():
    """Start the global scheduler"""
    global _scheduler
    if _scheduler is None:
        _scheduler = DailyScheduler()
    await _scheduler.start()


async def stop_scheduler():
    """Stop the global scheduler"""
    global _scheduler
    if _scheduler:
        await _scheduler.stop()
