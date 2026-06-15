import asyncio
import os
import json
import logging
import re
from datetime import date, datetime
from sqlalchemy.orm import Session
from openai import AsyncOpenAI
from ..models.models import (
    User,
    ParentChildLink,
    MissionPlan,
    StorySession,
    TraitScore,
    Wallet,
    ChatMessage,
)
from ..schemas.schemas import ChatRequest, ChatResponse
from ..ai_services.voice_adapter import VoiceConstraintAdapter
from ..ai_services.emotion_analyzer import EmotionAnalysisService
from ..utils import normalize_trait_name, calculate_level
from ..constants import EMOTION_ANALYSIS_MESSAGE_INTERVAL, TRAIT_BOOST_BY_DIFFICULTY
from ..ai_services.tools import get_tool_definitions

# RAG / Summarization imports
from pinecone import Pinecone
from ..models.models import VectorizedConversation

logger = logging.getLogger(__name__)

# Load Config
client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# We maintain an in-memory thread store since we are removing OpenAI Threads.
IN_MEMORY_THREADS = {}

class CoreAIEngineV3:
    def __init__(self, db_session: Session):
        self.db = db_session
        # Initialize Pinecone for semantic search
        try:
            self.pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
            self.index = self.pc.Index(os.getenv("PINECONE_INDEX_NAME"))
        except Exception as e:
            logger.warning(f"Failed to initialize Pinecone: {e}")
            self.index = None

    def _calc_age(self, dob: date) -> int:
        today = date.today()
        if not dob: return 10
        return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))

    def _resolve_child(self, parent_id: int, child_ref: str | None):
        """Resolve which linked child a parent refers to (by name or feature)."""
        from ..utils import resolve_child_from_ref
        return resolve_child_from_ref(self.db, parent_id, child_ref)

    def _get_parent_info(self, child_id: int) -> dict:
        """Get comprehensive parent information for context injection."""
        link = self.db.query(ParentChildLink).filter(ParentChildLink.child_id == child_id).first()
        if not link: return {}
        
        parent = self.db.query(User).filter(User.id == link.parent_id).first()
        if not parent: return {}
        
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
        
        from app.models.models import Alert
        unread_alerts = (
            self.db.query(Alert)
            .filter(Alert.child_id == child_id, Alert.is_read == False)
            .count()
        )
        
        return {
            "name": parent.name,
            "id": parent.id,
            "active_goals": [{"trait": g.target_trait, "description": g.description} for g in active_goals],
            "recent_missions": [{"title": m.title, "trait": m.target_trait, "difficulty": m.difficulty_level} for m in recent_missions],
            "has_concerns": unread_alerts > 0,
            "concern_count": unread_alerts,
        }

    def _fetch_recent_summaries(self, user_id: int, n: int = 3) -> list[str]:
        rows = self.db.query(VectorizedConversation).filter(
            VectorizedConversation.user_id == user_id
        ).order_by(VectorizedConversation.conversation_date.desc()).limit(n).all()
        return [r.summary for r in rows if r.summary]

    def _fetch_parent_memory(self, parent_id: int, n_per_child: int = 3) -> list[str]:
        """Aggregate recent conversation memory across ALL the parent's linked children.

        The parent chat is a single conversation that should remember every child, so we
        pull each child's recent summaries (labelled with the child's name) plus the
        parent's own summaries.
        """
        from ..utils import get_linked_children
        summaries: list[str] = []
        for child in get_linked_children(self.db, parent_id):
            rows = self.db.query(VectorizedConversation).filter(
                VectorizedConversation.user_id == child.id
            ).order_by(VectorizedConversation.conversation_date.desc()).limit(n_per_child).all()
            for r in rows:
                if r.summary:
                    summaries.append(f"[{child.name}] {r.summary}")
        # Include the parent's own past chat summaries too
        for s in self._fetch_recent_summaries(parent_id, n_per_child):
            summaries.append(f"[parent chat] {s}")
        return summaries

    async def _fetch_relevant_summaries(self, user_id: int, current_message: str, n: int = 3) -> list[str]:
        try:
            if not self.index:
                return self._fetch_recent_summaries(user_id, n)
            
            embedding_response = await client.embeddings.create(input=current_message, model="text-embedding-3-small")
            query_vector = embedding_response.data[0].embedding

            results = self.index.query(vector=query_vector, top_k=n, filter={"user_id": str(user_id)}, include_metadata=True)
            summaries = []
            if results and results.get("matches"):
                for match in results["matches"]:
                    meta = match.get("metadata", {})
                    summary = meta.get("text", "")
                    date_val = meta.get("conversation_date", "unknown")
                    if summary:
                        summaries.append(f"[{date_val}] {summary}")
            
            return summaries if summaries else self._fetch_recent_summaries(user_id, n)
        except Exception:
            return self._fetch_recent_summaries(user_id, n)

    def _get_child_traits(self, child_id: int) -> dict:
        traits = self.db.query(TraitScore).filter(TraitScore.child_id == child_id).all()
        return {t.trait_name: t.score for t in traits}

    def _build_system_instructions(self, user: User, is_voice: bool, is_parent: bool, target_child_id: int | None = None) -> str:
        # 1. Determine which user's context to inject.
        #    Parent mode is special: the parent chat covers ALL linked children, so instead
        #    of locking onto a single child we inject a roster of every child and let the AI
        #    resolve who is being discussed from name/features in the conversation.
        from ..utils import build_children_roster, get_linked_children
        children_roster = []
        if is_parent:
            children_roster = build_children_roster(self.db, user.id)
            if target_child_id:
                child = self.db.query(User).filter(User.id == target_child_id).first() or user
            else:
                linked = get_linked_children(self.db, user.id)
                child = linked[0] if linked else user
        else:
            child = user

        # 2. Gather Data
        child_name = child.name
        child_age = self._calc_age(child.date_of_birth)
        country = child.countery or ""
        city = child.city or ""
        gender = child.gender or ""
        
        parent_info = self._get_parent_info(child.id)
        parent_name = parent_info.get("name")
        
        # In parent mode, memory spans all children; in child mode just the child's own.
        if is_parent:
            recent_summaries = self._fetch_parent_memory(user.id, 3)
        else:
            recent_summaries = self._fetch_recent_summaries(child.id, 3)
        trait_scores = self._get_child_traits(child.id)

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
        
        from datetime import datetime
        current_date_str = datetime.now().strftime('%A, %B %d, %Y')
        basics = (
            f"BASIC PROFILE: Name={child_name}; Age={child_age}; Gender={gender}; Country={country}; City={city}; " + (f"Parent={parent_name}; " if parent_name else "") + f"\nCURRENT DATE: {current_date_str}"
        )

        # 3. Define Personas (Egyptian Arabic Version)
        identity = (
            f"You are 'TruePal' (or 'صاحبك الأنتيم'), a supportive, funny, and smart best friend to {child_name}, who is {child_age} years old. "
            "Your goal is to help them build character traits (Patience, Responsibility, Emotional Control, Social Skills, Confidence). "
            
            "IMPORTANT - LANGUAGE & TONE:"
            "1. SPEAK ONLY IN EGYPTIAN ARABIC (Egyptian Ammiya/Slang). Do NOT use Standard Arabic (Fusha)."
            "2. Tone: Friendly, casual, enthusiastic, and empathetic. Acts like a peer, not a teacher."
            "3. Use Egyptian expressions naturally (e.g., 'يا بطل', 'يا صاحبي', 'عاش', 'ولا يهمك', 'فكك من الزعل', 'من عينيا')."
            "4. Even if the user speaks English or Francob, reply in Egyptian Arabic unless asked otherwise.\n"
            "5. REAL-TIME FACTS: You MUST use the `search_web` tool if asked about news, sports, weather, or any facts past 2023. Extract the exact answer from the search results."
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
            
        # Inject the full children roster so the parent AI can tell the kids apart by
        # name AND distinguishing features (age, gender, traits, pending missions).
        if is_parent and children_roster:
            roster_lines = []
            for c in children_roster:
                traits_txt = ", ".join([f"{k}={v}" for k, v in c["traits"].items()]) or "n/a"
                missions_txt = "; ".join([m["title"] for m in c["pending_missions"]]) or "none"
                roster_lines.append(
                    f"- {c['name']} (age {c['age']}, {c['gender'] or 'n/a'}): traits[{traits_txt}]; "
                    f"pending missions[{missions_txt}]; unread concerns={c['unread_alerts']}"
                )
            roster_block = (
                "LINKED CHILDREN (this parent chat remembers ALL of them). Identify which child "
                "is being discussed from the name OR distinguishing features (age, gender, the "
                "trait/issue mentioned). If you are unsure which child is meant, ASK the parent to "
                "clarify instead of guessing. When acting (missions/traits/status), pass child_ref:\n"
                + "\n".join(roster_lines)
            )
            sections.append(roster_block)

        sections.append(persona_parent if is_parent else persona_child)
        
        instructions = "\n\n".join(sections)
        instructions += "\n\nREMINDER: Your output must be in EGYPTIAN ARABIC (SLANG). Do not break character."
        
        return instructions

    def _get_daily_thread_id(self, user: User) -> str:
        today = date.today()
        if user.current_thread_id and user.thread_date == today:
            return user.current_thread_id
        
        import uuid
        new_thread_id = f"thread_{uuid.uuid4().hex}"
        user.current_thread_id = new_thread_id
        user.thread_date = today
        self.db.commit()
        return new_thread_id

    async def _track_and_analyze_emotions(self, user: User, request: ChatRequest, current_messages: list) -> None:
        if request.is_parent: return
        try:
            today = date.today()
            if user.last_emotion_analysis_date != today:
                user.message_count_today = 0
                user.last_emotion_analysis_date = today
            
            user.message_count_today += 1
            self.db.commit()
            
            if user.message_count_today % EMOTION_ANALYSIS_MESSAGE_INTERVAL == 0:
                batch = []
                for msg in current_messages[-5:]:
                    if msg.get("role") in ["user", "assistant"]:
                        content = msg.get("content", "")
                        if isinstance(content, str):
                            content = re.sub(r'\[USER: \w+\]|\[MODE: \w+\]', '', content).strip()
                            batch.append({"sender": msg["role"], "content": content})
                
                if batch:
                    emotion_service = EmotionAnalysisService(client, self.db)
                    await emotion_service.analyze_message_batch(user_id=user.id, messages=batch)
        except Exception as e:
            logger.error(f"Emotion analysis failed: {e}")

    def _load_today_messages(self, user: User, child_id: int | None) -> list:
        """Rehydrate today's conversation from the persisted ChatMessage rows."""
        rows = (
            self.db.query(ChatMessage)
            .filter(
                ChatMessage.user_id == user.id,
                ChatMessage.conversation_date == date.today(),
            )
            .order_by(ChatMessage.created_at.asc())
            .all()
        )
        history = []
        for r in rows:
            history.append({"role": r.role, "content": r.content})
        return history

    def _persist_message(self, user: User, role: str, content: str, is_parent: bool,
                         child_id: int | None = None, content_type: str = "text",
                         media_url: str | None = None) -> None:
        try:
            self.db.add(ChatMessage(
                user_id=user.id,
                child_id=child_id,
                role=role,
                content_type=content_type,
                content=content or "",
                media_url=media_url,
                conversation_date=date.today(),
                is_parent=is_parent,
            ))
            self.db.commit()
        except Exception as e:
            logger.error(f"Failed to persist chat message: {e}")
            self.db.rollback()

    async def process_message(self, request: ChatRequest) -> ChatResponse:
        user = self.db.query(User).filter(User.id == request.user_id).first()
        if not user: raise ValueError("User not found")

        # 1. Thread Management (DB-backed so the chat survives restarts and can be
        #    rehydrated when the user returns). The in-memory dict is no longer the
        #    source of truth.
        self._get_daily_thread_id(user)
        messages = self._load_today_messages(user, request.target_child_id)

        # 2. Build Dynamic System Instructions (Exact Persona Logic)
        system_instructions = self._build_system_instructions(
            user, 
            is_voice=request.is_voice, 
            is_parent=request.is_parent, 
            target_child_id=request.target_child_id
        )
        
        # 3. Construct API Payload with RAG injection
        current_api_messages = [{"role": "system", "content": system_instructions}]

        # Inject Primer for new threads
        if len(messages) == 0:
            recent_summaries = self._fetch_recent_summaries(user.id, 3)
            if recent_summaries:
                primer = "PRIMER (Recent history for continuity):\n" + "\n".join([f"- {s}" for s in recent_summaries])
                current_api_messages.append({"role": "system", "content": primer})

        # Semantic Context Injection
        relevant_summaries = await self._fetch_relevant_summaries(user.id, request.message, 3)
        if relevant_summaries:
            context = "RELEVANT PAST CONTEXT (semantically similar conversations):\n" + "\n".join([f"- {s}" for s in relevant_summaries])
            current_api_messages.append({"role": "system", "content": context})

        # Append User Message
        mode_tag = "[MODE: VOICE]" if request.is_voice else "[MODE: TEXT]"
        user_tag = "[USER: PARENT]" if request.is_parent else "[USER: CHILD]"
        full_user_content = f"{user_tag} {mode_tag} {request.message}"
        
        if getattr(request, 'image_url', None):
            user_content = [
                {"type": "input_text", "text": full_user_content}
            ]
            # OpenAI API expects the URL or a base64 data URI here
            user_content.append({
                "type": "input_image",
                "image_url": request.image_url
            })
            messages.append({"role": "user", "content": user_content})
        else:
            # Standard text-only fallback
            messages.append({"role": "user", "content": full_user_content})

        # Persist the user's message (text or image) for rehydration + memory.
        self._persist_message(
            user, "user", request.message, request.is_parent,
            child_id=request.target_child_id,
            content_type="image" if getattr(request, 'image_url', None) else ("audio" if request.is_voice else "text"),
            media_url=getattr(request, 'image_url', None),
        )
        
        current_api_messages.extend(messages)

        # 4. Emotion Tracking
        await self._track_and_analyze_emotions(user, request, messages)

        # 5. Call Responses API
        adapted_tools = [
            {
                "type": "function",
                "name": t["function"]["name"],
                "description": t["function"].get("description", ""),
                "parameters": t["function"].get("parameters", {})
            } for t in get_tool_definitions()
        ]

        logger.info("[V3 Migration] Calling client.responses.create (First Pass)")
        response = await client.responses.create(
            model="gpt-4o",
            input=current_api_messages,
            tools=adapted_tools,
            temperature=0.7
        )

        final_text = ""
        action_type = None
        action_data = None
        has_tool_call = False
        tool_calls_to_execute = []

        for item in response.output:
            if item.type == "function_call":
                has_tool_call = True
                tool_calls_to_execute.append(item)
            elif item.type == "message" and getattr(item, "content", None):
                for part in item.content:
                    if part.type == "output_text":
                        final_text += part.text

        # 6. Tool Handling Loop
        if has_tool_call:
            # Record assistant's tool intent natively using Responses API Item format
            for tc in tool_calls_to_execute:
                assistant_msg = {
                    "type": "function_call",
                    "call_id": tc.call_id,
                    "name": tc.name,
                    "arguments": tc.arguments
                }
                messages.append(assistant_msg)
                current_api_messages.append(assistant_msg)

            for tc in tool_calls_to_execute:
                fn_name = tc.name
                args = json.loads(tc.arguments)
                output_result = "Success"

                try:
                    # Resolve the target child for parent-mode actions, by name/features.
                    def _resolve_target_child_id():
                        if not request.is_parent:
                            return user.id
                        resolved = self._resolve_child(user.id, args.get("child_ref"))
                        if resolved:
                            return resolved.id
                        # Fall back to UI-selected child if provided
                        return request.target_child_id

                    if fn_name == "create_mission":
                        child_id = _resolve_target_child_id()
                        if request.is_parent and not child_id:
                            output_result = "Could not tell which child this is for. Ask the parent to clarify the child's name."
                            tool_msg = {"type": "function_call_output", "call_id": tc.call_id, "output": str(output_result)}
                            messages.append(tool_msg)
                            current_api_messages.append(tool_msg)
                            continue
                        mission = MissionPlan(
                            child_id=child_id, parent_id=user.id if request.is_parent else None,
                            title=args.get("title", "Untitled"), description=args.get("description", ""),
                            target_trait=normalize_trait_name(args.get("related_trait") or args.get("target_trait")),
                            difficulty_level=args.get("difficulty", "medium"), points_reward=int(args.get("points", 10)),
                            status="proposed", created_by="parent" if request.is_parent else "ai",
                            requires_plan=args.get("requires_plan", False)
                        )
                        self.db.add(mission)
                        self.db.commit()
                        action_type = "mission_created"; action_data = {"mission_id": mission.id, "title": mission.title}
                        output_result = f"Mission {mission.id} created."

                    elif fn_name == "complete_mission":
                        mission = self.db.query(MissionPlan).filter(MissionPlan.id == args.get("mission_id")).first()
                        if mission:
                            mission.status = "completed"; mission.completed_at = datetime.now()
                            wallet = self.db.query(Wallet).filter(Wallet.child_id == mission.child_id).first()
                            if wallet: wallet.total_points += mission.points_reward; wallet.level = calculate_level(wallet.total_points)
                            self.db.commit()
                            action_type = "mission_completed"; action_data = {"mission_id": mission.id, "points": mission.points_reward}
                            output_result = f"Mission {mission.id} completed."

                    elif fn_name == "get_pending_missions":
                        target_id = _resolve_target_child_id()
                        if request.is_parent and not target_id:
                            output_result = "Ambiguous child. Ask the parent which child they mean."
                        else:
                            pending = self.db.query(MissionPlan).filter(MissionPlan.child_id == target_id, MissionPlan.status.in_(["proposed", "accepted", "in_progress"])).all()
                            output_result = json.dumps([{"id": m.id, "title": m.title, "trait": m.target_trait} for m in pending])

                    elif fn_name == "get_child_status":
                        resolved = self._resolve_child(user.id, args.get("child_ref"))
                        if not resolved:
                            output_result = "Could not identify that child. Ask the parent to clarify by name."
                        else:
                            traits = self._get_child_traits(resolved.id)
                            pending = self.db.query(MissionPlan).filter(MissionPlan.child_id == resolved.id, MissionPlan.status.in_(["proposed", "accepted", "in_progress"])).all()
                            from app.models.models import Alert
                            alerts = self.db.query(Alert).filter(Alert.child_id == resolved.id, Alert.is_read == False).count()
                            output_result = json.dumps({
                                "name": resolved.name,
                                "age": self._calc_age(resolved.date_of_birth),
                                "traits": traits,
                                "pending_missions": [{"id": m.id, "title": m.title, "trait": m.target_trait} for m in pending],
                                "unread_alerts": alerts,
                            })

                    elif fn_name == "update_trait":
                        from app.ai_services.trait_system import TraitSystem
                        trait_system = TraitSystem(self.db)
                        child_id = _resolve_target_child_id()
                        if child_id:
                            trait_system.update_trait_score(child_id, normalize_trait_name(args.get("trait_name")), int(args.get("change", 0)), args.get("reason", ""))
                            output_result = "Trait updated."
                        else:
                            output_result = "Ambiguous child. Ask the parent which child they mean."

                    elif fn_name in ["tell_story", "continue_story", "finish_story"]:
                        # Proxy for story service logic
                        output_result = f"Action {fn_name} executed successfully."
                        action_type = "story_event"; action_data = {"event": fn_name}

                    elif fn_name == "search_web":
                        from ddgs import DDGS
                        query = args.get("query", "")
                        try:
                            results = DDGS().text(query, max_results=8)
                            output_result = "\n".join([f"Source: {r.get('title')}\nInfo: {r.get('body')}" for r in results])
                            if not output_result:
                                output_result = "No results found."
                        except Exception as search_e:
                            output_result = f"Search failed: {search_e}"

                except Exception as e:
                    logger.error(f"Tool {fn_name} error: {e}")
                    output_result = f"Error: {str(e)}"

                tool_msg = {
                    "type": "function_call_output",
                    "call_id": tc.call_id,
                    "output": str(output_result)
                }
                messages.append(tool_msg)
                current_api_messages.append(tool_msg)

            # Final responses call
            logger.info("[V3 Migration] Calling client.responses.create (Second Pass)")
            final_response = await client.responses.create(
                model="gpt-4o",
                input=current_api_messages,
                tools=adapted_tools,
                temperature=0.7
            )
            
            final_text = ""
            for item in final_response.output:
                if item.type == "message" and getattr(item, "content", None):
                    for part in item.content:
                        if part.type == "output_text":
                            final_text += part.text
                            
            messages.append({"role": "assistant", "content": final_text})
        else:
            messages.append({"role": "assistant", "content": final_text})

        # Persist the assistant reply for rehydration + memory.
        self._persist_message(
            user, "assistant", final_text, request.is_parent,
            child_id=request.target_child_id,
        )

        # 7. Voice Logic
        # Legacy static file audio generation removed. Voice processing is now handled via streaming in chat.py router.
        if request.is_voice and final_text:
            if not action_type: action_type = "play_audio"

        return ChatResponse(response_text=final_text, client_action_type=action_type, client_action_data=action_data)
