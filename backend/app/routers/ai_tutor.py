
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from .auth import get_current_student
from ..services.ai_service import ask_ai_tutor


router = APIRouter(
    prefix="/ai-tutor",
    tags=["AI Tutor"]
)


class ChatRequest(BaseModel):
    provider: str = Field(default="gemini")
    message: str = Field(min_length=1, max_length=10000)
    history: list[dict] = Field(default_factory=list)


class ChatResponse(BaseModel):
    provider: str
    model: str
    question: str
    answer: str


@router.post("/chat", response_model=ChatResponse)
def chat_with_ai(
    data: ChatRequest,
    student: dict = Depends(get_current_student)
):
    # Only student accounts can access the AI Tutor.
    if student.get("role") != "student":
        raise HTTPException(
            status_code=403,
            detail="Only student accounts can use the AI Tutor."
        )

    if data.provider.strip().lower() != "gemini":
        raise HTTPException(
            status_code=400,
            detail="Only Gemini is currently enabled."
        )

    try:
        result = ask_ai_tutor(
            provider="gemini",
            message=data.message.strip(),
            history=data.history
        )

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        # Print the actual provider error in the backend terminal.
        print("\n========== GEMINI API ERROR ==========")
        print(repr(error))
        print("======================================\n")

        error_text = str(error).lower()

        if "api_key_invalid" in error_text or "api key not valid" in error_text:
            detail = "Gemini API key is invalid. Check backend/.env."

        elif "resource_exhausted" in error_text or "quota" in error_text:
            detail = "Gemini quota exceeded. Check your free-tier limits."

        elif "not_found" in error_text or "not found" in error_text:
            detail = "Gemini model not found. Check GEMINI_MODEL in backend/.env."

        else:
            detail = "Gemini request failed. Check the backend terminal for the exact error."

        raise HTTPException(
            status_code=502,
            detail=detail
        )
