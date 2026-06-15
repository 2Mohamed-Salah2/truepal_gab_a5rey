"""
StoryGenerationService: Generates interactive stories for trait development

Responsibilities:
- Generate stories for trait remediation
- Generate problem-solving stories
- Generate emotion management stories
- Handle interactive Q&A flow
- Track story progress and child responses
"""

import json
import logging
from typing import Optional, List, Dict
from datetime import datetime
from sqlalchemy.orm import Session
from openai import AsyncOpenAI

from ..models.models import StorySession, TraitScore, User

logger = logging.getLogger(__name__)


class StoryGenerationService:
    """Generates and manages interactive stories for child development"""

    def __init__(self, client: AsyncOpenAI, db: Session):
        self.client = client
        self.db = db

    async def generate_trait_remediation_story(
        self,
        child_id: int,
        target_trait: str,
        context: str = "",
    ) -> Optional[StorySession]:
        """
        Generate a story to help child develop a low-scoring trait.
        
        Args:
            child_id: Child user ID
            target_trait: Trait to target (e.g., "Patience", "Confidence")
            context: Additional context about child's situation
            
        Returns:
            StorySession with generated story or None
        """
        try:
            # Generate story using OpenAI
            story_content = await self._generate_story_with_ai(
                target_trait=target_trait,
                story_type="trait_remediation",
                context=context,
            )

            if not story_content:
                return None

            # Extract first segment and question
            segments = self._parse_story_content(story_content)

            # Create story session
            session = StorySession(
                child_id=child_id,
                story_type="trait_remediation",
                target_trait=target_trait,
                story_content=story_content,
                current_segment=0,
                status="in_progress",
            )

            self.db.add(session)
            self.db.commit()

            logger.info(
                f"Created trait remediation story for child {child_id}, "
                f"trait {target_trait}"
            )
            return session

        except Exception as e:
            logger.error(
                f"Failed to generate trait remediation story for child {child_id}: {e}"
            )
            return None

    async def generate_problem_solving_story(
        self,
        child_id: int,
        problem_description: str,
    ) -> Optional[StorySession]:
        """
        Generate a story about solving a specific problem the child faces.
        
        Args:
            child_id: Child user ID
            problem_description: What problem to address
            
        Returns:
            StorySession with generated story
        """
        try:
            story_content = await self._generate_story_with_ai(
                target_problem=problem_description,
                story_type="problem_solving",
            )

            if not story_content:
                return None

            session = StorySession(
                child_id=child_id,
                story_type="problem_solving",
                target_problem=problem_description,
                story_content=story_content,
                current_segment=0,
                status="in_progress",
            )

            self.db.add(session)
            self.db.commit()

            logger.info(
                f"Created problem-solving story for child {child_id}: {problem_description}"
            )
            return session

        except Exception as e:
            logger.error(
                f"Failed to generate problem-solving story for child {child_id}: {e}"
            )
            return None

    async def generate_emotion_management_story(
        self,
        child_id: int,
        emotion_type: str,
        emotion_intensity: int = 50,
    ) -> Optional[StorySession]:
        """
        Generate a story to help child manage a specific emotion.
        
        Args:
            child_id: Child user ID
            emotion_type: Emotion to address (e.g., "anxiety", "anger", "sadness")
            emotion_intensity: How intense (0-100)
            
        Returns:
            StorySession with generated story
        """
        try:
            story_content = await self._generate_story_with_ai(
                target_emotion=emotion_type,
                emotion_intensity=emotion_intensity,
                story_type="emotion_management",
            )

            if not story_content:
                return None

            session = StorySession(
                child_id=child_id,
                story_type="emotion_management",
                target_problem=f"Managing {emotion_type}",
                story_content=story_content,
                current_segment=0,
                status="in_progress",
            )

            self.db.add(session)
            self.db.commit()

            logger.info(
                f"Created emotion management story for child {child_id}: {emotion_type}"
            )
            return session

        except Exception as e:
            logger.error(
                f"Failed to generate emotion management story for child {child_id}: {e}"
            )
            return None

    async def _generate_story_with_ai(
        self,
        target_trait: Optional[str] = None,
        target_problem: Optional[str] = None,
        target_emotion: Optional[str] = None,
        story_type: str = "trait_remediation",
        context: str = "",
        emotion_intensity: int = 50,
    ) -> Optional[str]:
        """
        Use OpenAI to generate an interactive story.
        
        Returns:
            Story content with segments and questions
        """
        try:
            # Build context for story
            if story_type == "trait_remediation":
                context_text = f"""Generate an engaging story to help a child develop the trait of {target_trait}.
                
                The story should:
                - Feature a relatable character (similar age/interests)
                - Show them struggling with {target_trait}
                - Include a challenge or situation where {target_trait} is needed
                - Demonstrate positive growth through the story
                - End with a question to engage the child
                
                Structure the story with natural breaks for interaction.
                Each segment should end with a question that the child can respond to.
                """

            elif story_type == "problem_solving":
                context_text = f"""Generate a story to help a child solve this problem: {target_problem}
                
                The story should:
                - Show a character facing a similar problem
                - Walk through different approaches
                - Highlight the best solution
                - Include setbacks and how to overcome them
                - Be encouraging and hopeful
                
                Make it interactive with pauses for the child's input."""

            elif story_type == "emotion_management":
                context_text = f"""Generate a story to help a child manage {target_emotion} (intensity level: {emotion_intensity}/100).
                
                The story should:
                - Show a character experiencing {target_emotion}
                - Validate the emotion as normal
                - Teach coping strategies
                - Show the character successfully managing the emotion
                - Be age-appropriate and not dismissive
                
                Include interactive moments where the child can respond."""

            else:
                context_text = f"Generate an engaging interactive story for a child. {context}"

            response = await self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {
                        "role": "system",
                        "content": """You are an expert storyteller for children aged 6-12.
                        Create engaging, interactive stories that teach important life skills.
                        
                        IMPORTANT: Keep each segment SHORT (2-4 sentences max per segment).
                        
                        Structure stories with:
                        1. A brief opening that hooks the child (2-3 sentences)
                        2. Multiple SHORT segments separated by [PAUSE]
                        3. A simple question after each pause (use [QUESTION])
                        4. Age-appropriate language and themes
                        5. A brief satisfying resolution
                        
                        Each segment should be bite-sized - no more than 3-4 sentences. Children engage better with shorter chunks.
                        
                        Format: Use [PAUSE] between segments and [QUESTION] before asking child to respond.""",
                    },
                    {"role": "user", "content": context_text},
                ],
                temperature=0.8,
                max_tokens=800,
            )

            story_content = response.choices[0].message.content
            return story_content

        except Exception as e:
            logger.error(f"Failed to generate story with AI: {e}")
            return None

    def _parse_story_content(self, story_content: str) -> List[Dict]:
        """
        Parse story content into segments and questions.
        
        Returns:
            List of segments with text and questions
        """
        segments = []
        
        # Split by [PAUSE] markers
        parts = story_content.split("[PAUSE]")
        
        for i, part in enumerate(parts):
            # Check for [QUESTION] marker
            if "[QUESTION]" in part:
                text, question = part.split("[QUESTION]", 1)
                segments.append({
                    "segment_number": i,
                    "text": text.strip(),
                    "question": question.strip(),
                    "has_question": True,
                })
            else:
                segments.append({
                    "segment_number": i,
                    "text": part.strip(),
                    "question": None,
                    "has_question": False,
                })
        
        return segments

    def get_current_segment(
        self, session_id: int
    ) -> Dict:
        """
        Get the current story segment for display.
        
        Returns:
            Dict with current segment text and question
        """
        try:
            session = (
                self.db.query(StorySession)
                .filter(StorySession.id == session_id)
                .first()
            )

            if not session:
                return {}

            segments = self._parse_story_content(session.story_content)

            if session.current_segment >= len(segments):
                return {"error": "Story complete"}

            current = segments[session.current_segment]

            return {
                "segment_number": current["segment_number"],
                "text": current["text"],
                "question": current["question"],
                "has_question": current["has_question"],
                "progress": {
                    "current": session.current_segment + 1,
                    "total": len(segments),
                },
            }

        except Exception as e:
            logger.error(f"Failed to get current segment for session {session_id}: {e}")
            return {}

    async def process_child_response(
        self,
        session_id: int,
        child_response: str,
    ) -> Dict:
        """
        Process child's response and generate AI feedback/continuation.
        
        Args:
            session_id: StorySession ID
            child_response: Child's written/spoken response
            
        Returns:
            Dict with feedback and next segment
        """
        try:
            session = (
                self.db.query(StorySession)
                .filter(StorySession.id == session_id)
                .first()
            )

            if not session:
                raise ValueError("Story session not found")

            # Log child's response
            responses = json.loads(session.child_responses) if session.child_responses else []
            responses.append({
                "segment": session.current_segment,
                "response": child_response,
                "timestamp": datetime.utcnow().isoformat(),
            })
            session.child_responses = json.dumps(responses)

            # Generate AI feedback on response
            feedback = await self._generate_feedback(
                story_content=session.story_content,
                current_segment=session.current_segment,
                child_response=child_response,
                story_type=session.story_type,
            )

            # Move to next segment
            segments = self._parse_story_content(session.story_content)
            session.current_segment += 1

            # Check if story is complete
            if session.current_segment >= len(segments):
                session.status = "completed"
                session.completed_at = datetime.utcnow()
                logger.info(f"Story session {session_id} completed")

            self.db.commit()

            # Get next segment if available
            next_segment = {}
            if session.current_segment < len(segments):
                next_segment = segments[session.current_segment]

            return {
                "feedback": feedback,
                "next_segment": next_segment if next_segment else None,
                "story_status": session.status,
                "progress": {
                    "current": session.current_segment,
                    "total": len(segments),
                },
            }

        except Exception as e:
            logger.error(f"Failed to process child response for session {session_id}: {e}")
            return {}

    async def _generate_feedback(
        self,
        story_content: str,
        current_segment: int,
        child_response: str,
        story_type: str,
    ) -> str:
        """
        Generate AI feedback on child's response.
        Should be encouraging and age-appropriate.
        """
        try:
            response = await self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {
                        "role": "system",
                        "content": """You are an encouraging mentor for children. 
                        Respond to their story responses with:
                        - Genuine praise for their thinking
                        - Recognition of their feelings/insights
                        - Age-appropriate feedback
                        - Keep responses short (2-3 sentences)
                        - Use positive, warm language""",
                    },
                    {
                        "role": "user",
                        "content": f"""In a story about {story_type}, the child just responded: "{child_response}"
                        
                        Give them encouraging feedback on their response.""",
                    },
                ],
                temperature=0.7,
                max_tokens=100,
            )

            return response.choices[0].message.content

        except Exception as e:
            logger.error(f"Failed to generate feedback: {e}")
            return "That's a great thought! Keep going..."

    def get_story_history(self, child_id: int) -> List[Dict]:
        """
        Get all completed stories for a child.
        Useful for reviewing progress and learnings.
        """
        try:
            sessions = (
                self.db.query(StorySession)
                .filter(
                    StorySession.child_id == child_id,
                    StorySession.status == "completed",
                )
                .order_by(StorySession.completed_at.desc())
                .all()
            )

            history = []
            for session in sessions:
                responses_data = json.loads(session.child_responses) if session.child_responses else []
                
                history.append({
                    "id": session.id,
                    "story_type": session.story_type,
                    "target_trait": session.target_trait,
                    "target_problem": session.target_problem,
                    "completed_at": session.completed_at.isoformat(),
                    "response_count": len(responses_data),
                    "responses": responses_data,
                })

            return history

        except Exception as e:
            logger.error(f"Failed to get story history for child {child_id}: {e}")
            return []

    def resume_story(self, session_id: int) -> Dict:
        """
        Resume an in-progress story session.
        
        Returns:
            Current segment data
        """
        return self.get_current_segment(session_id)

    def pause_story(self, session_id: int) -> bool:
        """Pause a story session"""
        try:
            session = (
                self.db.query(StorySession)
                .filter(StorySession.id == session_id)
                .first()
            )

            if not session:
                return False

            session.status = "paused"
            self.db.commit()
            return True

        except Exception as e:
            logger.error(f"Failed to pause story {session_id}: {e}")
            return False
