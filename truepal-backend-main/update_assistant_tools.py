"""
Script to update the OpenAI Assistant with the latest tool definitions.
Run this whenever you modify tools.py
"""
import os
from dotenv import load_dotenv
from openai import OpenAI
from app.ai_services.tools import get_tool_definitions

load_dotenv()

ASSISTANT_ID = os.getenv("OPENAI_ASSISTANT_ID")
API_KEY = os.getenv("OPENAI_API_KEY")

if not ASSISTANT_ID or not API_KEY:
    print("❌ Error: OPENAI_ASSISTANT_ID or OPENAI_API_KEY not found in environment")
    exit(1)

client = OpenAI(api_key=API_KEY)

# Get the current tool definitions
tools = get_tool_definitions()

print(f"📝 Updating Assistant {ASSISTANT_ID} with {len(tools)} tools:")
for tool in tools:
    print(f"  - {tool['function']['name']}")

# Update the assistant
try:
    assistant = client.beta.assistants.update(
        assistant_id=ASSISTANT_ID,
        tools=tools
    )
    print(f"\n✅ Assistant updated successfully!")
    print(f"   Name: {assistant.name}")
    print(f"   Model: {assistant.model}")
    print(f"   Tools: {len(assistant.tools)}")
except Exception as e:
    print(f"\n❌ Failed to update assistant: {e}")
    exit(1)
