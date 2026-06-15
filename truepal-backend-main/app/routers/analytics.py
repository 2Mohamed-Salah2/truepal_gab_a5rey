"""
AnalyticsRouter: Endpoints for parent analytics and emotion reports

Endpoints:
- GET /analytics/emotions/daily - Get daily emotion summary
- GET /analytics/emotions/patterns - Get emotion patterns over time
- GET /analytics/alerts - Get parent alerts
- GET /analytics/dashboard/daily - Daily dashboard for parent
- GET /analytics/dashboard/weekly - Weekly dashboard for parent
"""

import logging
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from openai import AsyncOpenAI
from ..database import get_db
from ..dependencies import get_current_user, get_openai_client
from ..models.models import User, EmotionLog, Alert, ParentChildLink
from ..utils import verify_parent_child_link
from ..schemas.schemas import (
    DailyEmotionResponse,
    EmotionPatternResponse,
    AlertRead,
)
from ..ai_services.emotion_analyzer import EmotionAnalysisService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/emotions/daily", response_model=DailyEmotionResponse)
async def get_daily_emotion_summary(
    target_user_id: int = Query(..., description="User ID to get emotions for (parent must be linked)"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    openai_client: AsyncOpenAI = Depends(get_openai_client),
):
    """
    Get emotion summary for a specific user (today).
    If current_user is parent, must be linked to target_user.
    If current_user is child, can only query self.
    """
    try:
        # Validate access
        if current_user.id != target_user_id:
            if current_user.role != "parent":
                raise HTTPException(status_code=403, detail="Unauthorized")

            # Check parent-child link
            link = (
                db.query(ParentChildLink)
                .filter(
                    ParentChildLink.parent_id == current_user.id,
                    ParentChildLink.child_id == target_user_id,
                )
                .first()
            )
            if not link:
                raise HTTPException(status_code=403, detail="Not linked to this child")

        # Get emotion summary
        analyzer = EmotionAnalysisService(openai_client, db)

        summary = analyzer.get_daily_emotion_summary(target_user_id)

        return DailyEmotionResponse(
            emotion_count=summary.get("emotion_count", 0),
            dominant_emotion=summary.get("dominant_emotion"),
            average_intensity=summary.get("average_intensity", 0),
            high_risk_count=summary.get("high_risk_count", 0),
            emotions=summary.get("emotions", []),
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting daily emotion summary: {e}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to get emotion summary")


@router.get("/emotions/patterns", response_model=dict[str, EmotionPatternResponse])
async def get_emotion_patterns(
    target_user_id: int = Query(..., description="User ID to get patterns for"),
    days: int = Query(7, ge=1, le=90, description="Number of days to analyze"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    openai_client: AsyncOpenAI = Depends(get_openai_client),
):
    """
    Get emotion patterns over multiple days for analytics/visualizations.
    """
    try:
        # Validate access (same as daily summary)
        if current_user.id != target_user_id:
            if current_user.role != "parent":
                raise HTTPException(status_code=403, detail="Unauthorized")

            link = (
                db.query(ParentChildLink)
                .filter(
                    ParentChildLink.parent_id == current_user.id,
                    ParentChildLink.child_id == target_user_id,
                )
                .first()
            )
            if not link:
                raise HTTPException(status_code=403, detail="Not linked to this child")

        # Get emotion patterns
        analyzer = EmotionAnalysisService(openai_client, db)

        patterns = analyzer.get_emotion_patterns(target_user_id, days)

        # Convert to response format
        result = {}
        for day, data in patterns.items():
            result[day] = EmotionPatternResponse(
                day=day,
                emotions=data.get("emotions", []),
                avg_intensity=data.get("avg_intensity", 0),
                dominant_emotion=data.get("dominant_emotion"),
                high_risk_count=data.get("high_risk_count", 0),
            )

        return result

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting emotion patterns: {e}")
        raise HTTPException(status_code=500, detail="Failed to get emotion patterns")


@router.get("/alerts", response_model=list[AlertRead])
async def get_parent_alerts(
    target_user_id: int = Query(..., description="Child user ID"),
    is_read: bool | None = Query(None, description="Filter by read status"),
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get alerts for a child (parent only).
    """
    try:
        # Verify parent-child relationship
        verify_parent_child_link(db, current_user.id, target_user_id)

        # Query alerts
        query = db.query(Alert).filter(Alert.child_id == target_user_id)

        if is_read is not None:
            query = query.filter(Alert.is_read == is_read)

        alerts = query.order_by(Alert.created_at.desc()).limit(limit).all()

        return [AlertRead.model_validate(alert) for alert in alerts]

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting alerts: {e}")
        raise HTTPException(status_code=500, detail="Failed to get alerts")


@router.post("/alerts/{alert_id}/mark-read")
async def mark_alert_as_read(
    alert_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Mark an alert as read (parent only)"""
    try:
        alert = db.query(Alert).filter(Alert.id == alert_id).first()
        if not alert:
            raise HTTPException(status_code=404, detail="Alert not found")

        # Verify access
        child = db.query(User).filter(User.id == alert.child_id).first()
        link = (
            db.query(ParentChildLink)
            .filter(
                ParentChildLink.parent_id == current_user.id,
                ParentChildLink.child_id == alert.child_id,
            )
            .first()
        )
        if not link and current_user.role != "admin":
            raise HTTPException(status_code=403, detail="Unauthorized")

        alert.is_read = True
        db.commit()

        return {"success": True}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error marking alert as read: {e}")
        raise HTTPException(status_code=500, detail="Failed to mark alert")


@router.get("/dashboard/daily")
async def get_daily_dashboard(
    target_user_id: int = Query(..., description="Child user ID"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    openai_client: AsyncOpenAI = Depends(get_openai_client),
):
    """
    Get daily dashboard for parent showing child's activity summary.
    """
    try:
        # Validate access
        if current_user.role != "parent":
            raise HTTPException(status_code=403, detail="Only parents can view dashboards")

        link = (
            db.query(ParentChildLink)
            .filter(
                ParentChildLink.parent_id == current_user.id,
                ParentChildLink.child_id == target_user_id,
            )
            .first()
        )
        if not link:
            raise HTTPException(status_code=403, detail="Not linked to this child")

        # Get child
        child = db.query(User).filter(User.id == target_user_id).first()
        if not child:
            raise HTTPException(status_code=404, detail="Child not found")

        # Gather dashboard data
        from openai import AsyncOpenAI
        analyzer = EmotionAnalysisService(openai_client, db)

        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0)

        # Count today's message interactions from User model
        user = db.query(User).filter(User.id == target_user_id).first()
        message_count = user.message_count_today if user else 0

        # Get alerts
        today_alerts = (
            db.query(Alert)
            .filter(
                Alert.child_id == target_user_id,
                Alert.created_at >= today_start,
                Alert.is_read == False,
            )
            .count()
        )

        # Get emotion summary
        emotion_summary = analyzer.get_daily_emotion_summary(target_user_id)

        return {
            "child_name": child.name,
            "child_id": child.id,
            "date": datetime.utcnow().date().isoformat(),
            "message_count": message_count,
            "unread_alerts": today_alerts,
            "emotion_summary": emotion_summary,
            "engagement_status": "active" if message_count > 0 else "inactive",
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting daily dashboard: {e}")
        raise HTTPException(status_code=500, detail="Failed to get dashboard")


@router.get("/dashboard/weekly")
async def get_weekly_dashboard(
    target_user_id: int = Query(..., description="Child user ID"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    openai_client: AsyncOpenAI = Depends(get_openai_client),
):
    """
    Get weekly dashboard with trends and patterns.
    """
    try:
        # Validate access
        if current_user.role != "parent":
            raise HTTPException(status_code=403, detail="Only parents can view dashboards")

        link = (
            db.query(ParentChildLink)
            .filter(
                ParentChildLink.parent_id == current_user.id,
                ParentChildLink.child_id == target_user_id,
            )
            .first()
        )
        if not link:
            raise HTTPException(status_code=403, detail="Not linked to this child")

        # Get emotion patterns for 7 days
        analyzer = EmotionAnalysisService(openai_client, db)

        patterns = analyzer.get_emotion_patterns(target_user_id, days=7)

        # Calculate trends
        week_start = datetime.utcnow() - timedelta(days=7)

        high_risk_count = (
            db.query(EmotionLog)
            .filter(
                EmotionLog.user_id == target_user_id,
                EmotionLog.created_at >= week_start,
                EmotionLog.risk_level == "high",
            )
            .count()
        )

        return {
            "week_start": (datetime.utcnow() - timedelta(days=7)).date().isoformat(),
            "week_end": datetime.utcnow().date().isoformat(),
            "emotion_patterns": patterns,
            "high_risk_emotions_count": high_risk_count,
            "analysis": {
                "most_stable_day": max(
                    patterns.items(),
                    key=lambda x: 100 - x[1]["avg_intensity"],
                    default=(None, {}),
                )[0],
                "most_challenging_day": max(
                    patterns.items(),
                    key=lambda x: x[1]["avg_intensity"],
                    default=(None, {}),
                )[0],
            },
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting weekly dashboard: {e}")
        raise HTTPException(status_code=500, detail="Failed to get dashboard")


# ===== PHASE 6: ENHANCED ANALYTICS =====


@router.get("/mood-heatmap")
async def get_mood_heatmap(
    target_user_id: int = Query(..., description="Child user ID"),
    days: int = Query(30, ge=7, le=365, description="Number of days to include"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get mood heatmap showing emotion intensity by day and time.
    Useful for identifying patterns and challenging times.
    """
    try:
        # Validate access
        if current_user.role != "parent":
            raise HTTPException(status_code=403, detail="Only parents can view analytics")

        link = (
            db.query(ParentChildLink)
            .filter(
                ParentChildLink.parent_id == current_user.id,
                ParentChildLink.child_id == target_user_id,
            )
            .first()
        )
        if not link:
            raise HTTPException(status_code=403, detail="Not linked to this child")

        # Get emotions for requested period
        cutoff_date = datetime.utcnow() - timedelta(days=days)

        emotions = (
            db.query(EmotionLog)
            .filter(
                EmotionLog.user_id == target_user_id,
                EmotionLog.created_at >= cutoff_date,
                EmotionLog.is_detected_from_chat == True,
            )
            .order_by(EmotionLog.created_at)
            .all()
        )

        # Build heatmap by day of week and hour
        heatmap = {}
        days_of_week = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

        for emotion in emotions:
            day_of_week = days_of_week[emotion.created_at.weekday()]
            hour = emotion.created_at.hour

            key = f"{day_of_week}_{hour}"
            if key not in heatmap:
                heatmap[key] = {"emotions": [], "intensities": []}

            heatmap[key]["emotions"].append(emotion.emotion_type)
            heatmap[key]["intensities"].append(emotion.intensity or 50)

        # Calculate averages
        heatmap_data = {}
        for key, data in heatmap.items():
            day, hour = key.rsplit("_", 1)
            avg_intensity = sum(data["intensities"]) / len(data["intensities"])
            heatmap_data[key] = {
                "day": day,
                "hour": int(hour),
                "avg_intensity": avg_intensity,
                "emotion_count": len(data["emotions"]),
                "most_common_emotion": max(set(data["emotions"]), key=data["emotions"].count),
            }

        # Identify peak emotion times
        peak_times = sorted(
            heatmap_data.items(),
            key=lambda x: x[1]["avg_intensity"],
            reverse=True
        )[:5]

        return {
            "child_id": target_user_id,
            "period_days": days,
            "total_emotions_logged": len(emotions),
            "heatmap": heatmap_data,
            "peak_emotion_times": [
                {
                    "day": v[1]["day"],
                    "hour": v[1]["hour"],
                    "avg_intensity": v[1]["avg_intensity"],
                    "emotion": v[1]["most_common_emotion"],
                }
                for v in peak_times
            ],
            "insights": {
                "most_challenging_day": max(
                    set(e["day"] for e in [v[1] for v in peak_times]),
                    key=lambda d: sum(v[1]["avg_intensity"] for v in peak_times if v[1]["day"] == d)
                ) if peak_times else None,
                "most_peaceful_hour": min(
                    (v for v in heatmap_data.values()),
                    key=lambda x: x["avg_intensity"],
                    default=None
                )["hour"] if heatmap_data else None,
            },
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting mood heatmap: {e}")
        raise HTTPException(status_code=500, detail="Failed to get mood heatmap")


@router.get("/consistency-streak")
async def get_consistency_streak(
    target_user_id: int = Query(..., description="Child user ID"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get consistency streak metrics for mission completion and emotional check-ins.
    """
    try:
        # Validate access
        if current_user.role != "parent":
            raise HTTPException(status_code=403, detail="Only parents can view analytics")

        link = (
            db.query(ParentChildLink)
            .filter(
                ParentChildLink.parent_id == current_user.id,
                ParentChildLink.child_id == target_user_id,
            )
            .first()
        )
        if not link:
            raise HTTPException(status_code=403, detail="Not linked to this child")

        # Get last 30 days of check-ins
        cutoff_date = datetime.utcnow() - timedelta(days=30)

        check_ins = (
            db.query(EmotionLog)
            .filter(
                EmotionLog.user_id == target_user_id,
                EmotionLog.created_at >= cutoff_date,
            )
            .order_by(EmotionLog.created_at)
            .all()
        )

        # Calculate consecutive days with check-ins
        if not check_ins:
            return {
                "child_id": target_user_id,
                "current_streak_days": 0,
                "best_streak_days": 0,
                "check_in_frequency": 0,
                "consistency_percentage": 0,
                "recommendation": "Encourage daily emotional check-ins",
            }

        check_in_dates = set(e.created_at.date() for e in check_ins)
        today = datetime.utcnow().date()

        # Calculate current streak
        current_streak = 0
        current_date = today
        while current_date in check_in_dates:
            current_streak += 1
            current_date -= timedelta(days=1)

        # Calculate best streak
        sorted_dates = sorted(check_in_dates)
        best_streak = 1
        current_run = 1

        for i in range(1, len(sorted_dates)):
            if (sorted_dates[i] - sorted_dates[i-1]).days == 1:
                current_run += 1
                best_streak = max(best_streak, current_run)
            else:
                current_run = 1

        # Calculate consistency percentage
        days_with_checkin = len(check_in_dates)
        consistency_percentage = (days_with_checkin / 30) * 100

        # Recommendation
        if current_streak >= 7:
            recommendation = f"Excellent! {current_streak} day streak. Keep it up!"
        elif current_streak >= 3:
            recommendation = f"Good progress with {current_streak} day streak. Try to maintain momentum!"
        else:
            recommendation = "Try to establish a daily check-in habit for better emotional support."

        return {
            "child_id": target_user_id,
            "current_streak_days": current_streak,
            "best_streak_days": best_streak,
            "check_in_frequency": len(check_ins) / 30,  # Average per day
            "consistency_percentage": consistency_percentage,
            "total_check_ins_30days": len(check_ins),
            "days_with_check_ins": days_with_checkin,
            "recommendation": recommendation,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting consistency streak: {e}")
        raise HTTPException(status_code=500, detail="Failed to get streak data")


@router.get("/mission-impact")
async def get_mission_trait_impact(
    target_user_id: int = Query(..., description="Child user ID"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Analyze how mission completion correlates with trait development.
    Shows which missions are most effective for improving traits.
    """
    try:
        # Validate access
        if current_user.role != "parent":
            raise HTTPException(status_code=403, detail="Only parents can view analytics")

        link = (
            db.query(ParentChildLink)
            .filter(
                ParentChildLink.parent_id == current_user.id,
                ParentChildLink.child_id == target_user_id,
            )
            .first()
        )
        if not link:
            raise HTTPException(status_code=403, detail="Not linked to this child")

        from app.models.models import MissionPlan, TraitScore

        # Get completed missions from last 30 days
        cutoff_date = datetime.utcnow() - timedelta(days=30)

        completed_missions = (
            db.query(MissionPlan)
            .filter(
                MissionPlan.child_id == target_user_id,
                MissionPlan.status == "completed",
                MissionPlan.created_at >= cutoff_date,
            )
            .all()
        )

        # Get trait scores before and after mission period
        trait_scores = (
            db.query(TraitScore)
            .filter(TraitScore.child_id == target_user_id)
            .all()
        )

        trait_lookup = {ts.trait_name: ts.score for ts in trait_scores}

        # Group missions by target trait
        mission_impact = {}
        for mission in completed_missions:
            trait = mission.target_trait or "General"
            if trait not in mission_impact:
                mission_impact[trait] = {
                    "completed_missions": 0,
                    "missions": [],
                    "current_trait_score": trait_lookup.get(trait, 0),
                }

            mission_impact[trait]["completed_missions"] += 1
            mission_impact[trait]["missions"].append({
                "title": mission.title,
                "completed_at": (mission.completed_at or mission.created_at).isoformat(),
            })

        return {
            "child_id": target_user_id,
            "period_days": 30,
            "total_completed_missions": len(completed_missions),
            "trait_impact": mission_impact,
            "top_performing_trait": max(
                mission_impact.items(),
                key=lambda x: x[1]["completed_missions"],
                default=(None, {})
            )[0],
            "recommendation": "Focus on traits with fewer completed missions for balanced development."
                if mission_impact else "Start creating missions to develop child traits.",
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting mission impact: {e}")
        raise HTTPException(status_code=500, detail="Failed to get mission impact")


@router.get("/comparative-analysis")
async def get_comparative_analysis(
    target_user_id: int = Query(..., description="Child user ID"),
    comparison_weeks: int = Query(4, ge=1, le=12),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Compare child's emotional state across multiple weeks.
    Shows trends, improvements, and areas of concern.
    """
    try:
        # Validate access
        if current_user.role != "parent":
            raise HTTPException(status_code=403, detail="Only parents can view analytics")

        link = (
            db.query(ParentChildLink)
            .filter(
                ParentChildLink.parent_id == current_user.id,
                ParentChildLink.child_id == target_user_id,
            )
            .first()
        )
        if not link:
            raise HTTPException(status_code=403, detail="Not linked to this child")

        # Get emotions for comparison period
        start_date = datetime.utcnow() - timedelta(weeks=comparison_weeks)

        emotions = (
            db.query(EmotionLog)
            .filter(
                EmotionLog.user_id == target_user_id,
                EmotionLog.created_at >= start_date,
            )
            .order_by(EmotionLog.created_at)
            .all()
        )

        # Organize by week
        weekly_data = {}
        for emotion in emotions:
            week_num = (emotion.created_at - start_date).days // 7
            week_key = f"week_{week_num}"

            if week_key not in weekly_data:
                weekly_data[week_key] = {
                    "intensities": [],
                    "emotions": [],
                    "risk_levels": [],
                    "start_date": (start_date + timedelta(weeks=week_num)).date().isoformat(),
                }

            weekly_data[week_key]["intensities"].append(emotion.intensity or 50)
            weekly_data[week_key]["emotions"].append(emotion.emotion_type)
            weekly_data[week_key]["risk_levels"].append(emotion.risk_level or "low")

        # Calculate weekly statistics
        weekly_stats = {}
        for week_key, data in weekly_data.items():
            avg_intensity = sum(data["intensities"]) / len(data["intensities"])
            high_risk_count = sum(1 for r in data["risk_levels"] if r == "high")

            weekly_stats[week_key] = {
                "start_date": data["start_date"],
                "avg_intensity": avg_intensity,
                "emotion_count": len(data["emotions"]),
                "high_risk_count": high_risk_count,
                "dominant_emotion": max(set(data["emotions"]), key=data["emotions"].count) if data["emotions"] else None,
            }

        # Calculate trend
        intensities_by_week = [stats["avg_intensity"] for stats in weekly_stats.values()]
        if len(intensities_by_week) >= 2:
            trend = "improving" if intensities_by_week[-1] < intensities_by_week[0] else "declining"
            trend_percentage = abs(
                ((intensities_by_week[-1] - intensities_by_week[0]) / intensities_by_week[0]) * 100
            )
        else:
            trend = "insufficient_data"
            trend_percentage = 0

        return {
            "child_id": target_user_id,
            "comparison_weeks": comparison_weeks,
            "weekly_stats": weekly_stats,
            "overall_trend": {
                "direction": trend,
                "percentage_change": trend_percentage,
                "interpretation": (
                    "Emotional state is improving. Keep supporting this progress!"
                    if trend == "improving"
                    else "Emotional state shows increased intensity. May need additional support."
                    if trend == "declining"
                    else "Not enough data for trend analysis."
                ),
            },
            "average_weekly_intensity": sum(intensities_by_week) / len(intensities_by_week) if intensities_by_week else 0,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting comparative analysis: {e}")
        raise HTTPException(status_code=500, detail="Failed to get comparative analysis")

