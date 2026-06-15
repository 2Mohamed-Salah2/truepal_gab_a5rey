"""
PlanningRouter: Endpoints for mission planning, negotiation, and trait-based goals

Endpoints:
- POST /planning/propose-mission - Parent or child proposes mission
- POST /planning/{mission_id}/respond - Child responds to proposed mission
- POST /planning/{mission_id}/object - Child objects with reason
- GET /planning/active-missions - Get active missions for child
- GET /planning/traits - Get child's trait scores and dashboard
- POST /planning/analyze-plan - AI analyzes if plan is needed
"""

import json
import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Path
from sqlalchemy.orm import Session
from openai import AsyncOpenAI
from ..database import get_db
from ..dependencies import get_current_user, get_openai_client
from ..models.models import (
    User,
    MissionPlan,
    TraitScore,
    ParentChildLink,
    Wallet,
)
from ..ai_services.trait_system import TraitSystem, CORE_TRAITS
from ..ai_services.objection_handler import ObjectionHandlingService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/planning", tags=["Planning & Missions"])


class ProposeMissionRequest:
    """Request to propose a new mission"""

    def __init__(self, title: str, description: str, target_trait: Optional[str] = None):
        self.title = title
        self.description = description
        self.target_trait = target_trait


class MissionResponseRequest:
    """Child's response to proposed mission"""

    def __init__(self, accepted: bool, objection_reason: Optional[str] = None):
        self.accepted = accepted
        self.objection_reason = objection_reason


