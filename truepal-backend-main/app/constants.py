"""
Application-wide constants and configuration values.

Centralizes magic numbers and configuration to make them easy to tune and maintain.
"""

# ========== EMOTION ANALYSIS ==========
EMOTION_ANALYSIS_MESSAGE_INTERVAL = 5  # Trigger emotion analysis every N messages
EMOTION_HIGH_RISK_THRESHOLD = 70  # Risk level above which to create alerts

# ========== GAMIFICATION ==========
POINTS_PER_LEVEL = 100  # Points needed for each level up
DEFAULT_MISSION_POINTS = 10  # Default points for simple missions

# Mission difficulty point rewards
MISSION_POINTS_BY_DIFFICULTY = {
    "easy": 10,
    "medium": 20,
    "hard": 35
}

# Trait boost when completing missions
TRAIT_BOOST_BY_DIFFICULTY = {
    "easy": 3,
    "medium": 5,
    "hard": 8
}

# ========== TRAIT SYSTEM ==========
DEFAULT_TRAIT_SCORE = 50  # Starting score for all traits (0-100 scale)
MAX_TRAIT_CHANGE_PER_INTERACTION = 3  # Maximum trait change in single interaction
MAX_TRAIT_HISTORY_LENGTH = 30  # Number of historical trait scores to keep

# Core trait names (must match database values)
CORE_TRAITS = [
    "Patience",
    "Responsibility",
    "Emotional Control",
    "Social Skills",
    "Confidence",
]

# ========== VECTOR DATABASE ==========
VECTORDB_COLLECTION_NAME = "conversations"
VECTORDB_SIMILARITY_METRIC = "cosine"
RELEVANT_SUMMARIES_COUNT = 3  # Number of past conversations to inject as context

# ========== THREAD MANAGEMENT ==========
DAILY_SUMMARIZATION_HOUR = 0  # Midnight (0-23)
MESSAGE_PRIMER_COUNT = 3  # Number of recent summaries to inject in new threads

# ========== PARENT FEEDBACK ==========
POSITIVE_FEEDBACK_TRAIT_BOOST = 2  # Trait increase for positive parent feedback
NEGATIVE_FEEDBACK_TRAIT_PENALTY = -1  # Trait decrease for negative parent feedback

# ========== STORY SYSTEM ==========
STORY_SEGMENT_MAX_LENGTH = 500  # Maximum characters per story segment
STORY_TRAIT_BOOST_ON_COMPLETION = 4  # Trait boost when story completed successfully
