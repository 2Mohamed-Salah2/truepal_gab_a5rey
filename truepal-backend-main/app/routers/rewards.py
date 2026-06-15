"""
RewardRouter: Endpoints for reward management and redemption workflow

Endpoints:
- POST /rewards/create - Parent creates reward
- GET /rewards - List available rewards for child
- PUT /rewards/{id} - Update reward
- DELETE /rewards/{id} - Delete reward
- POST /rewards/{id}/redeem - Child requests redemption
- GET /redemptions/pending - Parent views pending redemptions
- POST /redemptions/{id}/approve - Parent approves redemption
- POST /redemptions/{id}/reject - Parent rejects redemption
- GET /redemptions/history - View redemption history
"""

import logging
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from ..database import get_db
from ..dependencies import get_current_user
from ..models.models import (
    User,
    Reward,
    RedemptionRequest,
    ParentChildLink,
    Wallet,
    Alert,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/rewards", tags=["Rewards & Redemptions"])


@router.post("/create")
async def create_reward(
    name: str = Query(..., description="Reward name"),
    description: Optional[str] = Query(None),
    points_cost: int = Query(..., ge=1, description="Points required to redeem"),
    child_id: int = Query(..., description="Child this reward is for"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Parent creates a reward for their child.
    """
    try:
        # Verify parent role
        if current_user.role != "parent":
            raise HTTPException(status_code=403, detail="Only parents can create rewards")

        # Verify parent-child link
        link = (
            db.query(ParentChildLink)
            .filter(
                ParentChildLink.parent_id == current_user.id,
                ParentChildLink.child_id == child_id,
            )
            .first()
        )
        if not link:
            raise HTTPException(status_code=403, detail="Not linked to this child")

        # Create reward
        reward = Reward(
            parent_id=current_user.id,
            child_id=child_id,
            name=name,
            description=description,
            points_cost=points_cost,
            is_active=True,
        )

        db.add(reward)
        db.commit()

        logger.info(
            f"Parent {current_user.id} created reward '{name}' "
            f"for child {child_id} costing {points_cost} points"
        )

        return {
            "reward_id": reward.id,
            "name": reward.name,
            "description": reward.description,
            "points_cost": reward.points_cost,
            "is_active": reward.is_active,
            "created_at": reward.created_at.isoformat(),
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating reward: {e}")
        raise HTTPException(status_code=500, detail="Failed to create reward")


@router.get("")
async def list_available_rewards(
    target_child_id: Optional[int] = Query(None, description="For parents: which child's rewards to view"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    List rewards.
    - Child: views their own rewards available to redeem
    - Parent: views rewards they created for a specific child
    """
    try:
        if current_user.role == "parent":
            # Parent viewing rewards for a child
            if not target_child_id:
                raise HTTPException(
                    status_code=400,
                    detail="Parent must specify target_child_id query parameter"
                )

            # Verify parent-child link
            link = (
                db.query(ParentChildLink)
                .filter(
                    ParentChildLink.parent_id == current_user.id,
                    ParentChildLink.child_id == target_child_id,
                )
                .first()
            )
            if not link:
                raise HTTPException(status_code=403, detail="Not linked to this child")

            # Get rewards created by this parent for this child
            rewards = (
                db.query(Reward)
                .filter(
                    Reward.parent_id == current_user.id,
                    Reward.child_id == target_child_id,
                )
                .all()
            )

            # Get child's wallet for reference
            wallet = db.query(Wallet).filter(Wallet.child_id == target_child_id).first()
            child_points = wallet.total_points if wallet else 0
            child_level = wallet.level if wallet else 1

            return {
                "parent_id": current_user.id,
                "child_id": target_child_id,
                "child_available_points": child_points,
                "child_level": child_level,
                "reward_count": len(rewards),
                "rewards": [
                    {
                        "id": r.id,
                        "name": r.name,
                        "description": r.description,
                        "points_cost": r.points_cost,
                        "is_active": r.is_active,
                        "created_at": r.created_at.isoformat(),
                        "updated_at": r.updated_at.isoformat(),
                    }
                    for r in rewards
                ],
            }
        else:
            # Child viewing their own rewards
            rewards = (
                db.query(Reward)
                .filter(
                    Reward.child_id == current_user.id,
                    Reward.is_active == True,
                )
                .all()
            )

            # Get child's wallet for points comparison
            wallet = db.query(Wallet).filter(Wallet.child_id == current_user.id).first()
            available_points = wallet.total_points if wallet else 0
            level = wallet.level if wallet else 1

            return {
                "user_id": current_user.id,
                "available_points": available_points,
                "level": level,
                "reward_count": len(rewards),
                "rewards": [
                    {
                        "id": r.id,
                        "name": r.name,
                        "description": r.description,
                        "points_cost": r.points_cost,
                        "can_afford": available_points >= r.points_cost,
                        "created_at": r.created_at.isoformat(),
                    }
                    for r in rewards
                ],
            }

    except Exception as e:
        logger.error(f"Error listing rewards for user {current_user.id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to list rewards")


@router.get("/wallet")
async def get_wallet_info(
    target_child_id: Optional[int] = Query(None, description="Child ID (parent-only)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get wallet info (level, total_points, streak) for a child.
    - Parent: must provide target_child_id and be linked to the child
    - Child: returns own wallet
    """
    try:
        # Determine target user and verify link if parent
        if current_user.role == "parent":
            if not target_child_id:
                raise HTTPException(status_code=400, detail="Parent must specify target_child_id")

            link = (
                db.query(ParentChildLink)
                .filter(
                    ParentChildLink.parent_id == current_user.id,
                    ParentChildLink.child_id == target_child_id,
                )
                .first()
            )
            if not link:
                raise HTTPException(status_code=403, detail="Not linked to this child")

            query_user_id = target_child_id
        else:
            query_user_id = current_user.id

        wallet = db.query(Wallet).filter(Wallet.child_id == query_user_id).first()

        return {
            "child_id": query_user_id,
            "level": wallet.level if wallet else 1,
            "total_points": wallet.total_points if wallet else 0,
            "streak_days": wallet.streak_days if wallet else 0,
            "last_activity_date": wallet.last_activity_date.isoformat() if wallet and wallet.last_activity_date else None,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting wallet info: {e}")
        raise HTTPException(status_code=500, detail="Failed to get wallet info")


@router.get("/by-id/{reward_id}")
async def get_reward_details(
    reward_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get details of a specific reward"""
    try:
        reward = db.query(Reward).filter(Reward.id == reward_id).first()

        if not reward:
            raise HTTPException(status_code=404, detail="Reward not found")

        # Verify access: child who can redeem it OR parent who created it
        is_child_access = reward.child_id == current_user.id and current_user.role == "child"
        is_parent_access = reward.parent_id == current_user.id and current_user.role == "parent"

        if not (is_child_access or is_parent_access):
            raise HTTPException(status_code=403, detail="Unauthorized")

        return {
            "id": reward.id,
            "name": reward.name,
            "description": reward.description,
            "points_cost": reward.points_cost,
            "is_active": reward.is_active,
            "created_at": reward.created_at.isoformat(),
            "updated_at": reward.updated_at.isoformat(),
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting reward {reward_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to get reward")


@router.put("/by-id/{reward_id}")
async def update_reward(
    reward_id: int,
    name: Optional[str] = None,
    description: Optional[str] = None,
    points_cost: Optional[int] = None,
    is_active: Optional[bool] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Parent updates a reward"""
    try:
        reward = db.query(Reward).filter(Reward.id == reward_id).first()

        if not reward:
            raise HTTPException(status_code=404, detail="Reward not found")

        # Verify parent ownership
        if reward.parent_id != current_user.id or current_user.role != "parent":
            raise HTTPException(status_code=403, detail="Unauthorized")

        # Update fields
        if name:
            reward.name = name
        if description is not None:
            reward.description = description
        if points_cost:
            reward.points_cost = points_cost
        if is_active is not None:
            reward.is_active = is_active

        reward.updated_at = datetime.utcnow()
        db.commit()

        logger.info(f"Parent {current_user.id} updated reward {reward_id}")

        return {
            "success": True,
            "reward_id": reward.id,
            "name": reward.name,
            "points_cost": reward.points_cost,
            "is_active": reward.is_active,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating reward {reward_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to update reward")


@router.delete("/by-id/{reward_id}")
async def delete_reward(
    reward_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Parent deletes a reward"""
    try:
        reward = db.query(Reward).filter(Reward.id == reward_id).first()

        if not reward:
            raise HTTPException(status_code=404, detail="Reward not found")

        # Verify parent ownership
        if reward.parent_id != current_user.id or current_user.role != "parent":
            raise HTTPException(status_code=403, detail="Unauthorized")

        # Actually delete the reward from database
        db.delete(reward)
        db.commit()

        logger.info(f"Parent {current_user.id} deleted reward {reward_id}")

        return {"success": True, "reward_id": reward_id, "message": "Reward permanently deleted"}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting reward {reward_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete reward")


@router.post("/{reward_id}/redeem")
async def request_redemption(
    reward_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Child requests to redeem a reward.
    Points are frozen until parent approval.
    """
    try:
        # Verify child role
        if current_user.role != "child":
            raise HTTPException(status_code=403, detail="Only children can request redemptions")

        # Get reward
        reward = db.query(Reward).filter(Reward.id == reward_id).first()

        if not reward:
            raise HTTPException(status_code=404, detail="Reward not found")

        if not reward.is_active:
            raise HTTPException(status_code=400, detail="Reward is not available")

        # Verify reward is for this child
        if reward.child_id != current_user.id:
            raise HTTPException(status_code=403, detail="This reward is not for you")

        # Check wallet
        wallet = db.query(Wallet).filter(Wallet.child_id == current_user.id).first()

        if not wallet or wallet.total_points < reward.points_cost:
            raise HTTPException(
                status_code=400,
                detail=f"Not enough points. You have {wallet.total_points if wallet else 0}, "
                f"but this reward costs {reward.points_cost}",
            )

        # Create redemption request
        request = RedemptionRequest(
            child_id=current_user.id,
            reward_id=reward_id,
            reward_name=reward.name,
            points_cost=reward.points_cost,
            points_frozen=reward.points_cost,
            status="pending",
        )

        db.add(request)
        db.commit()

        # Create alert for parent
        alert = Alert(
            child_id=current_user.id,
            type="redemption_request",
            severity="medium",
            message=f"{current_user.name} requested to redeem '{reward.name}' ({reward.points_cost} points)",
            is_read=False,
        )
        db.add(alert)
        db.commit()

        logger.info(
            f"Child {current_user.id} requested to redeem reward {reward_id} "
            f"({reward.points_cost} points)"
        )

        return {
            "request_id": request.id,
            "status": "pending",
            "reward_name": reward.name,
            "points_cost": reward.points_cost,
            "message": "Your redemption request has been sent to your parent.",
            "requested_at": request.requested_at.isoformat(),
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(
            f"Error requesting redemption for reward {reward_id} by user {current_user.id}: {e}"
        )
        raise HTTPException(status_code=500, detail="Failed to request redemption")


@router.get("/pending")
async def get_pending_redemptions(
    target_child_id: Optional[int] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Parent views pending redemption requests for their child.
    """
    try:
        # Verify parent role
        if current_user.role != "parent":
            raise HTTPException(status_code=403, detail="Only parents can view redemptions")

        # Determine which child to view
        if target_child_id:
            link = (
                db.query(ParentChildLink)
                .filter(
                    ParentChildLink.parent_id == current_user.id,
                    ParentChildLink.child_id == target_child_id,
                )
                .first()
            )
            if not link:
                raise HTTPException(status_code=403, detail="Not linked to this child")
            child_id = target_child_id
        else:
            # Show all pending for all linked children
            requests = (
                db.query(RedemptionRequest)
                .filter(RedemptionRequest.status == "pending")
                .join(
                    ParentChildLink,
                    RedemptionRequest.child_id == ParentChildLink.child_id,
                )
                .filter(ParentChildLink.parent_id == current_user.id)
                .order_by(RedemptionRequest.requested_at.desc())
                .all()
            )

            return {
                "parent_id": current_user.id,
                "pending_count": len(requests),
                "requests": [
                    {
                        "id": r.id,
                        "child_id": r.child_id,
                        "reward_name": r.reward_name,
                        "points_cost": r.points_cost,
                        "status": r.status,
                        "requested_at": r.requested_at.isoformat(),
                    }
                    for r in requests
                ],
            }

        # Get pending for specific child
        requests = (
            db.query(RedemptionRequest)
            .filter(
                RedemptionRequest.child_id == child_id,
                RedemptionRequest.status == "pending",
            )
            .order_by(RedemptionRequest.requested_at.desc())
            .all()
        )

        return {
            "child_id": child_id,
            "pending_count": len(requests),
            "requests": [
                {
                    "id": r.id,
                    "reward_name": r.reward_name,
                    "points_cost": r.points_cost,
                    "status": r.status,
                    "requested_at": r.requested_at.isoformat(),
                }
                for r in requests
            ],
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting pending redemptions: {e}")
        raise HTTPException(status_code=500, detail="Failed to get redemptions")


@router.post("/{request_id}/approve")
async def approve_redemption(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Parent approves a redemption request.
    Points are deducted from child's wallet.
    """
    try:
        # Verify parent role
        if current_user.role != "parent":
            raise HTTPException(status_code=403, detail="Only parents can approve redemptions")

        # Get request
        request = (
            db.query(RedemptionRequest)
            .filter(RedemptionRequest.id == request_id)
            .first()
        )

        if not request:
            raise HTTPException(status_code=404, detail="Redemption request not found")

        if request.status != "pending":
            raise HTTPException(
                status_code=400,
                detail=f"Request is already {request.status}"
            )

        # Verify parent-child link
        link = (
            db.query(ParentChildLink)
            .filter(
                ParentChildLink.parent_id == current_user.id,
                ParentChildLink.child_id == request.child_id,
            )
            .first()
        )
        if not link:
            raise HTTPException(status_code=403, detail="Not linked to this child")

        # Deduct points from wallet
        wallet = db.query(Wallet).filter(Wallet.child_id == request.child_id).first()

        if not wallet or wallet.total_points < request.points_frozen:
            raise HTTPException(
                status_code=400,
                detail="Child no longer has enough points"
            )

        wallet.total_points -= request.points_frozen
        db.commit()

        # Update redemption request
        request.status = "approved"
        request.responded_at = datetime.utcnow()
        request.parent_response_note = "Approved by parent"
        db.commit()

        logger.info(
            f"Parent {current_user.id} approved redemption {request_id} "
            f"({request.points_frozen} points deducted)"
        )

        return {
            "success": True,
            "request_id": request_id,
            "status": "approved",
            "reward_name": request.reward_name,
            "points_deducted": request.points_frozen,
            "message": f"Redemption approved! {request.points_frozen} points have been deducted.",
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error approving redemption {request_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to approve redemption")


@router.post("/{request_id}/reject")
async def reject_redemption(
    request_id: int,
    reason: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Parent rejects a redemption request.
    Points are unfrozen and returned to child.
    """
    try:
        # Verify parent role
        if current_user.role != "parent":
            raise HTTPException(status_code=403, detail="Only parents can reject redemptions")

        # Get request
        request = (
            db.query(RedemptionRequest)
            .filter(RedemptionRequest.id == request_id)
            .first()
        )

        if not request:
            raise HTTPException(status_code=404, detail="Redemption request not found")

        if request.status != "pending":
            raise HTTPException(
                status_code=400,
                detail=f"Request is already {request.status}"
            )

        # Verify parent-child link
        link = (
            db.query(ParentChildLink)
            .filter(
                ParentChildLink.parent_id == current_user.id,
                ParentChildLink.child_id == request.child_id,
            )
            .first()
        )
        if not link:
            raise HTTPException(status_code=403, detail="Not linked to this child")

        # Update redemption request (points were never actually deducted, just frozen)
        request.status = "rejected"
        request.responded_at = datetime.utcnow()
        request.parent_response_note = reason or "Rejected by parent"
        request.points_frozen = 0  # Unfreeze points
        db.commit()

        logger.info(
            f"Parent {current_user.id} rejected redemption {request_id}"
        )

        return {
            "success": True,
            "request_id": request_id,
            "status": "rejected",
            "reward_name": request.reward_name,
            "reason": reason,
            "message": f"Redemption rejected. {request.points_cost} points remain available.",
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error rejecting redemption {request_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to reject redemption")


@router.get("/history")
async def get_redemption_history(
    target_child_id: Optional[int] = Query(None),
    status_filter: Optional[str] = Query(None, description="Filter by status: approved, rejected, pending"),
    days: int = Query(30, ge=1, le=365),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get redemption history.
    Parent can view for linked children, child views own history.
    """
    try:
        # Determine which user to query
        if target_child_id and current_user.role == "parent":
            link = (
                db.query(ParentChildLink)
                .filter(
                    ParentChildLink.parent_id == current_user.id,
                    ParentChildLink.child_id == target_child_id,
                )
                .first()
            )
            if not link:
                raise HTTPException(status_code=403, detail="Not linked to this child")
            query_user_id = target_child_id
        else:
            query_user_id = current_user.id

        # Build query
        cutoff_date = datetime.utcnow() - timedelta(days=days)

        query = db.query(RedemptionRequest).filter(
            RedemptionRequest.child_id == query_user_id,
            RedemptionRequest.requested_at >= cutoff_date,
        )

        if status_filter:
            query = query.filter(RedemptionRequest.status == status_filter)

        requests = query.order_by(RedemptionRequest.requested_at.desc()).all()

        return {
            "user_id": query_user_id,
            "total_count": len(requests),
            "requests": [
                {
                    "id": r.id,
                    "reward_name": r.reward_name,
                    "points_cost": r.points_cost,
                    "status": r.status,
                    "requested_at": r.requested_at.isoformat(),
                    "responded_at": r.responded_at.isoformat() if r.responded_at else None,
                    "parent_note": r.parent_response_note,
                }
                for r in requests
            ],
            "summary": {
                "approved_count": len([r for r in requests if r.status == "approved"]),
                "rejected_count": len([r for r in requests if r.status == "rejected"]),
                "pending_count": len([r for r in requests if r.status == "pending"]),
                "total_points_redeemed": sum(
                    r.points_cost for r in requests if r.status == "approved"
                ),
            },
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting redemption history: {e}")
        raise HTTPException(status_code=500, detail="Failed to get history")
