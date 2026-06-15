"""
Utility functions and helpers used across the TruePal application.

This module centralizes common validation, normalization, and calculation logic
to avoid code duplication.
"""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from .models.models import ParentChildLink


# Trait name normalization mapping
TRAIT_NAME_NORMALIZATION = {
    "patience": "Patience",
    "responsibility": "Responsibility",
    "emotional_control": "Emotional Control",
    "social_skills": "Social Skills",
    "confidence": "Confidence"
}


def normalize_trait_name(trait_name: str) -> str:
    """
    Normalize trait name to match database format (capitalized).
    
    Args:
        trait_name: Trait name in any case
        
    Returns:
        Properly capitalized trait name
        
    Example:
        normalize_trait_name("patience") -> "Patience"
        normalize_trait_name("emotional_control") -> "Emotional Control"
    """
    return TRAIT_NAME_NORMALIZATION.get(trait_name.lower(), trait_name)


def calculate_level(total_points: int) -> int:
    """
    Calculate user level based on total points.
    
    Formula: Level increases every 100 points.
    - 0-99 points: Level 1
    - 100-199 points: Level 2
    - etc.
    
    Args:
        total_points: Total points accumulated
        
    Returns:
        Current level (minimum 1)
    """
    return (total_points // 100) + 1


def verify_parent_child_link(
    db: Session,
    parent_id: int,
    child_id: int,
    error_message: str = "You are not linked to this child"
) -> ParentChildLink:
    """
    Verify that a parent-child relationship exists.
    
    Raises HTTPException if link doesn't exist.
    
    Args:
        db: Database session
        parent_id: Parent user ID
        child_id: Child user ID
        error_message: Custom error message if link not found
        
    Returns:
        ParentChildLink if found
        
    Raises:
        HTTPException: 403 if link not found
    """
    link = db.query(ParentChildLink).filter(
        ParentChildLink.parent_id == parent_id,
        ParentChildLink.child_id == child_id
    ).first()
    
    if not link:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=error_message
        )
    
    return link


def verify_parent_role(user_role: str) -> None:
    """
    Verify user has parent role.
    
    Args:
        user_role: User's role string
        
    Raises:
        HTTPException: 403 if user is not a parent
    """
    if user_role != "parent":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Parent role required"
        )


def verify_child_role(user_role: str) -> None:
    """
    Verify user has child role.
    
    Args:
        user_role: User's role string
        
    Raises:
        HTTPException: 403 if user is not a child
    """
    if user_role != "child":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: Child role required"
        )
