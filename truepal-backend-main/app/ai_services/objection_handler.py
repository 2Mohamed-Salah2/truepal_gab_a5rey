"""
ObjectionHandlingService: Handles child objections to proposed missions/plans

Responsibilities:
- Generate easier alternative versions of missions
- Suggest different motivation strategies
- Negotiate and modify missions to increase acceptance
- Track objection patterns
"""

import json
import logging
from typing import List, Optional
from sqlalchemy.orm import Session
from openai import AsyncOpenAI

from ..models.models import MissionPlan

logger = logging.getLogger(__name__)


class ObjectionHandlingService:
    """Handles negotiation when children object to missions"""

    def __init__(self, client: AsyncOpenAI, db: Session):
        self.client = client
        self.db = db

    async def handle_objection(
        self,
        mission: MissionPlan,
        objection_reason: str,
        child_context: str = "",
    ) -> dict:
        """
        Generate alternative mission proposals when child objects.
        
        Args:
            mission: The MissionPlan being objected to
            objection_reason: Why child is refusing
            child_context: Additional context about child's situation
            
        Returns:
            Dict with alternative proposals and strategies
        """
        try:
            mission.objection_count += 1

            # Generate alternatives using OpenAI
            alternatives = await self._generate_alternatives(
                mission, objection_reason, child_context
            )

            # Store alternatives for later reference
            mission.proposed_modifications = json.dumps(alternatives)
            mission.negotiation_status = "objecting"
            self.db.commit()

            logger.info(
                f"Generated {len(alternatives)} alternatives for mission {mission.id} "
                f"(objection count: {mission.objection_count})"
            )

            return {
                "mission_id": mission.id,
                "original_mission": mission.title,
                "objection_reason": objection_reason,
                "objection_count": mission.objection_count,
                "alternatives": alternatives,
                "strategy": self._select_strategy(mission.objection_count),
            }

        except Exception as e:
            logger.error(f"Failed to handle objection for mission {mission.id}: {e}")
            return {}

    async def _generate_alternatives(
        self,
        mission: MissionPlan,
        objection_reason: str,
        child_context: str,
    ) -> List[dict]:
        """
        Use OpenAI to generate easier/modified versions of the mission.
        
        Returns:
            List of alternative mission proposals
        """
        try:
            prompt = f"""The child has objected to this mission: "{mission.title}"
            
            Original Description: {mission.description}
            Difficulty: {mission.difficulty_level}
            Target Trait: {mission.target_trait}
            
            Child's objection reason: {objection_reason}
            Child context: {child_context}
            Objection count: {mission.objection_count}
            
            Generate 3 alternative approaches to achieve the same goal:
            1. An easier/simpler version of the mission
            2. A version that breaks it into smaller daily steps
            3. A gamified/fun version with different motivation
            
            For each, provide:
            - title: Catchy name
            - description: Brief description
            - difficulty: easy/medium/hard (should be lower than original)
            - estimated_points: Points for this version
            - why_it_might_work: Why child might accept this
            
            Return as JSON array of 3 objects."""

            response = await self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {
                        "role": "system",
                        "content": """You are an expert at child psychology and motivation. 
                        Generate creative alternatives that maintain the learning goal while 
                        reducing resistance. Be empathetic to the child's concerns.""",
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=0.7,
            )

            alternatives_text = response.choices[0].message.content
            alternatives = json.loads(alternatives_text)

            return alternatives

        except Exception as e:
            logger.error(f"Failed to generate alternatives: {e}")
            return []

    def _select_strategy(self, objection_count: int) -> str:
        """
        Select negotiation strategy based on number of objections.
        
        Args:
            objection_count: How many times child has objected
            
        Returns:
            String describing strategy to present to AI
        """
        if objection_count <= 1:
            return "Present easier alternative with encouragement"
        elif objection_count == 2:
            return "Offer choice between alternatives, acknowledge concerns"
        elif objection_count == 3:
            return "Try gamification angle, suggest very small first step"
        else:
            return "Consider if goal is right, or if child needs break"

    async def generate_motivation_angle(
        self,
        mission: MissionPlan,
        child_traits: dict,
        child_goals: List[str],
    ) -> str:
        """
        Generate a personalized motivational pitch for a specific child.
        
        Args:
            mission: The mission to motivate for
            child_traits: Dict of child's trait scores
            child_goals: List of goals child has mentioned wanting
            
        Returns:
            Personalized motivation text for AI to use
        """
        try:
            prompt = f"""Generate a personalized, motivational pitch for this child:
            
            Mission: {mission.title}
            Description: {mission.description}
            Target Trait: {mission.target_trait}
            
            Child's strengths (traits):
            {json.dumps(child_traits, indent=2)}
            
            Child's stated goals:
            {json.dumps(child_goals)}
            
            Create a 1-2 sentence motivational pitch that:
            1. Connects the mission to child's goals
            2. Emphasizes how it develops their strengths
            3. Uses positive, encouraging language
            4. Avoids pressure or negativity"""

            response = await self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {
                        "role": "system",
                        "content": """You are an expert motivational coach for children. 
                        Your pitches are personalized, genuine, and inspiring without being manipulative.""",
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=0.7,
            )

            motivation = response.choices[0].message.content

            logger.info(
                f"Generated motivation pitch for mission {mission.id}"
            )
            return motivation

        except Exception as e:
            logger.error(f"Failed to generate motivation angle: {e}")
            return ""

    def should_escalate_to_parent(self, mission: MissionPlan) -> bool:
        """
        Determine if repeated objections should be escalated to parent.
        
        Args:
            mission: Mission with objections
            
        Returns:
            True if objections are excessive and parent should be notified
        """
        # Escalate after 4 objections
        if mission.objection_count >= 4:
            logger.warning(
                f"Mission {mission.id} has {mission.objection_count} objections - "
                f"escalating to parent"
            )
            return True

        return False

    def get_objection_patterns(
        self, child_id: int
    ) -> dict:
        """
        Analyze child's objection patterns to understand resistance reasons.
        
        Args:
            child_id: Child user ID
            
        Returns:
            Dict with objection patterns and insights
        """
        try:
            missions_with_objections = (
                self.db.query(MissionPlan)
                .filter(
                    MissionPlan.child_id == child_id,
                    MissionPlan.objection_count > 0,
                )
                .all()
            )

            if not missions_with_objections:
                return {
                    "total_objections": 0,
                    "patterns": [],
                    "average_objections_per_mission": 0,
                }

            total_objections = sum(m.objection_count for m in missions_with_objections)
            avg_per_mission = total_objections / len(missions_with_objections)

            # Group by difficulty
            by_difficulty = {}
            for mission in missions_with_objections:
                diff = mission.difficulty_level
                if diff not in by_difficulty:
                    by_difficulty[diff] = {"count": 0, "total_objections": 0}
                by_difficulty[diff]["count"] += 1
                by_difficulty[diff]["total_objections"] += mission.objection_count

            # Group by trait
            by_trait = {}
            for mission in missions_with_objections:
                trait = mission.target_trait
                if trait not in by_trait:
                    by_trait[trait] = {"count": 0, "total_objections": 0}
                by_trait[trait]["count"] += 1
                by_trait[trait]["total_objections"] += mission.objection_count

            return {
                "total_objections": total_objections,
                "missions_with_objections": len(missions_with_objections),
                "average_objections_per_mission": avg_per_mission,
                "by_difficulty": by_difficulty,
                "by_trait": by_trait,
                "insight": self._generate_insight(by_difficulty, by_trait),
            }

        except Exception as e:
            logger.error(f"Failed to get objection patterns for child {child_id}: {e}")
            return {}

    def _generate_insight(self, by_difficulty: dict, by_trait: dict) -> str:
        """Generate insight from objection patterns"""
        insights = []

        # Check if child avoids hard missions
        if by_difficulty.get("hard", {}).get("total_objections", 0) > 5:
            insights.append("Child shows resistance to harder challenges")

        # Check if specific traits cause objections
        for trait, data in by_trait.items():
            if data["total_objections"] / max(1, data["count"]) > 1.5:
                insights.append(
                    f"Missions targeting {trait} face more resistance"
                )

        return " | ".join(insights) if insights else "No significant patterns"
