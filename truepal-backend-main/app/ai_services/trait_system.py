"""
TraitSystem: Manages child traits and scoring

Responsibilities:
- Initialize 5 core traits for new children
- Update trait scores based on: mission completion, parent feedback, chat analysis
- Get trait progress and history
- Recommend low-scoring traits for story remediation
"""

import json
import logging
from datetime import datetime, timedelta
from typing import Optional, List, Dict
from sqlalchemy.orm import Session
from sqlalchemy import and_, desc

from ..models.models import TraitScore, User, MissionPlan, EmotionLog
from ..constants import (
    CORE_TRAITS,
    DEFAULT_TRAIT_SCORE,
    MAX_TRAIT_CHANGE_PER_INTERACTION,
    MAX_TRAIT_HISTORY_LENGTH
)

logger = logging.getLogger(__name__)


class TraitSystem:
    """Manages trait scoring and progression"""

    def __init__(self, db: Session):
        self.db = db

    def initialize_child_traits(self, child_id: int) -> List[TraitScore]:
        """
        Initialize the 5 core traits for a new child.
        
        Args:
            child_id: Child user ID
            
        Returns:
            List of TraitScore objects created
        """
        try:
            traits = []
            for trait_name in CORE_TRAITS:
                trait = TraitScore(
                    child_id=child_id,
                    trait_name=trait_name,
                    score=DEFAULT_TRAIT_SCORE,
                    history=json.dumps([DEFAULT_TRAIT_SCORE]),  # Track history
                )
                self.db.add(trait)
                traits.append(trait)

            self.db.commit()
            logger.info(f"Initialized {len(CORE_TRAITS)} traits for child {child_id}")
            return traits

        except Exception as e:
            logger.error(f"Failed to initialize traits for child {child_id}: {e}")
            return []

    def get_or_initialize_traits(self, child_id: int) -> List[TraitScore]:
        """Get child's traits or initialize if not exists"""
        traits = (
            self.db.query(TraitScore)
            .filter(TraitScore.child_id == child_id)
            .all()
        )

        if not traits:
            # Verify the user is actually a child before initializing
            from app.models.models import User
            user = self.db.query(User).filter(User.id == child_id).first()
            if user and user.role == "child":
                traits = self.initialize_child_traits(child_id)
            else:
                logger.warning(f"Attempted to initialize traits for non-child user {child_id}")
                return []

        return traits

    def get_trait_score(self, child_id: int, trait_name: str) -> Optional[int]:
        """Get current score for a specific trait"""
        trait = (
            self.db.query(TraitScore)
            .filter(
                and_(
                    TraitScore.child_id == child_id,
                    TraitScore.trait_name == trait_name,
                )
            )
            .first()
        )
        return trait.score if trait else None

    def update_trait_score(
        self, child_id: int, trait_name: str, delta: int, reason: str = ""
    ) -> Optional[TraitScore]:
        """
        Update trait score by delta amount.
        
        Args:
            child_id: Child user ID
            trait_name: Name of trait
            delta: Score change (can be negative)
            reason: Why score changed (for logging)
            
        Returns:
            Updated TraitScore or None
        """
        try:
            # Verify this is actually a child user
            user = self.db.query(User).filter(User.id == child_id).first()
            if not user:
                logger.error(f"User {child_id} not found")
                return None
            
            if user.role != "child":
                logger.warning(f"Cannot update traits for non-child user {child_id} (role: {user.role})")
                return None
            
            trait = (
                self.db.query(TraitScore)
                .filter(
                    and_(
                        TraitScore.child_id == child_id,
                        TraitScore.trait_name == trait_name,
                    )
                )
                .first()
            )

            if not trait:
                logger.warning(
                    f"Trait {trait_name} not found for child {child_id}, creating it"
                )
                # Create just this one trait instead of initializing all
                trait = TraitScore(
                    child_id=child_id,
                    trait_name=trait_name,
                    score=DEFAULT_TRAIT_SCORE,
                    history=json.dumps([DEFAULT_TRAIT_SCORE]),
                )
                self.db.add(trait)
                self.db.commit()
                self.db.refresh(trait)

            # Update score (clamp between 0-100)
            old_score = trait.score
            trait.score = max(0, min(100, trait.score + delta))

            # Update history
            history = json.loads(trait.history) if trait.history else []
            history.append(trait.score)
            trait.history = json.dumps(history[-MAX_TRAIT_HISTORY_LENGTH:])  # Keep last N scores

            trait.last_updated = datetime.utcnow()
            self.db.commit()

            logger.info(
                f"Updated {trait_name} for child {child_id}: {old_score} -> {trait.score} "
                f"(delta: {delta:+d}) - {reason}"
            )
            return trait

        except Exception as e:
            logger.error(
                f"Failed to update trait {trait_name} for child {child_id}: {e}"
            )
            return None

    def process_mission_completion(
        self, child_id: int, mission: "MissionPlan"
    ) -> List[TraitScore]:
        """
        Update traits when mission is completed.
        
        Args:
            child_id: Child user ID
            mission: Completed MissionPlan
            
        Returns:
            List of updated TraitScore objects
        """
        try:
            if not mission.target_trait:
                logger.warning(f"Mission {mission.id} has no target trait")
                return []

            # Award points to target trait based on difficulty
            point_delta = {
                "easy": 5,
                "medium": 10,
                "hard": 15,
            }.get(mission.difficulty_level, 10)

            updated = []
            trait = self.update_trait_score(
                child_id,
                mission.target_trait,
                point_delta,
                f"Completed mission: {mission.title}",
            )
            if trait:
                updated.append(trait)

            # Bonus points to Responsibility for completing
            resp_trait = self.update_trait_score(
                child_id, "Responsibility", 3, f"Completed mission: {mission.title}"
            )
            if resp_trait:
                updated.append(resp_trait)

            return updated

        except Exception as e:
            logger.error(f"Failed to process mission completion: {e}")
            return []

    def get_lowest_scoring_traits(self, child_id: int, n: int = 2) -> List[TraitScore]:
        """
        Get child's lowest-scoring traits (good for story remediation).
        
        Args:
            child_id: Child user ID
            n: Number of traits to return
            
        Returns:
            List of TraitScore objects, sorted by score (lowest first)
        """
        traits = (
            self.db.query(TraitScore)
            .filter(TraitScore.child_id == child_id)
            .order_by(TraitScore.score)
            .limit(n)
            .all()
        )
        return traits

    def get_trait_progress(
        self, child_id: int, trait_name: str, days: int = 30
    ) -> Dict:
        """
        Get trait progress over time.
        
        Args:
            child_id: Child user ID
            trait_name: Trait to check
            days: How many days to look back
            
        Returns:
            Dict with progress data including trend
        """
        try:
            trait = (
                self.db.query(TraitScore)
                .filter(
                    and_(
                        TraitScore.child_id == child_id,
                        TraitScore.trait_name == trait_name,
                    )
                )
                .first()
            )

            if not trait:
                return {}

            history = json.loads(trait.history) if trait.history else []

            # Calculate trend
            if len(history) >= 2:
                recent = sum(history[-5:]) / min(5, len(history))
                older = sum(history[:-5]) / max(1, len(history) - 5)
                trend = "improving" if recent > older else "declining"
                trend_magnitude = abs(recent - older)
            else:
                trend = "stable"
                trend_magnitude = 0

            return {
                "trait_name": trait_name,
                "current_score": trait.score,
                "history": history[-30:],  # Last 30 scores
                "trend": trend,
                "trend_magnitude": trend_magnitude,
                "last_updated": trait.last_updated.isoformat(),
            }

        except Exception as e:
            logger.error(
                f"Failed to get trait progress for child {child_id}, "
                f"trait {trait_name}: {e}"
            )
            return {}

    def get_all_traits_dashboard(self, child_id: int) -> Dict:
        """
        Get dashboard view of all traits with current scores and trends.
        
        Returns:
            Dict with all trait data formatted for UI
        """
        try:
            traits = self.get_or_initialize_traits(child_id)

            dashboard = {
                "child_id": child_id,
                "traits": [],
                "recommended_story_trait": None,
            }

            for trait in traits:
                history = json.loads(trait.history) if trait.history else []

                # Determine trend
                if len(history) >= 2:
                    recent = sum(history[-5:]) / min(5, len(history))
                    older = sum(history[:-5]) / max(1, len(history) - 5)
                    trend = "improving" if recent > older else "declining"
                else:
                    trend = "stable"

                dashboard["traits"].append({
                    "name": trait.trait_name,
                    "score": trait.score,
                    "trend": trend,
                    "last_updated": trait.last_updated.isoformat(),
                })

            # Find lowest for recommendation
            lowest = min(dashboard["traits"], key=lambda x: x["score"])
            dashboard["recommended_story_trait"] = lowest["name"]

            return dashboard

        except Exception as e:
            logger.error(f"Failed to get traits dashboard for child {child_id}: {e}")
            return {}

    def estimate_trait_impact_from_chat(
        self, child_id: int, days: int = 7
    ) -> Dict[str, int]:
        """
        Estimate trait changes based on chat emotions and content analysis.
        This would be called periodically to give credit for improvements shown through conversation.
        
        Args:
            child_id: Child user ID
            days: How many days to analyze
            
        Returns:
            Dict with trait name -> estimated delta
        """
        try:
            start_date = datetime.utcnow() - timedelta(days=days)

            # Get emotions from this period
            emotions = (
                self.db.query(EmotionLog)
                .filter(
                    and_(
                        EmotionLog.user_id == child_id,
                        EmotionLog.created_at >= start_date,
                    )
                )
                .all()
            )

            if not emotions:
                return {}

            # Map emotions to traits
            emotion_to_trait = {
                "patience": "Patience",
                "calm": "Emotional Control",
                "brave": "Confidence",
                "social": "Social Skills",
                "responsible": "Responsibility",
                "controlled": "Emotional Control",
                "confident": "Confidence",
            }

            trait_impacts = {}
            for emotion in emotions:
                emotion_type = emotion.emotion_type.lower()

                # Find matching trait
                for emotion_word, trait_name in emotion_to_trait.items():
                    if emotion_word in emotion_type:
                        if trait_name not in trait_impacts:
                            trait_impacts[trait_name] = 0

                        # Positive impact if emotion intensity is high and risk low
                        if emotion.risk_level == "low" and emotion.intensity > 60:
                            trait_impacts[trait_name] += 2
                        elif emotion.risk_level == "high" and emotion.intensity < 40:
                            trait_impacts[trait_name] -= 3

            return trait_impacts

        except Exception as e:
            logger.error(
                f"Failed to estimate trait impact from chat for child {child_id}: {e}"
            )
            return {}
