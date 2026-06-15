"""
Utility functions and helpers used across the TruePal application.

This module centralizes common validation, normalization, and calculation logic
to avoid code duplication.
"""

from typing import List, Optional
from datetime import date
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from .models.models import ParentChildLink, User, TraitScore, MissionPlan, Alert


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


def get_linked_children(db: Session, parent_id: int) -> List[User]:
    """Return all child User rows linked to a parent (supports multiple children)."""
    return (
        db.query(User)
        .join(ParentChildLink, ParentChildLink.child_id == User.id)
        .filter(ParentChildLink.parent_id == parent_id)
        .all()
    )


def _calc_age(dob) -> Optional[int]:
    if not dob:
        return None
    today = date.today()
    return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))


def build_children_roster(db: Session, parent_id: int) -> List[dict]:
    """Build a compact snapshot of every linked child for AI context injection.

    Includes distinguishing features (age, gender) plus traits, pending missions and
    unread concerns so the AI can resolve WHICH child is being discussed from context,
    not just by name.
    """
    children = get_linked_children(db, parent_id)
    roster = []
    for child in children:
        traits = db.query(TraitScore).filter(TraitScore.child_id == child.id).all()
        pending = (
            db.query(MissionPlan)
            .filter(
                MissionPlan.child_id == child.id,
                MissionPlan.status.in_(["proposed", "accepted", "in_progress"]),
            )
            .all()
        )
        unread_alerts = (
            db.query(Alert)
            .filter(Alert.child_id == child.id, Alert.is_read == False)
            .count()
        )
        roster.append({
            "id": child.id,
            "name": child.name,
            "age": _calc_age(child.date_of_birth),
            "gender": child.gender or "",
            "traits": {t.trait_name: t.score for t in traits},
            "pending_missions": [{"id": m.id, "title": m.title, "trait": m.target_trait} for m in pending],
            "unread_alerts": unread_alerts,
        })
    return roster


def resolve_child_from_ref(db: Session, parent_id: int, child_ref: Optional[str]) -> Optional[User]:
    """Best-effort resolution of which linked child a parent is referring to.

    Matching is multi-signal: exact/partial name match first, then a distinguishing
    feature mentioned in child_ref (a trait name, gender, or 'younger'/'older').
    Returns the matched child, or None if ambiguous / no match (caller should then ask
    the parent to clarify rather than guess).
    """
    children = get_linked_children(db, parent_id)
    if not children:
        return None
    if len(children) == 1:
        return children[0]
    if not child_ref:
        return None

    ref = child_ref.strip().lower()

    # 1. Exact name match
    for c in children:
        if c.name and c.name.lower() == ref:
            return c
    # 2. Partial name match (unique)
    name_hits = [c for c in children if c.name and c.name.lower() in ref]
    if len(name_hits) == 1:
        return name_hits[0]
    # 3. Gender feature (unique)
    gender_hits = [c for c in children if c.gender and c.gender.lower() in ref]
    if len(gender_hits) == 1:
        return gender_hits[0]
    # 4. Age feature (younger / older), unique by extreme
    ages = [(c, _calc_age(c.date_of_birth)) for c in children]
    ages = [(c, a) for c, a in ages if a is not None]
    if ages:
        if "younger" in ref or "youngest" in ref or "small" in ref:
            return min(ages, key=lambda x: x[1])[0]
        if "older" in ref or "oldest" in ref or "big" in ref:
            return max(ages, key=lambda x: x[1])[0]

    # Ambiguous: let the caller ask for clarification
    return None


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