@router.post("/propose-mission")
async def propose_mission(
    title: str = Query(..., description="Mission title"),
    description: str = Query(..., description="Mission description"),
    target_child_id: Optional[int] = Query(None, description="Child ID (parent proposing)"),
    target_trait: Optional[str] = Query(None, description="Which trait to target"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    openai_client: AsyncOpenAI = Depends(get_openai_client),
):
    """
    Propose a new mission or goal.
    
    Parent can propose for child. Child proposes for self.
    AI will analyze if plan is needed and propose difficulty/points.
    """
    try:
        # Determine creator and target
        if current_user.role == "parent":
            if not target_child_id:
                raise HTTPException(
                    status_code=400,
                    detail="Parent must specify target_child_id"
                )
            # Verify link
            link = (
                db.query(ParentChildLink)
                .filter(
                    ParentChildLink.parent_id == current_user.id,
                    ParentChildLink.child_id == target_child_id,
                )
                .first()
            )
            if not link:
                raise HTTPException(
                    status_code=403, detail="Not linked to this child"
                )
            child_id = target_child_id
            created_by = "parent"
            parent_id = current_user.id
        else:
            child_id = current_user.id
            created_by = "child"
            parent_id = None

        # Use AI to analyze mission and determine requirements
        plan_analysis = await _analyze_mission_with_ai(
            openai_client, title, description, target_trait
        )

        # Create mission in "proposed" state
        mission = MissionPlan(
            child_id=child_id,
            parent_id=parent_id if created_by == "parent" else None,
            title=title,
            description=description,
            target_trait=target_trait or plan_analysis.get("suggested_trait"),
            requires_plan=plan_analysis.get("requires_plan", False),
            difficulty_level=plan_analysis.get("difficulty", "medium"),
            points_reward=plan_analysis.get("points", 10),
            status="proposed",
            created_by=created_by,
        )

        db.add(mission)
        db.commit()

        logger.info(
            f"Mission {mission.id} proposed by {created_by}: {title}"
        )

        return {
            "mission_id": mission.id,
            "title": mission.title,
            "description": mission.description,
            "target_trait": mission.target_trait,
            "requires_plan": mission.requires_plan,
            "difficulty": mission.difficulty_level,
            "points": mission.points_reward,
            "status": "proposed",
            "ai_analysis": plan_analysis.get("summary", ""),
            "next_step": "Child needs to respond to this proposal",
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error proposing mission: {e}")
        raise HTTPException(status_code=500, detail="Failed to propose mission")


@router.post("/missions/{mission_id}/respond")
async def respond_to_mission(
    mission_id: int,
    accepted: bool = Query(..., description="True to accept, False to object"),
    objection_reason: Optional[str] = Query(None, description="Why rejecting if applicable"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    openai_client: AsyncOpenAI = Depends(get_openai_client),
):
    """
    Child responds to a proposed mission.
    If rejecting, triggers objection handling.
    """
    try:
        mission = db.query(MissionPlan).filter(MissionPlan.id == mission_id).first()
        if not mission:
            raise HTTPException(status_code=404, detail="Mission not found")

        # Verify child is responding
        if mission.child_id != current_user.id:
            raise HTTPException(status_code=403, detail="Unauthorized")

        if mission.status != "proposed":
            raise HTTPException(status_code=400, detail="Mission not in proposed state")

        if accepted:
            mission.status = "accepted"
            mission.negotiation_status = "agreed"
            db.commit()

            return {
                "mission_id": mission.id,
                "status": "accepted",
                "message": f"Great! Let's work on '{mission.title}' together.",
                "next_step": "Mission is now active and child can start",
            }
        else:
            # Child objected - trigger objection handling
            objection_handler = ObjectionHandlingService(openai_client, db)

            objection_result = await objection_handler.handle_objection(
                mission,
                objection_reason or "Not interested",
                child_context="",
            )

            return {
                "mission_id": mission.id,
                "status": "objection_handled",
                "objection_reason": objection_reason,
                "objection_count": mission.objection_count,
                "alternatives": objection_result.get("alternatives", []),
                "strategy": objection_result.get("strategy", ""),
                "message": "I understand! Here are some alternatives that might work better...",
            }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error responding to mission {mission_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to respond to mission")


@router.get("/active-missions")
async def get_active_missions(
    target_user_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get active/in-progress missions for a user.
    Parent can query their linked children.
    """
    try:
        # Determine which user to query
        if target_user_id and current_user.role == "parent":
            # Verify link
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

        # Get active missions
        missions = (
            db.query(MissionPlan)
            .filter(
                MissionPlan.child_id == query_user_id,
                MissionPlan.status.in_(["proposed", "accepted", "in_progress"]),
            )
            .order_by(MissionPlan.created_at.desc())
            .all()
        )

        return {
            "user_id": query_user_id,
            "mission_count": len(missions),
            "missions": [
                {
                    "id": m.id,
                    "title": m.title,
                    "description": m.description,
                    "target_trait": m.target_trait,
                    "difficulty": m.difficulty_level,
                    "points": m.points_reward,
                    "status": m.status,
                    "created_by": m.created_by,
                    "created_at": m.created_at.isoformat(),
                }
                for m in missions
            ],
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting active missions: {e}")
        raise HTTPException(status_code=500, detail="Failed to get missions")


@router.get("/completed-missions")
async def get_completed_missions(
    target_user_id: Optional[int] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get completed missions for a user.
    Parent can query their linked children.
    """
    try:
        # Determine which user to query
        if target_user_id and current_user.role == "parent":
            # Verify link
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

        # Get completed missions
        missions = (
            db.query(MissionPlan)
            .filter(
                MissionPlan.child_id == query_user_id,
                MissionPlan.status == "completed",
            )
            .order_by(MissionPlan.completed_at.desc())
            .limit(limit)
            .all()
        )

        return {
            "user_id": query_user_id,
            "mission_count": len(missions),
            "missions": [
                {
                    "id": m.id,
                    "title": m.title,
                    "description": m.description,
                    "target_trait": m.target_trait,
                    "difficulty": m.difficulty_level,
                    "points": m.points_reward,
                    "status": m.status,
                    "created_by": m.created_by,
                    "created_at": m.created_at.isoformat(),
                    "completed_at": m.completed_at.isoformat() if m.completed_at else None,
                }
                for m in missions
            ],
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting completed missions: {e}")
        raise HTTPException(status_code=500, detail="Failed to get completed missions")


@router.get("/traits")
async def get_traits_dashboard(
    target_user_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get trait scores and dashboard for a user.
    """
    try:
        # Determine which user to query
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

        # Get trait system
        trait_system = TraitSystem(db)
        dashboard = trait_system.get_all_traits_dashboard(query_user_id)

        return dashboard

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting traits dashboard: {e}")
        raise HTTPException(status_code=500, detail="Failed to get traits")


@router.get("/trait/{trait_name}/progress")
async def get_trait_progress(
    trait_name: str = Path(...),
    days: int = Query(30, ge=7, le=90),
    target_user_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get detailed progress for a specific trait over time.
    """
    try:
        # Determine which user to query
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

        # Get progress
        trait_system = TraitSystem(db)
        progress = trait_system.get_trait_progress(query_user_id, trait_name, days)

        if not progress:
            raise HTTPException(status_code=404, detail="Trait not found")

        return progress

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting trait progress: {e}")
        raise HTTPException(status_code=500, detail="Failed to get progress")


# Helper function
async def _analyze_mission_with_ai(
    client, title: str, description: str, suggested_trait: Optional[str]
) -> dict:
    """Use AI to analyze mission and suggest difficulty/points/trait"""
    try:
        response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": """You are a mission designer for children's development. 
                    Analyze missions and provide structured recommendations.
                    Available traits: Patience, Responsibility, Emotional Control, Social Skills, Confidence""",
                },
                {
                    "role": "user",
                    "content": f"""Analyze this mission:
                    Title: {title}
                    Description: {description}
                    Suggested trait: {suggested_trait or 'auto-detect'}
                    
                    Provide JSON with:
                    - requires_plan: true if multi-step, false if quick task
                    - difficulty: easy/medium/hard
                    - points: 5-20 based on difficulty
                    - suggested_trait: which trait this develops
                    - summary: 1 sentence explaining the mission""",
                },
            ],
            temperature=0.3,
        )

        result = json.loads(response.choices[0].message.content)
        return result

    except Exception as e:
        logger.error(f"Failed to analyze mission with AI: {e}")
        return {
            "requires_plan": False,
            "difficulty": "medium",
            "points": 10,
            "suggested_trait": suggested_trait or "Patience",
        }
