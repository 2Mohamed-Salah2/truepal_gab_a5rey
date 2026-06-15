"""
Tool definitions for the TruePal AI Assistant.

Provides JSON schemas for Assistant tools so they can be
registered/configured externally (OpenAI Assistants or similar).
"""
from typing import List, Dict, Any


def get_tool_definitions() -> List[Dict[str, Any]]:
    """
    Return tool definition(s) used by the assistant.
    
    Tools can be added here as needed.
    """
    return [
        {
            "type": "function",
            "function": {
                "name": "create_mission",
                "description": "Create a new mission/goal for a child when parent requests or when naturally emerging from conversation. Use when parent says 'work on X' or 'help with Y', or when child expresses interest in a challenge. In PARENT mode you MUST identify which child via child_ref (the child's name or a distinguishing feature being discussed).",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "title": {
                            "type": "string",
                            "description": "Short, engaging mission title (e.g., 'Homework Hero Challenge', 'Patience Practice')"
                        },
                        "description": {
                            "type": "string",
                            "description": "Clear description of what needs to be done"
                        },
                        "related_trait": {
                            "type": "string",
                            "enum": ["patience", "responsibility", "emotional_control", "social_skills", "confidence"],
                            "description": "Which core trait this mission develops"
                        },
                        "points": {
                            "type": "integer",
                            "description": "Points to award (10-50 based on difficulty)"
                        },
                        "difficulty": {
                            "type": "string",
                            "enum": ["easy", "medium", "hard"],
                            "description": "Mission difficulty level"
                        },
                        "child_ref": {
                            "type": "string",
                            "description": "PARENT mode only: the name or distinguishing feature of the child this mission is for (e.g., 'Ahmed', 'the younger one working on patience'). Omit in child mode."
                        }
                    },
                    "required": ["title", "description", "related_trait", "points", "difficulty"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "complete_mission",
                "description": "Mark a mission as completed when the child confirms they finished it in conversation. Awards points and updates traits automatically.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "mission_id": {
                            "type": "integer",
                            "description": "The ID of the mission to mark as complete"
                        }
                    },
                    "required": ["mission_id"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "get_pending_missions",
                "description": "Retrieve all incomplete missions. In child mode returns the child's own missions. In PARENT mode, pass child_ref (name or distinguishing feature) to get a specific child's missions.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "child_ref": {
                            "type": "string",
                            "description": "PARENT mode only: the name or distinguishing feature of the child whose missions to retrieve."
                        }
                    },
                    "required": []
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "record_objection",
                "description": "Record when child objects to a mission. Increments objection count and logs the reason.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "mission_id": {
                            "type": "integer",
                            "description": "The ID of the mission being objected to"
                        },
                        "objection_reason": {
                            "type": "string",
                            "description": "Why the child is objecting (e.g., 'too hard', 'too long', 'not interested')"
                        }
                    },
                    "required": ["mission_id", "objection_reason"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "update_trait",
                "description": "Update a child's trait score based on observed behavior in conversation. Use this when you notice positive or negative trait behaviors. Examples: +2 for showing patience, -1 for interrupting, +3 for completing responsibility task, +1 for managing emotions well. In PARENT mode, pass child_ref to identify which child.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "trait_name": {
                            "type": "string",
                            "enum": ["patience", "responsibility", "emotional_control", "social_skills", "confidence"],
                            "description": "Which trait to update"
                        },
                        "change": {
                            "type": "integer",
                            "description": "Score change from -3 to +3 (negative for decline, positive for improvement)"
                        },
                        "reason": {
                            "type": "string",
                            "description": "Brief explanation of why the trait is being updated"
                        },
                        "child_ref": {
                            "type": "string",
                            "description": "PARENT mode only: the name or distinguishing feature of the child whose trait to update."
                        }
                    },
                    "required": ["trait_name", "change", "reason"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "tell_story",
                "description": "Start an interactive educational story during the conversation to teach life skills or address emotional/behavioral challenges. This begins the story and returns ONLY the opening segment with a question. Do NOT tell the entire story - let the child respond, then use continue_story to advance.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "story_type": {
                            "type": "string",
                            "enum": ["trait_building", "problem_solving", "emotion_management"],
                            "description": "Type of story: trait_building (improve skills), problem_solving (handle specific issue), emotion_management (cope with feelings)"
                        },
                        "target_trait": {
                            "type": "string",
                            "enum": ["patience", "responsibility", "emotional_control", "social_skills", "confidence"],
                            "description": "For trait_building stories: which trait to focus on"
                        },
                        "target_problem": {
                            "type": "string",
                            "description": "For problem_solving stories: brief description of the problem (e.g., 'bullying at school', 'afraid of dark')"
                        },
                        "emotion_type": {
                            "type": "string",
                            "description": "For emotion_management stories: the emotion to address (e.g., 'anxiety', 'anger', 'sadness', 'fear')"
                        },
                        "story_context": {
                            "type": "string",
                            "description": "Brief context about why you're telling this story based on the conversation"
                        }
                    },
                    "required": ["story_type", "story_context"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "continue_story",
                "description": "Continue an active story by acknowledging the child's response and revealing the next segment. Use after the child responds to a story question. Returns the next part with a new question, or indicates if story is complete.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "story_id": {
                            "type": "integer",
                            "description": "The ID of the active story session to continue"
                        },
                        "child_response_summary": {
                            "type": "string",
                            "description": "Brief summary of what the child said in response to the previous question"
                        }
                    },
                    "required": ["story_id", "child_response_summary"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "finish_story",
                "description": "Mark a story as completed when it naturally ends. Use when you've delivered the final segment and the story arc is complete. This closes the story session.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "story_id": {
                            "type": "integer",
                            "description": "The ID of the story session to mark as completed"
                        }
                    },
                    "required": ["story_id"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "get_child_status",
                "description": "PARENT mode: get a snapshot (traits, pending missions, recent concerns) for a specific child identified by name or a distinguishing feature. Use this to ground answers about a particular child before responding.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "child_ref": {
                            "type": "string",
                            "description": "The name or distinguishing feature of the child (e.g., 'Sara', 'the one who struggles with confidence')."
                        }
                    },
                    "required": ["child_ref"]
                }
            }
        },
        {
            "type": "function",
            "function": {
                "name": "search_web",
                "description": "Search the internet for real-time information to answer the user's questions.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "query": {
                            "type": "string",
                            "description": "The search query to look up on the internet."
                        }
                    },
                    "required": ["query"]
                }
            }
        }
    ]

