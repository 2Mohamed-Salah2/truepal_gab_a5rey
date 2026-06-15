"""
StoryRouter: Endpoints for viewing story history

Stories are now generated and told during chat conversations by the AI.
This router only provides endpoints to view past stories.

Endpoints:
- GET /stories/history - Get completed stories
- GET /stories/active - Get in-progress stories
"""

import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from openai import AsyncOpenAI
from ..database import get_db
from ..dependencies import get_current_user, get_openai_client
from ..models.models import User, StorySession, ParentChildLink
from ..ai_services.story_generator import StoryGenerationService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/stories", tags=["Stories"])


@router.get("/history")
async def get_story_history(
    target_user_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    openai_client: AsyncOpenAI = Depends(get_openai_client),
):
    """Get completed stories for a user"""
    try:
        # Determine which user
        if target_user_id and current_user.role == "parent":
            link = (
                db.query(ParentChildLink)
                .filter(
                    ParentChildLink.parent_id == current_user.id,
                    ParentChildLink.child_id == target_user_id,
                )
                .first()
            )
            if not link:
                raise HTTPException(status_code=403, detail="Not linked to this user")
            query_user_id = target_user_id
        else:
            query_user_id = current_user.id

        story_generator = StoryGenerationService(openai_client, db)

        history = story_generator.get_story_history(query_user_id)

        return {
            "user_id": query_user_id,
            "story_count": len(history),
            "stories": history,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting story history: {e}")
        raise HTTPException(status_code=500, detail="Failed to get history")


@router.get("/active")
async def get_active_stories(
    target_user_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get in-progress and paused stories"""
    try:
        # Determine which user
        if target_user_id and current_user.role == "parent":
            link = (
                db.query(ParentChildLink)
                .filter(
                    ParentChildLink.parent_id == current_user.id,
                    ParentChildLink.child_id == target_user_id,
                )
                .first()
            )
            if not link:
                raise HTTPException(status_code=403, detail="Not linked to this user")
            query_user_id = target_user_id
        else:
            query_user_id = current_user.id

        stories = (
            db.query(StorySession)
            .filter(
                StorySession.child_id == query_user_id,
                StorySession.status.in_(["in_progress", "paused"]),
            )
            .order_by(StorySession.created_at.desc())
            .all()
        )

        return {
            "user_id": query_user_id,
            "story_count": len(stories),
            "stories": [
                {
                    "id": s.id,
                    "story_type": s.story_type,
                    "target_trait": s.target_trait,
                    "target_problem": s.target_problem,
                    "status": s.status,
                    "progress": {
                        "current": s.current_segment + 1,
                        "content_length": len(s.story_content.split()),
                    },
                    "created_at": s.created_at.isoformat(),
                }
                for s in stories
            ],
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting active stories: {e}")
        raise HTTPException(status_code=500, detail="Failed to get stories")
