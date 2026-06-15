import logging
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from ..database import get_db
from ..dependencies import get_current_user
from ..models.models import User, ParentChildLink, TraitScore
from ..ai_services.trait_system import TraitSystem
from ..utils import normalize_trait_name, verify_parent_child_link
from ..constants import POSITIVE_FEEDBACK_TRAIT_BOOST, NEGATIVE_FEEDBACK_TRAIT_PENALTY

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/traits", tags=["Traits"])


class TraitFeedback(BaseModel):
    """Parent feedback on child's trait behavior"""
    child_id: int
    trait_name: str  # patience, responsibility, emotional_control, social_skills, confidence
    behavior_description: str  # e.g., "interrupted me 3 times during dinner"
    is_positive: bool  # True for good behavior, False for needs improvement


class TraitResponse(BaseModel):
    """Trait score information"""
    trait_name: str
    score: int
    last_updated: datetime
    history: Optional[List[int]] = None


@router.post("/feedback", status_code=status.HTTP_201_CREATED)
async def submit_trait_feedback(
    feedback: TraitFeedback,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Parent submits feedback about child's behavior that affects trait scores.
    AI will process the feedback and adjust trait accordingly.
    """
    try:
        # Verify parent is linked to child
        if current_user.role != "parent":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only parents can submit trait feedback"
            )
        
        verify_parent_child_link(current_user.id, feedback.child_id, db)
        
        # Determine trait adjustment based on feedback
        change = POSITIVE_FEEDBACK_TRAIT_BOOST if feedback.is_positive else NEGATIVE_FEEDBACK_TRAIT_PENALTY
        
        # Normalize trait name to match database
        normalized_trait = normalize_trait_name(feedback.trait_name)
        
        # Update trait
        trait_system = TraitSystem(db)
        trait = trait_system.update_trait_score(
            feedback.child_id,
            normalized_trait,
            change,
            f"Parent feedback: {feedback.behavior_description}"
        )
        
        if not trait:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Trait not found or failed to update"
            )
        
        logger.info(
            f"📊 Trait '{feedback.trait_name}' updated to {trait.score} "
            f"({change:+d}) for child {feedback.child_id} based on parent feedback"
        )
        
        return {
            "success": True,
            "trait_name": feedback.trait_name,
            "new_score": trait.score,
            "change": change,
            "message": f"Thank you for the feedback! {trait.trait_name.title()} updated."
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error submitting trait feedback: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process feedback"
        )


@router.get("/child/{child_id}", response_model=List[TraitResponse])
async def get_child_traits(
    child_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get all trait scores for a child.
    Parents can view their linked children, children can view themselves.
    """
    try:
        # Verify access
        if current_user.id != child_id:
            verify_parent_child_link(db, current_user.id, child_id)
        
        # Get or initialize traits
        trait_system = TraitSystem(db)
        traits = trait_system.get_or_initialize_traits(child_id)
        
        # Parse history JSON
        import json
        result = []
        for trait in traits:
            history = json.loads(trait.history) if trait.history else []
            result.append({
                "trait_name": trait.trait_name,
                "score": trait.score,
                "last_updated": trait.last_updated,
                "history": history
            })
        
        return result
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting child traits: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve traits"
        )
