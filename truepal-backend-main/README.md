# TruePal Backend - AI-Powered Child Development Platform

## Overview

TruePal is an intelligent backend system for child development and emotional support. It combines parent monitoring, AI-driven conversations with children, gamified missions, trait tracking, and interactive storytelling to foster emotional intelligence and behavioral growth.

The system operates in two modes:
- **Parent Mode**: Analytics, mission creation, emotional monitoring, and child tracking
- **Child Mode**: Interactive conversations, missions, trait development, story-based learning, and gamified rewards

## Key Features

### 🎯 Mission System
- **Proposed Missions**: Parents or children propose behavioral/trait-based missions
- **AI Negotiation**: If children object, AI offers alternatives and counter-proposals
- **Trait Targeting**: Missions align with 5 core traits (Patience, Responsibility, Emotional Control, Social Skills, Confidence)
- **Rewards**: Points, levels, and streak tracking for completed missions

### 📖 Interactive Stories
- **Context-Based Stories**: AI tells short, interactive stories that pause for questions
- **Three Story Types**:
  - Trait Building (develop specific traits)
  - Problem Solving (handle real-world challenges)
  - Emotion Management (cope with difficult feelings)
- **Natural Progression**: Story advances only after child responds, not dumped all at once

### 📊 Trait Tracking
- 5 Core Traits: Patience, Responsibility, Emotional Control, Social Skills, Confidence
- Automatic Updates: AI observes behaviors in chat and updates trait scores
- Parent Feedback: Parents report behaviors which update child traits
- Analytics: Visual trait progress for both parent and child

### 💬 Dual Chat Interface
- **AI-Powered Conversations**: OpenAI Assistants API drives natural interactions
- **Automatic Mission Handling**: AI brings up pending missions, presents alternatives, marks completions
- **Emotion Detection**: System detects emotional patterns every 5 messages
- **Smart Context**: Different conversation styles for parent vs. child mode

### 📈 Parent Analytics
- Emotion trends over time
- Behavioral alerts based on risk levels
- Child progress on missions and traits
- Completed missions history with insights

### 🎮 Gamification
- **Wallet System**: Points, levels, streak days
- **Level Progression**: Levels increase with accumulated points
- **Streak Tracking**: Maintains consecutive activity days with smart reset logic
- **Achievements**: Special badges earned through milestones

### 🔐 Secure Authentication
- JWT-based authentication
- Role-based access control (Parent/Child)
- Parent-child relationships management
- Two-way verification for linked accounts

---

## Setup & Installation

### Prerequisites
- Python 3.10 or higher
- pip (Python package manager)
- Git
- OpenAI API key with Assistants API access

### Step 1: Clone & Navigate

```bash
cd "C:\Users\User\Desktop\AI\fifth semsester\TruePal\App\backend"
```

### Step 2: Create Virtual Environment

**On Windows (PowerShell):**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**On Windows (Command Prompt):**
```cmd
python -m venv .venv
.venv\Scripts\activate.bat
```

**On macOS/Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
```

You should see `(.venv)` in your terminal prompt when activated.

### Step 3: Install Dependencies

```bash
pip install -r requirements.txt
```

This installs:
- FastAPI (web framework)
- Uvicorn (ASGI server)
- SQLAlchemy (database ORM)
- OpenAI (API client)
- ChromaDB (vector database for semantic search)
- Pydantic (data validation)
- And other supporting libraries

### Step 4: Configure Environment

Create a `.env` file in the backend directory:

```
OPENAI_API_KEY=sk-your-api-key-here
OPENAI_ASSISTANT_ID=asst_your-assistant-id-here
DATABASE_URL=sqlite:///./truepal.db
SECRET_KEY=your-secret-key-for-jwt
```

**Getting these values:**
- `OPENAI_API_KEY`: From OpenAI dashboard (API keys)
- `OPENAI_ASSISTANT_ID`: Create an Assistant in OpenAI, copy its ID
- `SECRET_KEY`: Generate a random string (e.g., `openssl rand -hex 32`)

### Step 5: Run the Server

```bash
uvicorn app.main:app --reload
```

The server will start at `http://127.0.0.1:8000`

**What `--reload` does:** Automatically restarts the server when you save file changes (development only)

### Verify Installation

Visit `http://127.0.0.1:8000/docs` in your browser. You should see the interactive API documentation with all available endpoints.

---

## Architecture & How It Works

### System Components

