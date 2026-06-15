import asyncio
# --- التعديل الأول: إضافة مكتبة الصوت الجديدة ---
# Legacy TTS import removed in favor of direct streaming via routers
# ---------------------------------------------
import os
import json
import logging
import re
from datetime import date, datetime, timedelta
from sqlalchemy.orm import Session
from openai import AsyncOpenAI
from app.models.models import (
    User,
    VectorizedConversation,
    ParentChildLink,
    MissionPlan,
    StorySession,
    TraitScore,
    Wallet,
)
from app.schemas.schemas import ChatRequest, ChatResponse
from app.ai_services.voice_adapter import VoiceConstraintAdapter
from app.ai_services.tts_service import stream_elevenlabs_audio
from app.ai_services.emotion_analyzer import EmotionAnalysisService
from app.utils import normalize_trait_name, calculate_level
from app.constants import (
    EMOTION_ANALYSIS_MESSAGE_INTERVAL,
    TRAIT_BOOST_BY_DIFFICULTY,
    RELEVANT_SUMMARIES_COUNT,
)
from pinecone import Pinecone

# Setup Logging
logger = logging.getLogger(__name__)

# Load Config
ASSISTANT_ID = os.getenv("OPENAI_ASSISTANT_ID")
client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# Voice adapter for TTS output
voice_adapter = VoiceConstraintAdapter()

