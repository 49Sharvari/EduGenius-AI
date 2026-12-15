
import os
from pathlib import Path

from dotenv import load_dotenv
from google import genai


# Load backend/.env
ENV_PATH = Path(__file__).resolve().parents[2] / ".env"
load_dotenv(ENV_PATH, override=True)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.5-flash-lite"
)

gemini_client = (
    genai.Client(api_key=GEMINI_API_KEY)
    if GEMINI_API_KEY else None
)

SYSTEM_INSTRUCTION = """
You are EduGenius, a friendly and patient AI tutor.

Explain concepts in simple language.
Give step-by-step solutions.
Use examples wherever useful.
Encourage students to understand concepts.
Help with mathematics, science, programming,
and other academic subjects.
Adapt explanations to the student's learning level.
"""


def ask_ai_tutor(
    provider: str,
    message: str,
    history: list = None
) -> dict:

    provider = provider.strip().lower()
    message = message.strip()

    if not message:
        raise ValueError("Message cannot be empty.")

    if len(message) > 10000:
        raise ValueError("Message is too long.")

    if provider != "gemini":
        raise ValueError("Only Gemini is currently enabled.")

    if not gemini_client:
        raise ValueError("Gemini API key is missing.")

    # Prepare recent conversation context.
    conversation = []

    for item in (history or [])[-10:]:
        role = item.get("role")
        content = item.get("content")

        if role in ("user", "assistant") and content:
            speaker = "Student" if role == "user" else "Tutor"
            conversation.append(f"{speaker}: {content}")

    conversation.append(f"Student: {message}")

    prompt = "\n\n".join(conversation)

    # Use Google's Interactions API.
    interaction = gemini_client.interactions.create(
        model=GEMINI_MODEL,
        input=prompt,
        system_instruction=SYSTEM_INSTRUCTION,
        store=False
    )

    answer = interaction.output_text

    if not answer:
        raise ValueError("Gemini returned an empty response.")

    return {
        "provider": "gemini",
        "model": GEMINI_MODEL,
        "question": message,
        "answer": answer
    }