```
┌─────────────────────────────────────────────────────┐
│          FastAPI Application (app/main.py)          │
└─────────────────────────────────────────────────────┘
              ↓              ↓              ↓
        ┌──────────┐  ┌────────────┐  ┌──────────┐
        │ Routers  │  │   Models   │  │ Services │
        └──────────┘  └────────────┘  └──────────┘
              ↓              ↓              ↓
        • Chat            • User          • AI Core
        • Analytics       • MissionPlan   • Story Gen
        • Planning        • TraitScore    • Emotion
        • Stories         • Wallet        • Traits
        • Rewards         • EmotionLog
        • Auth            • StorySession
        • Traits
```

### Data Flow

#### 1. Chat Message Flow
```
User sends message
    ↓
Chat Router receives message
    ↓
AI Core processes (calls OpenAI Assistants API)
    ↓
OpenAI returns response + tool calls (if any)
    ↓
Tool handlers execute (create_mission, complete_mission, update_trait, etc.)
    ↓
Database updated
    ↓
Response returned to user
```

#### 2. Mission Workflow
```
Parent/Child proposes mission (via chat or API)
    ↓
AI analyzes mission (difficulty, points, trait)
    ↓
Mission created in "proposed" status
    ↓
Child sees mission in next chat
    ↓
Child accepts or objects
    ├─ If accepts → Status: "accepted" → becomes active
    └─ If objects → AI handles objection → offers alternatives
    ↓
Child works on mission (in chat)
    ↓
Child mentions completion in chat
    ↓
AI calls complete_mission tool
    ↓
Points awarded, wallet updated, streak maintained
```

#### 3. Trait Detection & Update
```
Every message in child chat
    ↓
Every 5 messages → Emotion Analysis Service runs
    ↓
System detects emotions, intensity, risk level
    ↓
Logs emotion to EmotionLog
    ↓
During conversation, AI observes behaviors
    ↓
AI calls update_trait tool when it sees:
    - Patience: waited turn, didn't interrupt
    - Responsibility: completed task, helped someone
    - Emotional Control: managed feelings well
    - Social Skills: shared, listened, empathized
    - Confidence: tried something new, spoke up
    ↓
Trait scores updated in database
    ↓
Parents see updated trait analytics
```

#### 4. Story Progression
```
AI detects child needs help (low trait, emotion, problem)
    ↓
AI calls tell_story tool with story_type
    ↓
StoryGenerationService generates story (2-4 sentences per segment)
    ↓
Story is stored with segments separated by [PAUSE]
    ↓
AI delivers opening segment + question to child
    ↓
Child responds
    ↓
AI calls continue_story tool
    ↓
AI delivers next segment based on response
    ↓
(repeat until last segment)
    ↓
AI calls finish_story tool
    ↓
Story marked as completed in database
```

### Key Services

#### AI Core Service (`app/ai_services/ai_core.py`)
- Manages OpenAI Assistants API interactions
- Handles tool execution (create_mission, update_trait, etc.)
- Maintains conversation history
- Routes between parent and child modes

#### Story Generation Service (`app/ai_services/story_generator.py`)
- Generates interactive stories via OpenAI
- Manages story segments and questions
- Tracks story progress per session
- Parses story structure (segments, pauses, questions)

#### Emotion Analyzer Service (`app/ai_services/emotion_analyzer.py`)
- Analyzes emotional patterns every 5 messages
- Detects risk levels (low/medium/high)
- Tracks emotion trends
- Identifies emotional triggers

#### Trait System (`app/ai_services/trait_system.py`)
- Manages 5 core traits per child
- Initializes traits on first login
- Provides trait scoring endpoints
- Prevents parent trait initialization

#### Objection Handler (`app/ai_services/objection_handler.py`)
- Handles child refusals to missions
- Generates alternative mission proposals
- Tracks objection counts
- Implements negotiation strategies

### Database Models

**Core Models:**
- `User`: Parent and child accounts with roles
- `ParentChildLink`: Relationship between parent and child
- `MissionPlan`: Trait-based missions with status tracking
- `TraitScore`: Child's scores for 5 core traits
- `EmotionLog`: Detected emotions with intensity/confidence
- `StorySession`: Interactive story progress
- `Wallet`: Child's points, level, streak
- `ParentChildRequest`: Link approval flow

---

## Project Structure