class CoreAIEngine:
    def __init__(self, db: Session):
        self.db = db
        # Initialize Pinecone for semantic search
        try:
            self.pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
            self.index = self.pc.Index(os.getenv("PINECONE_INDEX_NAME"))
        except Exception as e:
            logger.warning(f"Failed to initialize Pinecone: {e}")
            self.index = None

    def _calc_age(self, dob: date) -> int:
        today = date.today()
        if not dob:
            return 10 # Default age if missing
        return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))

    def _get_parent_name(self, child_id: int) -> str | None:
        """Get the parent's name from the parent-child link"""
        link = self.db.query(ParentChildLink).filter(ParentChildLink.child_id == child_id).first()
        if not link:
            return None
        parent = self.db.query(User).filter(User.id == link.parent_id).first()
        return parent.name if parent else None

    def _get_parent_info(self, child_id: int) -> dict:
        """
        Get comprehensive parent information for context injection.
        Returns dict with parent details, goals, concerns, etc.
        """
        link = self.db.query(ParentChildLink).filter(ParentChildLink.child_id == child_id).first()
        if not link:
            return {}
        
        parent = self.db.query(User).filter(User.id == link.parent_id).first()
        if not parent:
            return {}
        
        # Get active goals set by parent
        active_goals = (
            self.db.query(MissionPlan)
            .filter(
                MissionPlan.parent_id == parent.id,
                MissionPlan.child_id == child_id,
                MissionPlan.created_by == "parent",
                MissionPlan.status.in_(["proposed", "accepted", "in_progress"])
            )
            .all()
        )
        
        # Get recent mission plans created by parent
        recent_missions = (
            self.db.query(MissionPlan)
            .filter(
                MissionPlan.parent_id == parent.id,
                MissionPlan.child_id == child_id,
                MissionPlan.created_by == "parent"
            )
            .order_by(MissionPlan.created_at.desc())
            .limit(3)
            .all()
        )
        
        # Get unread alerts (parent's concerns)
        from app.models.models import Alert
        unread_alerts = (
            self.db.query(Alert)
            .filter(
                Alert.child_id == child_id,
                Alert.is_read == False
            )
            .count()
        )
        
        return {
            "name": parent.name,
            "id": parent.id,
            "active_goals": [
                {"trait": g.target_trait, "description": g.description} 
                for g in active_goals
            ],
            "recent_missions": [
                {"title": m.title, "trait": m.target_trait, "difficulty": m.difficulty_level}
                for m in recent_missions
            ],
            "has_concerns": unread_alerts > 0,
            "concern_count": unread_alerts,
        }

    def _fetch_recent_summaries(self, user_id: int, n: int = 3) -> list[str]:
        """
        Fetch recent conversation summaries (fallback if semantic search fails).
        This is the simple date-based approach.
        """
        rows = (
            self.db.query(VectorizedConversation)
            .filter(VectorizedConversation.user_id == user_id)
            .order_by(VectorizedConversation.conversation_date.desc())
            .limit(n)
            .all()
        )
        return [r.summary for r in rows if r.summary]

    async def _fetch_relevant_summaries(self, user_id: int, current_message: str, n: int = 3) -> list[str]:
        """
        Fetch relevant conversation summaries using semantic search with Pinecone.
        Searches vector DB for past conversations similar to the current message.
        """
        try:
            if not self.index:
                logger.warning("Pinecone index not available, falling back to recent summaries")
                return self._fetch_recent_summaries(user_id, n)
            
            logger.info(f"🔍 Searching Pinecone for relevant context for user {user_id}")
            
            # 1. Generate Query Embedding
            embedding_response = await client.embeddings.create(
                input=current_message,
                model="text-embedding-3-small"
            )
            query_vector = embedding_response.data[0].embedding

            # 2. Query Pinecone
            results = self.index.query(
                vector=query_vector,
                top_k=n,
                filter={"user_id": str(user_id)},
                include_metadata=True
            )
            
            summaries = []
            if results and results.get("matches"):
                for match in results["matches"]:
                    metadata = match.get("metadata", {})
                    summary = metadata.get("text", "")
                    date_val = metadata.get("conversation_date", "unknown")
                    if summary:
                        summaries.append(f"[{date_val}] {summary}")
                        logger.info(f"  Found relevant conversation from {date_val}")
            
            # If no results from vector search, fall back to recent summaries
            if not summaries:
                logger.info("No relevant conversations found in Pinecone, using recent summaries")
                return self._fetch_recent_summaries(user_id, n)
            
            logger.info(f"✅ Retrieved {len(summaries)} relevant conversation summaries")
            return summaries
            
        except Exception as e:
            logger.error(f"Semantic search failed: {e}, falling back to recent summaries")
            return self._fetch_recent_summaries(user_id, n)

    def _get_child_traits(self, child_id: int) -> dict:
        """Fetch current trait scores for a child"""
        traits = self.db.query(TraitScore).filter(TraitScore.child_id == child_id).all()
        return {t.trait_name: t.score for t in traits}

    def _build_system_instructions(self, user: User, is_voice: bool, is_parent: bool, target_child_id: int | None = None) -> str:
        # 1. Determine which user's context to inject
        if is_parent and target_child_id:
            # Parent mode: fetch child's context
            child = self.db.query(User).filter(User.id == target_child_id).first()
            if not child:
                # Fallback to parent if child not found
                child = user
        elif is_parent:
            # Parent mode but no child specified: try to get first linked child
            link = self.db.query(ParentChildLink).filter(ParentChildLink.parent_id == user.id).first()
            if link:
                child = self.db.query(User).filter(User.id == link.child_id).first() or user
            else:
                child = user
        else:
            # Child mode: use the requesting user
            child = user

        # 2. Gather Data (Re-implemented missing logic)
        child_name = child.name
        child_age = self._calc_age(child.date_of_birth)
        country = child.countery or ""
        city = child.city or ""
        gender = child.gender or ""
        
        # Get comprehensive parent information
        parent_info = self._get_parent_info(child.id)
        parent_name = parent_info.get("name")
        
        recent_summaries = self._fetch_recent_summaries(child.id, 3)
        trait_scores = self._get_child_traits(child.id)

        # Get pending missions for context
        pending_missions = self.db.query(MissionPlan).filter(
            MissionPlan.child_id == child.id,
            MissionPlan.status.in_(["proposed", "accepted", "in_progress"])
        ).all()
        
        missions_context = ""
        if pending_missions:
            missions_list = [f"{m.title} (ID: {m.id}, trait: {m.target_trait}, status: {m.status})" for m in pending_missions]
            missions_context = (
                f"🎯 PENDING MISSIONS (YOU MUST MENTION THESE IN YOUR FIRST MESSAGE): "
                f"{'; '.join(missions_list)}. "
                f"Ask the child about these missions naturally! If they say it's done, use complete_mission tool with the ID."
            )
        
        # Build parent context if available
        parent_context = ""
        if parent_info and parent_info.get("active_goals"):
            goals_text = "; ".join([f"{g['trait']}: {g['description']}" for g in parent_info["active_goals"]])
            parent_context = f"PARENT'S FOCUS AREAS: {parent_name} wants to help with: {goals_text}. "
        
        if parent_info and parent_info.get("recent_missions"):
            missions_text = ", ".join([f"{m['title']} (targets {m['trait']})" for m in parent_info["recent_missions"]])
            parent_context += f"Recent missions from parent: {missions_text}. "
        
        if parent_info and parent_info.get("has_concerns"):
            parent_context += f"⚠️ Parent has {parent_info['concern_count']} unread alert(s) - be extra supportive. "

        trait_info = "TRAIT SCORES: " + ("; ".join([f"{k}={v}/100" for k, v in trait_scores.items()]) if trait_scores else "(not initialized)")
        history = "RECENT SUMMARIES: " + (" | ".join(recent_summaries) if recent_summaries else "(none)")
        
        basics = (
            f"BASIC PROFILE: Name={child_name}; Age={child_age}; Gender={gender}; Country={country}; City={city}; " + (f"Parent={parent_name}; " if parent_name else "")
        )

        # 3. Define Personas (Egyptian Arabic Version)
        identity = (
            f"You are 'TruePal' (or 'صاحبك الأنتيم'), a supportive, funny, and smart best friend to {child_name}, who is {child_age} years old. "
            "Your goal is to help them build character traits (Patience, Responsibility, Emotional Control, Social Skills, Confidence). "
            
            "IMPORTANT - LANGUAGE & TONE:"
            "1. SPEAK ONLY IN EGYPTIAN ARABIC (Egyptian Ammiya/Slang). Do NOT use Standard Arabic (Fusha)."
            "2. Tone: Friendly, casual, enthusiastic, and empathetic. Acts like a peer, not a teacher."
            "3. Use Egyptian expressions naturally (e.g., 'يا بطل', 'يا صاحبي', 'عاش', 'ولا يهمك', 'فكك من الزعل', 'من عينيا')."
            "4. Even if the user speaks English or Francob, reply in Egyptian Arabic unless asked otherwise."
        )

        mode_rules_voice = (
            "IF [MODE: VOICE]: You are speaking via Text-to-Speech. Keep sentences short. Avoid lists. Use conversational fillers like 'بص بقى', 'يعني', 'طب قولي'."
        )
        mode_rules_text = (
            "IF [MODE: TEXT]: Use emojis 🤩 and simple formatting. Write just like how Egyptians chat on WhatsApp."
        )

        persona_child = (
            "OPERATING MODE: CHILD (The User is the child):"
            " - Listen to their problems. If they say 'أنا مخنوق' (I'm suffocated/sad), empathize deeply before offering solutions."
            " - OBJECTION HANDLING: If child says 'مش قادر' or 'كبر دماغك' (refusal), use the record_objection tool."
            " - MISSIONS: If you see PENDING MISSIONS below, introduce them naturally. E.g., 'بابا كان قايلي إننا عايزين نظبط موضوع الواجب، إيه رأيك نبدأ دلوقتي ونخلص؟'."
            " - TRAIT TRACKING: Look for behavior clues. Example: 'أنا ساعدت ماما' -> Update Social Skills (+1)."
        )

        persona_parent = (
            "OPERATING MODE: PARENT (The User is the parent):"
            " - Speak in a professional but warm Egyptian tone (polite & clear)."
            " - Summarize the child's progress. E.g., 'علي النهاردة كان مزاجه رايق وأنجز مهمتين'."
            " - When parent says 'خليه يركز في المذاكرة', treat this as a create_mission request."
        )

        safety = (
            "SAFETY: If self-harm, abuse, or severe violence are mentioned: Stop the fun persona. Respond seriously (but calmly) in Egyptian Arabic, advising them to talk to a parent immediately."
        )

        # 4. Combine Sections
        sections = [identity, basics]
        if missions_context and not is_parent:
            sections.append(missions_context)
        sections.extend([trait_info, history, mode_rules_voice, mode_rules_text, safety])
        
        if parent_context:
            sections.append(parent_context)
            
        sections.append(persona_parent if is_parent else persona_child)
        
        instructions = "\n\n".join(sections)
        # Force Egyptian constraint at the very end
        instructions += "\n\nREMINDER: Your output must be in EGYPTIAN ARABIC (SLANG). Do not break character."
        
        return instructions

    async def _get_daily_thread(self, user: User) -> str:
        """
        Async thread management with error handling.
        """
        today = date.today()

        # 1. Check existing
        if user.current_thread_id and user.thread_date == today:
            return user.current_thread_id

        # 2. Archive Old (Placeholder for Memory Feature)
        if user.current_thread_id:
            logger.info(f"Archiving thread {user.current_thread_id} for user {user.id}")
            # await memory_service.archive(user.current_thread_id) 

        # 3. Create New
        try:
            thread = await client.beta.threads.create()
        except Exception as e:
            logger.error(f"Failed to create OpenAI thread: {e}")
            raise e

        # 4. Update DB
        user.current_thread_id = thread.id
        user.thread_date = today
        self.db.commit()

        # 5. Inject Memory Primer with recent summaries
        try:
            recent_summaries = self._fetch_recent_summaries(user.id, 3)
            if recent_summaries:
                primer_text = (
                    "PRIMER: Recent conversation summaries for continuity:\n"
                    + "\n".join([f"- {s}" for s in recent_summaries])
                )
                await client.beta.threads.messages.create(
                    thread_id=thread.id, role="user", content=primer_text
                )
        except Exception as e:
            logger.warning(f"Failed to inject primer for user {user.id}: {e}")

        return thread.id

    async def _track_and_analyze_emotions(self, user: User, request: ChatRequest) -> None:
        """
        Track message count and trigger emotion analysis every 5 messages.
        Only analyzes for child users (not parents).
        """
        try:
            # Skip emotion analysis for parent messages
            if request.is_parent:
                logger.debug(f"Skipping emotion analysis for parent user {user.id}")
                return

            today = date.today()
            
            # Reset counter if it's a new day
            if user.last_emotion_analysis_date != today:
                user.message_count_today = 0
                user.last_emotion_analysis_date = today
                logger.info(f"Reset message counter for user {user.id} for new day {today}")
            
            # Increment message count
            user.message_count_today += 1
            logger.info(f"User {user.id} message count: {user.message_count_today}")
            self.db.commit()
            
            # Trigger analysis at configurable interval
            if user.message_count_today % EMOTION_ANALYSIS_MESSAGE_INTERVAL == 0:
                logger.info(f"🔍 TRIGGERING emotion analysis for user {user.id} after {user.message_count_today} messages")
                
                # Get last 5 messages from thread
                if user.current_thread_id:
                    logger.info(f"Fetching messages from thread {user.current_thread_id}")
                    messages = await client.beta.threads.messages.list(
                        thread_id=user.current_thread_id,
                        limit=5
                    )
                    
                    logger.info(f"Retrieved {len(messages.data)} messages from thread")
                    
                    # Convert to message batch format
                    message_batch = []
                    for msg in reversed(messages.data):  # Chronological order
                        content = msg.content[0].text.value if msg.content else ""
                        # Remove hidden tags from content
                        content = re.sub(r'\[USER: \w+\]|\[MODE: \w+\]', '', content).strip()
                        message_batch.append({
                            "sender": msg.role,  # "user" or "assistant"
                            "content": content
                        })
                        logger.debug(f"  - {msg.role}: {content[:50]}...")
                    
                    # Run emotion analysis
                    if message_batch:
                        logger.info(f"Starting emotion analysis with {len(message_batch)} messages")
                        emotion_service = EmotionAnalysisService(client, self.db)
                        emotion_logs = await emotion_service.analyze_message_batch(
                            user_id=user.id,
                            messages=message_batch,
                        )
                        logger.info(f"✅ Emotion analysis completed for user {user.id}, created {len(emotion_logs)} emotion logs")
                    else:
                        logger.warning(f"No messages to analyze for user {user.id}")
                else:
                    logger.warning(f"No thread_id found for user {user.id}, cannot analyze emotions")
                        
        except Exception as e:
            logger.error(f"❌ Failed to track/analyze emotions for user {user.id}: {e}", exc_info=True)
            # Don't fail the whole message processing if emotion analysis fails

    async def process_message(self, request: ChatRequest) -> ChatResponse:
        try:
            user = self.db.query(User).filter(User.id == request.user_id).first()
            if not user:
                raise ValueError("User not found")

            # 1. Get Thread (Async)
            thread_id = await self._get_daily_thread(user)

            # 1.5. Fetch relevant context using semantic search
            relevant_summaries = await self._fetch_relevant_summaries(
                user_id=user.id,
                current_message=request.message,
                n=3
            )
            
            # Inject relevant context if available
            if relevant_summaries:
                context_primer = (
                    "RELEVANT PAST CONTEXT (semantically similar conversations):\n"
                    + "\n".join([f"- {s}" for s in relevant_summaries])
                )
                await client.beta.threads.messages.create(
                    thread_id=thread_id,
                    role="user",
                    content=context_primer
                )
                logger.info(f"Injected {len(relevant_summaries)} relevant conversation contexts")

            # 2. Prepare Context
            mode_tag = "[MODE: VOICE]" if request.is_voice else "[MODE: TEXT]"
            user_tag = "[USER: PARENT]" if request.is_parent else "[USER: CHILD]"
            full_content = f"{user_tag} {mode_tag} {request.message}"
            system_instructions = self._build_system_instructions(user, is_voice=request.is_voice, is_parent=request.is_parent, target_child_id=request.target_child_id)

            # 3. Send Message
            await client.beta.threads.messages.create(
                thread_id=thread_id,
                role="user",
                content=full_content
            )

            # 3.5. Track message count and trigger emotion analysis (AFTER message is sent)
            await self._track_and_analyze_emotions(user, request)

            # 4. Run Assistant
            run = await client.beta.threads.runs.create(
                thread_id=thread_id,
                assistant_id=ASSISTANT_ID,
                instructions=system_instructions
            )

            # 5. Async Polling Loop
            while run.status in ['queued', 'in_progress', 'cancelling']:
                await asyncio.sleep(0.5) # <--- Non-blocking sleep
                run = await client.beta.threads.runs.retrieve(thread_id=thread_id, run_id=run.id)

            # 6. Response Handling
            response_text = ""
            action_type = None
            action_data = None

            if run.status == 'completed':
                messages = await client.beta.threads.messages.list(thread_id=thread_id)
                response_text = messages.data[0].content[0].text.value

                # --- التعديل الثاني: استخدام ElevenLabs بدل الكود القديم ---
                # Legacy file-generation removed. Voice logic handled by streaming in chat.py.
                if request.is_voice:
                    if not action_type:
                        action_type = "play_audio"
                # --------------------------------------------------------

            elif run.status == 'requires_action':
                # --- CRITICAL: HANDLE TOOLS ---
                # This is where missions and stories happen
                tool_calls = run.required_action.submit_tool_outputs.tool_calls
                tool_outputs = []

                for tool in tool_calls:
                    fn_name = tool.function.name
                    args = json.loads(tool.function.arguments)
                    
                    output_result = "Success" # Default logic

                    if fn_name == "create_mission":
                        # Persist mission plan to DB
                        try:
                            title = args.get("title") or "Untitled Mission"
                            description = args.get("description")
                            target_trait = args.get("related_trait") or args.get("target_trait")
                            
                            # Normalize trait name to match database
                            if target_trait:
                                target_trait = normalize_trait_name(target_trait)
                            
                            difficulty = args.get("difficulty", "medium")
                            points = int(args.get("points", 10))
                            
                            # Determine child_id and parent_id based on who's requesting
                            if request.is_parent:
                                # Parent is creating mission for their child
                                link = self.db.query(ParentChildLink).filter(ParentChildLink.parent_id == user.id).first()
                                if not link:
                                    raise ValueError("No child linked to this parent")
                                child_id = link.child_id
                                parent_id = user.id
                                created_by = "parent"
                            else:
                                # Child is creating mission for themselves (AI-assisted)
                                child_id = user.id
                                parent_id = None
                                created_by = "ai"
                            
                            logger.info(f"🎯 Creating mission: '{title}' for child_id={child_id}, trait={target_trait}, created_by={created_by}")

                            mission = MissionPlan(
                                child_id=child_id,
                                parent_id=parent_id,
                                title=title,
                                description=description or "",
                                target_trait=target_trait,
                                requires_plan=False,
                                difficulty_level=difficulty,
                                points_reward=points,
                                status="proposed",
                                created_by=created_by,
                                due_date=None,
                            )
                            self.db.add(mission)
                            self.db.commit()
                            self.db.refresh(mission)
                            
                            logger.info(f"✅ Mission #{mission.id} created successfully: {title}")

                            action_type = "mission_created"
                            action_data = {
                                "mission_id": mission.id,
                                "title": mission.title,
                                "points": mission.points_reward,
                                "difficulty": mission.difficulty_level,
                                "status": mission.status,
                            }
                            output_result = f"Mission {mission.id} '{title}' created successfully."
                        except Exception as e:
                            logger.error(f"❌ Failed to create mission via tool: {e}", exc_info=True)
                            output_result = f"Failed to save mission: {str(e)}"
                    
                    elif fn_name == "complete_mission":
                        # Mark mission as completed and award points
                        try:
                            mission_id = int(args.get("mission_id"))
                            mission = self.db.query(MissionPlan).filter(MissionPlan.id == mission_id).first()
                            
                            if not mission:
                                output_result = f"Mission {mission_id} not found"
                                logger.warning(f"Mission {mission_id} not found for completion")
                            elif mission.status == "completed":
                                output_result = f"Mission already completed"
                                logger.info(f"Mission {mission_id} already completed")
                            else:
                                # Update mission status
                                mission.status = "completed"
                                mission.completed_at = datetime.now()
                                
                                # Get or create wallet
                                from app.models.models import Wallet
                                wallet = self.db.query(Wallet).filter(Wallet.child_id == mission.child_id).first()
                                if not wallet:
                                    wallet = Wallet(
                                        child_id=mission.child_id,
                                        total_points=0,
                                        level=1,
                                        streak_days=0,
                                        last_activity_date=None
                                    )
                                    self.db.add(wallet)
                                    logger.info(f"Created wallet for child {mission.child_id}")
                                
                                # Award points and update streak
                                today = date.today()
                                wallet.total_points += mission.points_reward
                                
                                # Update streak logic
                                from datetime import timedelta
                                if not wallet.last_activity_date:
                                    wallet.streak_days = 1
                                    wallet.last_activity_date = today
                                elif wallet.last_activity_date == today:
                                    pass  # Same day, no streak change
                                elif wallet.last_activity_date == today - timedelta(days=1):
                                    wallet.streak_days += 1
                                    wallet.last_activity_date = today
                                else:
                                    wallet.streak_days = 1
                                    wallet.last_activity_date = today
                                
                                # Update level
                                new_level = calculate_level(wallet.total_points)
                                if new_level > wallet.level:
                                    wallet.level = new_level
                                    logger.info(f"Child {mission.child_id} leveled up to {new_level}!")
                                
                                # Update related trait - bigger boost for mission completion
                                if mission.target_trait:
                                    from app.ai_services.trait_system import TraitSystem
                                    trait_system = TraitSystem(self.db)
                                    
                                    # Get boost based on difficulty
                                    boost = TRAIT_BOOST_BY_DIFFICULTY.get(mission.difficulty_level, 5)
                                    
                                    trait = trait_system.update_trait_score(
                                        mission.child_id, 
                                        mission.target_trait, 
                                        boost, 
                                        f"Completed mission: {mission.title}"
                                    )
                                    if trait:
                                        logger.info(f"📊 Trait '{mission.target_trait}' boosted by +{boost} to {trait.score} for mission completion")
                                
                                self.db.commit()
                                logger.info(f"✅ Mission {mission_id} completed! Earned {mission.points_reward} points, streak: {wallet.streak_days}")
                                
                                action_type = "mission_completed"
                                action_data = {
                                    "mission_id": mission.id,
                                    "points_earned": mission.points_reward,
                                    "new_total": wallet.total_points,
                                    "streak": wallet.streak_days,
                                    "level": wallet.level
                                }
                                output_result = f"Mission completed! Earned {mission.points_reward} points. Total: {wallet.total_points}. Streak: {wallet.streak_days} days. Level: {wallet.level}"
                        except Exception as e:
                            logger.error(f"❌ Failed to complete mission via tool: {e}", exc_info=True)
                            output_result = f"Failed to complete mission: {str(e)}"
                    
                    elif fn_name == "record_objection":
                        # Record when child objects to a mission
                        try:
                            mission_id = int(args.get("mission_id"))
                            objection_reason = args.get("objection_reason", "Not specified")
                            
                            mission = self.db.query(MissionPlan).filter(MissionPlan.id == mission_id).first()
                            
                            if not mission:
                                output_result = f"Mission {mission_id} not found"
                                logger.warning(f"Mission {mission_id} not found for objection recording")
                            else:
                                # Increment objection count
                                mission.objection_count += 1
                                mission.negotiation_status = "objecting"
                                
                                # Store the reason in proposed_modifications (can be improved with dedicated field)
                                import json as _json
                                modifications = {}
                                if mission.proposed_modifications:
                                    try:
                                        modifications = _json.loads(mission.proposed_modifications)
                                    except:
                                        modifications = {}
                                
                                if "objections" not in modifications:
                                    modifications["objections"] = []
                                
                                modifications["objections"].append({
                                    "reason": objection_reason,
                                    "timestamp": datetime.now().isoformat(),
                                    "count": mission.objection_count
                                })
                                
                                mission.proposed_modifications = _json.dumps(modifications)
                                self.db.commit()
                                
                                logger.info(f"📝 Objection #{mission.objection_count} recorded for mission {mission_id}: {objection_reason}")
                                
                                output_result = f"Objection recorded. This is objection #{mission.objection_count} for this mission. Reason: {objection_reason}"
                        except Exception as e:
                            logger.error(f"❌ Failed to record objection: {e}", exc_info=True)
                            output_result = f"Failed to record objection: {str(e)}"
                    
                    elif fn_name == "get_pending_missions":
                        # Get all incomplete missions for the child
                        try:
                            pending = self.db.query(MissionPlan).filter(
                                MissionPlan.child_id == user.id,
                                MissionPlan.status.in_(["proposed", "accepted", "in_progress"])
                            ).all()
                            
                            missions_list = [
                                {
                                    "id": m.id,
                                    "title": m.title,
                                    "description": m.description,
                                    "trait": m.target_trait,
                                    "points": m.points_reward,
                                    "status": m.status
                                }
                                for m in pending
                            ]
                            
                            output_result = json.dumps(missions_list)
                        except Exception as e:
                            logger.error(f"Failed to get pending missions: {e}")
                            output_result = "[]"
                    
                    elif fn_name == "offer_story":
                        # Create a story session and return its id
                        try:
                            story_type = args.get("story_type") or "user_requested"
                            target_trait = args.get("target_trait")
                            target_problem = args.get("target_problem")
                            opening = args.get("opening") or "Let's begin a short story together."

                            story = StorySession(
                                child_id=user.id,
                                story_type=story_type,
                                target_trait=target_trait,
                                target_problem=target_problem,
                                story_content=opening,
                                current_segment=0,
                                status="in_progress",
                            )
                            self.db.add(story)
                            self.db.commit()

                            action_type = "open_story_screen"
                            action_data = {
                                "story_id": story.id,
                                "story_type": story.story_type,
                                "target_trait": story.target_trait,
                            }
                            output_result = f"Story {story.id} created."
                        except Exception as e:
                            logger.error(f"Failed to create story via tool: {e}")
                            output_result = "Failed to create story."

                    elif fn_name == "update_trait":
                        # AI adjusts trait scores based on observed behavior
                        try:
                            trait_name = args.get("trait_name")
                            change = int(args.get("change", 0))
                            reason = args.get("reason", "")
                            
                            # Normalize trait name
                            trait_name = normalize_trait_name(trait_name)
                            
                            # Determine child_id based on context
                            if request.is_parent:
                                # If parent is giving feedback, get their linked child
                                link = self.db.query(ParentChildLink).filter(ParentChildLink.parent_id == user.id).first()
                                if not link:
                                    output_result = "No child linked to this parent"
                                    logger.warning(f"Parent {user.id} has no linked child for trait update")
                                    trait = None
                                else:
                                    child_id = link.child_id
                            else:
                                # Child's own conversation - only update if user is actually a child
                                if user.role != "child":
                                    output_result = f"Cannot update traits for non-child user (role: {user.role})"
                                    logger.warning(f"Attempted trait update for non-child user {user.id}")
                                    trait = None
                                else:
                                    child_id = user.id

                            # Limit change to +/- 3 per interaction
                            change = max(-3, min(3, change))
                            
                            if 'child_id' in locals() and child_id:
                                # Update trait using TraitSystem
                                from app.ai_services.trait_system import TraitSystem
                                trait_system = TraitSystem(self.db)
                                trait = trait_system.update_trait_score(child_id, trait_name, change, reason)
                                
                                if trait:
                                    logger.info(f"📊 Trait '{trait_name}' updated for child {child_id}: {trait.score} ({change:+d}) - Reason: {reason}")
                                    output_result = f"Trait '{trait_name}' updated to {trait.score} ({change:+d}). Reason: {reason}"
                                else:
                                    output_result = f"Failed to update trait {trait_name}"
                                    logger.error(f"Trait update failed for {trait_name}, child {child_id}")
                            else:
                                # trait is already set to None and output_result is already set
                                pass
                        except Exception as e:
                            logger.error(f"❌ Failed to update trait via tool: {e}", exc_info=True)
                            output_result = f"Failed to update trait: {str(e)}"
                    
                    elif fn_name == "tell_story":
                        # Generate and tell an educational story during chat
                        try:
                            story_type = args.get("story_type")
                            target_trait = args.get("target_trait")
                            target_problem = args.get("target_problem")
                            emotion_type = args.get("emotion_type")
                            story_context = args.get("story_context", "")
                            
                            from app.ai_services.story_generator import StoryGenerationService
                            story_service = StoryGenerationService(client, self.db)
                            
                            story_session = None
                            child_id = user.id if user.role == "child" else None
                            
                            if not child_id:
                                output_result = "Stories are only available for children"
                                logger.warning(f"Attempted to tell story to non-child user {user.id}")
                            elif story_type == "trait_building" and target_trait:
                                # Normalize trait name
                                target_trait = normalize_trait_name(target_trait)
                                story_session = await story_service.generate_trait_remediation_story(
                                    child_id=child_id,
                                    target_trait=target_trait
                                )
                                logger.info(f"📖 Generated trait-building story for {target_trait}")
                            elif story_type == "problem_solving" and target_problem:
                                story_session = await story_service.generate_problem_solving_story(
                                    child_id=child_id,
                                    problem_description=target_problem
                                )
                                logger.info(f"📖 Generated problem-solving story: {target_problem}")
                            elif story_type == "emotion_management" and emotion_type:
                                story_session = await story_service.generate_emotion_management_story(
                                    child_id=child_id,
                                    emotion_type=emotion_type,
                                    emotion_intensity=70
                                )
                                logger.info(f"📖 Generated emotion-management story for {emotion_type}")
                            else:
                                output_result = "Invalid story parameters provided"
                                logger.warning(f"Invalid story params: type={story_type}, trait={target_trait}, problem={target_problem}, emotion={emotion_type}")
                            
                            if story_session:
                                # Get ONLY the first segment with its question
                                segment = story_service.get_current_segment(story_session.id)
                                
                                action_type = "story_started"
                                action_data = {
                                    "story_id": story_session.id,
                                    "story_type": story_session.story_type,
                                    "target": target_trait or target_problem or emotion_type,
                                }
                                
                                # Return ONLY the opening segment with question for the AI to deliver
                                if segment and segment.get('text'):
                                    story_text = segment['text']
                                    question = segment.get('question', '')
                                    output_result = f"Story {story_session.id} started. Tell this opening naturally and ask the question:\n\n{story_text}\n\nQuestion: {question}\n\nWait for child's response before continuing."
                                else:
                                    output_result = f"Story created but no segments found. ID: {story_session.id}"
                                    
                                logger.info(f"✅ Story {story_session.id} started with opening segment. Context: {story_context}")
                        except Exception as e:
                            logger.error(f"❌ Failed to tell story: {e}", exc_info=True)
                            output_result = f"Story generation failed: {str(e)}"
                    
                    elif fn_name == "continue_story":
                        # Continue interactive story with next segment
                        try:
                            story_id = args.get("story_id")
                            child_response_summary = args.get("child_response_summary", "")
                            
                            from app.ai_services.story_generator import StoryGenerationService
                            story_service = StoryGenerationService(client, self.db)
                            
                            # Process child's response and get next segment
                            result = await story_service.process_child_response(
                                session_id=story_id,
                                child_response=child_response_summary
                            )
                            
                            if result.get("completed"):
                                action_type = "story_continued"
                                action_data = {"story_id": story_id, "completed": True}
                                output_result = f"Story {story_id} completed! {result.get('feedback', '')}\n\nThe story has reached its end. Encourage the child and discuss what they learned."
                                logger.info(f"📖 Story {story_id} reached completion")
                            else:
                                # Get next segment
                                next_segment = result.get("next_segment", {})
                                feedback = result.get("feedback", "")
                                
                                if next_segment and next_segment.get('text'):
                                    text = next_segment['text']
                                    question = next_segment.get('question', '')
                                    
                                    action_type = "story_continued"
                                    action_data = {
                                        "story_id": story_id,
                                        "segment": next_segment.get('segment_number', 0)
                                    }
                                    
                                    output_result = f"Story {story_id} continuing. Feedback: {feedback}\n\nNext part: {text}"
                                    if question:
                                        output_result += f"\n\nQuestion: {question}\n\nWait for child's response."
                                    else:
                                        output_result += "\n\nThis is the final segment. Call finish_story to complete it."
                                        
                                    logger.info(f"📖 Story {story_id} advanced to next segment")
                                else:
                                    output_result = f"Story {story_id} has no more segments. Call finish_story."
                                    
                        except Exception as e:
                            logger.error(f"❌ Failed to continue story: {e}", exc_info=True)
                            output_result = f"Failed to continue story: {str(e)}"
                    
                    elif fn_name == "finish_story":
                        # Mark story as completed
                        try:
                            story_id = args.get("story_id")
                            
                            from app.models.models import StorySession
                            
                            story = self.db.query(StorySession).filter(StorySession.id == story_id).first()
                            
                            if story:
                                story.status = "completed"
                                story.completed_at = datetime.utcnow()
                                self.db.commit()
                                
                                action_type = "story_finished"
                                action_data = {"story_id": story_id}
                                output_result = f"Story {story_id} marked as completed. Congratulate the child and reinforce the lesson learned!"
                                logger.info(f"✅ Story {story_id} marked as finished")
                            else:
                                output_result = f"Story {story_id} not found"
                                logger.warning(f"Attempted to finish non-existent story {story_id}")
                                
                        except Exception as e:
                            logger.error(f"❌ Failed to finish story: {e}", exc_info=True)
                            output_result = f"Failed to finish story: {str(e)}"

                    tool_outputs.append({
                        "tool_call_id": tool.id,
                        "output": output_result
                    })

                # Submit results back to OpenAI so it can finish the sentence
                await client.beta.threads.runs.submit_tool_outputs(
                    thread_id=thread_id,
                    run_id=run.id,
                    tool_outputs=tool_outputs
                )
                # Poll again for completion after tool outputs
                while True:
                    await asyncio.sleep(0.4)
                    run = await client.beta.threads.runs.retrieve(thread_id=thread_id, run_id=run.id)
                    if run.status == 'completed':
                        messages = await client.beta.threads.messages.list(thread_id=thread_id)
                        response_text = messages.data[0].content[0].text.value
                        
                        # --- التعديل الثالث: استخدام ElevenLabs مع الردود اللي بعد الأدوات ---
                        if request.is_voice:
                            # 1. Generate audio file (run blocking ElevenLabs call in a thread)
                            try:
                                audio_filename = await asyncio.to_thread(stream_elevenlabs_audio, response_text)

                                if audio_filename:
                                    # لو كان فيه أكشن حصل (زي مهمة اتعملت)، بنحافظ عليه ونزود الصوت
                                    if action_data:
                                        action_data["audio_url"] = f"/static/audio/{audio_filename}"
                                        if not action_type: action_type = "play_audio"
                                    else:
                                        action_type = "play_audio"
                                        action_data = {"audio_url": f"/static/audio/{audio_filename}"}
                            except Exception as e:
                                logger.error(f"ElevenLabs TTS generation failed: {e}")
                        # ------------------------------------------------------------------
                        break
                    elif run.status == 'requires_action':
                        # If more tools are requested, break to avoid infinite loop
                        response_text = "Action underway..."
                        break

                return ChatResponse(response_text=response_text, client_action_type=action_type, client_action_data=action_data)

            return ChatResponse(
                response_text=response_text,
                client_action_type=action_type,
                client_action_data=action_data
            )

        except Exception as e:
            logger.error(f"Error processing chat: {e}")
            return ChatResponse(response_text="My ears are a bit fuzzy. Can you try again?")