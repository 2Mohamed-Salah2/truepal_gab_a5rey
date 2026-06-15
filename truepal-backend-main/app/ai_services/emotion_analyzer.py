"""
EmotionAnalysisService: Analyzes conversation messages to detect emotions

Responsibilities:
- Extract emotions from message batches (every 5 messages)
- Generate structured emotion data (type, confidence, intensity, risk_level)
- Detect high-risk emotions and trigger alerts
- Log emotions to SQLite database
"""

import json
import logging
from typing import Optional, List
from datetime import datetime
from sqlalchemy.orm import Session
from openai import AsyncOpenAI

from ..models.models import EmotionLog, Alert

logger = logging.getLogger(__name__)


class EmotionAnalysisService:
    """Analyzes emotions from conversation messages"""

    def __init__(self, client: AsyncOpenAI, db: Session):
        self.client = client
        self.db = db
        
        # Define high-risk emotions that should trigger alerts
        self.high_risk_emotions = {
            "anxiety": "high",
            "depression": "high",
            "despair": "high",
            "hopelessness": "high",
            "self-harm": "high",
            "fear": "medium",
            "anger": "medium",
            "frustration": "medium",
            "sadness": "medium",
        }

    async def analyze_message_batch(
        self,
        user_id: int,
        messages: List[dict],
    ) -> List[EmotionLog]:
        """
        Analyze a batch of messages and extract emotions.
        Typically called every 5 messages.
        
        Args:
            user_id: User ID
            messages: List of messages with {sender, content}
            
        Returns:
            List of EmotionLog records created
        """
        try:
            logger.info(f"📊 Starting emotion analysis for user {user_id} with {len(messages)} messages")
            
            if not messages:
                logger.warning(f"No messages provided for emotion analysis")
                return []

            # Build conversation text from batch
            conversation_text = self._build_message_text(messages)
            logger.debug(f"Conversation text length: {len(conversation_text)} chars")

            # Use OpenAI to extract emotions
            logger.info(f"Calling OpenAI to extract emotions...")
            emotions = await self._extract_emotions(conversation_text)
            logger.info(f"OpenAI returned {len(emotions)} emotions: {[e.get('type') for e in emotions]}")

            emotion_logs = []
            for emotion in emotions:
                logger.info(f"Creating log for emotion: {emotion}")
                # Create emotion log
                log = EmotionLog(
                    user_id=user_id,
                    emotion_type=emotion["type"],
                    confidence=emotion["confidence"],
                    intensity=emotion["intensity"],
                    risk_level=emotion["risk_level"],
                    is_detected_from_chat=True,
                )
                self.db.add(log)
                emotion_logs.append(log)

                # Check for high-risk emotions and create alerts
                if emotion["risk_level"] == "high":
                    logger.warning(f"High-risk emotion detected: {emotion['type']}")
                    await self._create_alert(user_id, emotion)

            self.db.commit()
            logger.info(
                f"✅ Successfully analyzed {len(messages)} messages for user {user_id}, "
                f"detected and logged {len(emotions)} emotions"
            )
            return emotion_logs

        except Exception as e:
            logger.error(f"❌ Failed to analyze message batch for user {user_id}: {e}", exc_info=True)
            return []

    def _build_message_text(self, messages: List[dict]) -> str:
        """Build conversation text from message batch"""
        parts = []
        for msg in messages:
            sender = "Child" if msg.get("sender") == "user" else "AI"
            content = msg.get("content", "")
            parts.append(f"{sender}: {content}")
        return "\n".join(parts)

    async def _extract_emotions(self, conversation_text: str) -> List[dict]:
        """
        Use OpenAI to extract structured emotions from conversation.
        
        Returns:
            List of emotion dicts with {type, confidence, intensity, risk_level}
        """
        try:
            logger.debug(f"Sending conversation to OpenAI (length: {len(conversation_text)} chars)")
            
            response = await self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {
                        "role": "system",
                        "content": """You are an emotion detection expert. Analyze the conversation and extract 
                        the emotions the child is feeling. For each emotion, provide:
                        - type: emotion name (e.g., joy, sadness, anxiety)
                        - confidence: 0-100 how confident you are
                        - intensity: 0-100 strength of the emotion
                        - risk_level: "low", "medium", or "high"
                        
                        Return as JSON array: [{"type": "...", "confidence": ..., "intensity": ..., "risk_level": "..."}]
                        If no significant emotions detected, return empty array: []
                        """,
                    },
                    {
                        "role": "user",
                        "content": f"Extract emotions from this conversation:\n\n{conversation_text}",
                    },
                ],
                temperature=0.3,
            )

            result_text = response.choices[0].message.content
            logger.info(f"OpenAI emotion response: {result_text}")
            
            # Strip markdown code blocks if present
            result_text = result_text.strip()
            if result_text.startswith("```"):
                # Remove code block markers
                lines = result_text.split('\n')
                # Remove first line (```json or ```)
                lines = lines[1:]
                # Remove last line (```)
                if lines and lines[-1].strip() == "```":
                    lines = lines[:-1]
                result_text = '\n'.join(lines).strip()
            
            emotions = json.loads(result_text)
            
            if not isinstance(emotions, list):
                logger.error(f"Expected list from OpenAI, got: {type(emotions)}")
                return []

            # Validate and normalize
            for emotion in emotions:
                if emotion["type"].lower() in self.high_risk_emotions:
                    emotion["risk_level"] = self.high_risk_emotions[
                        emotion["type"].lower()
                    ]

            logger.info(f"Parsed {len(emotions)} emotions successfully")
            return emotions

        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse OpenAI emotion response as JSON: {e}")
            logger.error(f"Response was: {result_text if 'result_text' in locals() else 'N/A'}")
            return []
        except Exception as e:
            logger.error(f"Failed to extract emotions from conversation: {e}")
            return []

    async def _create_alert(self, user_id: int, emotion: dict) -> None:
        """Create an alert for high-risk emotions"""
        try:
            alert_message = (
                f"High-risk emotion detected: {emotion['type'].capitalize()} "
                f"(intensity: {emotion['intensity']}/100)"
            )

            alert = Alert(
                child_id=user_id,  # Keep backward compatibility
                type=emotion["type"],
                severity=emotion["risk_level"],
                message=alert_message,
                is_read=False,
            )
            self.db.add(alert)
            self.db.commit()

            logger.warning(
                f"Alert created for user {user_id}: {emotion['type']} "
                f"(intensity: {emotion['intensity']})"
            )

        except Exception as e:
            logger.error(f"Failed to create alert for user {user_id}: {e}")

    def get_daily_emotion_summary(
        self, user_id: int
    ) -> dict:
        """
        Get summary of emotions for a user today.
        
        Returns:
            Dict with emotion statistics
        """
        try:
            from datetime import datetime, timedelta
            
            today_start = datetime.utcnow().replace(hour=0, minute=0, second=0)
            
            logs = (
                self.db.query(EmotionLog)
                .filter(
                    EmotionLog.user_id == user_id,
                    EmotionLog.created_at >= today_start,
                )
                .all()
            )

            if not logs:
                return {
                    "emotion_count": 0,
                    "dominant_emotion": None,
                    "average_intensity": 0,
                    "high_risk_count": 0,
                    "emotions": [],
                }

            # Calculate statistics
            emotion_types = {}
            total_intensity = 0
            high_risk_count = 0

            for log in logs:
                if log.emotion_type not in emotion_types:
                    emotion_types[log.emotion_type] = {
                        "count": 0,
                        "total_intensity": 0,
                        "total_confidence": 0,
                    }

                emotion_types[log.emotion_type]["count"] += 1
                emotion_types[log.emotion_type]["total_intensity"] += log.intensity
                emotion_types[log.emotion_type]["total_confidence"] += log.confidence
                total_intensity += log.intensity

                if log.risk_level == "high":
                    high_risk_count += 1

            # Find dominant emotion
            dominant = max(
                emotion_types.items(),
                key=lambda x: x[1]["count"],
            )[0]

            return {
                "emotion_count": len(logs),
                "dominant_emotion": dominant,
                "average_intensity": total_intensity / len(logs),
                "high_risk_count": high_risk_count,
                "emotions": [
                    {
                        "type": emotion,
                        "count": stats["count"],
                        "avg_intensity": stats["total_intensity"] / stats["count"],
                        "avg_confidence": stats["total_confidence"] / stats["count"],
                    }
                    for emotion, stats in emotion_types.items()
                ],
            }

        except Exception as e:
            logger.error(f"Failed to get emotion summary for user {user_id}: {e}")
            return {}

    def get_emotion_patterns(
        self, user_id: int, days: int = 7
    ) -> dict:
        """
        Get emotion patterns over multiple days for analytics.
        
        Args:
            user_id: User ID
            days: Number of days to analyze
            
        Returns:
            Dict with daily emotion patterns
        """
        try:
            from datetime import datetime, timedelta
            
            start_date = datetime.utcnow() - timedelta(days=days)
            
            logs = (
                self.db.query(EmotionLog)
                .filter(
                    EmotionLog.user_id == user_id,
                    EmotionLog.created_at >= start_date,
                )
                .order_by(EmotionLog.created_at)
                .all()
            )

            # Group by day
            daily_patterns = {}
            for log in logs:
                day = log.created_at.date().isoformat()
                if day not in daily_patterns:
                    daily_patterns[day] = {
                        "emotions": [],
                        "avg_intensity": 0,
                        "high_risk_count": 0,
                    }

                daily_patterns[day]["emotions"].append(log.emotion_type)
                daily_patterns[day]["avg_intensity"] += log.intensity
                if log.risk_level == "high":
                    daily_patterns[day]["high_risk_count"] += 1

            # Normalize averages
            for day in daily_patterns:
                emotions = daily_patterns[day]["emotions"]
                daily_patterns[day]["avg_intensity"] = (
                    daily_patterns[day]["avg_intensity"] / len(emotions)
                    if emotions
                    else 0
                )
                daily_patterns[day]["dominant_emotion"] = max(
                    set(emotions), key=emotions.count
                )

            return daily_patterns

        except Exception as e:
            logger.error(f"Failed to get emotion patterns for user {user_id}: {e}")
            return {}