```
backend/
├── app/
│   ├── main.py                 # FastAPI app setup & router registration
│   ├── database.py             # SQLAlchemy configuration
│   ├── dependencies.py         # JWT, current user, DB session
│   ├── utils.py                # Helper functions
│   ├── security.py             # Password hashing, JWT tokens
│   │
│   ├── models/
│   │   └── models.py           # SQLAlchemy ORM models
│   │
│   ├── schemas/
│   │   ├── schemas.py          # Pydantic request/response models
│   │   └── chat_schema.py      # Chat-specific schemas
│   │
│   ├── routers/                # FastAPI routers (endpoints)
│   │   ├── auth.py             # Login, register, token
│   │   ├── chat.py             # Chat messages & history
│   │   ├── planning.py         # Missions (propose, respond, track)
│   │   ├── stories.py          # Story history & active
│   │   ├── analytics.py        # Parent analytics & alerts
│   │   ├── rewards.py          # Wallet, level, points
│   │   ├── traits.py           # Trait scores & updates
│   │   └── relationships.py    # Parent-child linking
│   │
│   └── ai_services/            # Core AI/ML logic
│       ├── ai_core.py          # OpenAI Assistants integration
│       ├── tools.py            # AI tool definitions
│       ├── story_generator.py  # Story generation & tracking
│       ├── emotion_analyzer.py # Emotion detection
│       ├── trait_system.py     # Trait initialization & scoring
│       ├── objection_handler.py # Mission negotiation
│       ├── conversation_vectorizer.py
│       ├── thread_manager.py
│       └── voice_adapter.py
│
├── requirements.txt            # Python dependencies
├── .env                        # Environment variables (create this)
├── .gitignore                  # Git ignore patterns
├── truepal.db                  # SQLite database (auto-created)
└── README.md                   # This file
```

---

## API Endpoints Overview

### Authentication
- `POST /auth/register` - Create new account
- `POST /auth/login` - Login & get JWT token

### Chat
- `POST /chat/message` - Send message to AI
- `GET /chat/history` - Get past conversations

### Missions (Planning)
- `POST /planning/propose-mission` - Create new mission
- `GET /planning/active-missions` - Get active missions
- `GET /planning/completed-missions` - Get finished missions
- `POST /planning/{mission_id}/respond` - Accept/reject mission

### Stories
- `GET /stories/history` - Get completed stories
- `GET /stories/active` - Get in-progress stories

### Traits
- `GET /traits` - Get child's trait scores
- `PUT /traits/{trait_id}` - Update trait (AI or parent)

### Analytics (Parent only)
- `GET /analytics/emotions` - Emotion trends
- `GET /analytics/alerts` - Behavioral alerts
- `GET /analytics/missions` - Mission analytics

### Rewards
- `GET /rewards` - Get child's wallet & level
- `GET /rewards/wallet` - Detailed wallet info

### Relationships
- `POST /relationships/request` - Request parent-child link
- `PUT /relationships/{request_id}/approve` - Approve link

See `/docs` for interactive API documentation.

---

## Common Tasks

### Add a New AI Tool

1. Define tool in `app/ai_services/tools.py` (add to `get_tool_definitions()`)
2. Implement handler in `app/ai_services/ai_core.py` (add `elif fn_name == "tool_name"`)
3. Run `python update_assistant_tools.py` to register with OpenAI

### Add a New Endpoint

1. Create router file in `app/routers/` (e.g., `new_feature.py`)
2. Define routes with appropriate dependencies
3. Import and register in `app/main.py`: `app.include_router(new_feature.router)`

### Modify Story Generation

Edit `app/ai_services/story_generator.py`:
- Change story prompt in `_generate_story_with_ai()`
- Modify segment parsing in `_parse_story_content()`
- Add new story types in handlers

### Check Database

Open SQLite browser or query via Python:
```python
from app.database import SessionLocal
from app.models.models import User, MissionPlan

db = SessionLocal()
users = db.query(User).all()
missions = db.query(MissionPlan).all()
```

---

## Troubleshooting

### Port Already in Use
```bash
# Use different port
uvicorn app.main:app --reload --port 8001
```

### ModuleNotFoundError
```bash
# Ensure venv is activated
# Then reinstall requirements
pip install -r requirements.txt
```

### OpenAI API Errors
- Check `.env` file has valid `OPENAI_API_KEY`
- Verify assistant ID matches in `OPENAI_ASSISTANT_ID`
- Ensure API key has Assistants API access

### Database Locked
```bash
# Remove old database
rm truepal.db
# Restart server (will recreate)
uvicorn app.main:app --reload
```

### JWT Token Expired
- Frontend should handle token refresh
- Login again to get new token

---

## Development Tips

### Enable Debug Logging
```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

### Test API Endpoint
```bash
curl -X GET http://127.0.0.1:8000/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Interactive Docs
- Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

### Run Specific Tests
```bash
# If tests exist
pytest tests/test_auth.py
```

---

## Deployment

For production:

1. Set `--reload` OFF
2. Use production server (Gunicorn + Uvicorn)
3. Set up database backups
4. Enable HTTPS/SSL
5. Use environment-specific `.env` files
6. Set up logging to external service
7. Enable rate limiting on public endpoints
8. Add API key authentication for external integrations

Example production command:
```bash
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

---

## Support & Contribution

For issues or contributions, refer to the project documentation and code comments throughout the codebase.

Happy developing! 🚀
