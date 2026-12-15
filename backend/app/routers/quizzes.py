
import json
import random
import sqlite3

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..database import get_db_connection
from ..services.learning_engine import update_mastery
from ..services.gamification import (
    update_streak,
    check_and_award_badges
)
from .auth import get_current_student, get_current_admin


router = APIRouter(
    prefix="/quizzes",
    tags=["Adaptive Quizzes"]
)


# ==========================================
# REQUEST MODELS
# ==========================================

class AnswerSubmission(BaseModel):
    question_id: int
    selected_answer: str
    time_taken: int = Field(default=0, ge=0)


class AdminQuestionCreate(BaseModel):
    question_text: str = Field(min_length=5, max_length=1000)
    options: list[str] = Field(min_length=4, max_length=4)
    correct_answer: str = Field(min_length=1)
    explanation: str = Field(default="", max_length=2000)
    difficulty: str = Field(default="medium")
    topic_id: int = Field(gt=0)


# ==========================================
# STUDENT QUIZ APIs
# ==========================================

@router.get("/start/{topic_id}")
def start_quiz(
    topic_id: int,
    limit: int = 5,
    student: dict = Depends(get_current_student)
):
    if not 1 <= limit <= 20:
        raise HTTPException(
            status_code=400,
            detail="Quiz limit must be between 1 and 20"
        )

    connection = get_db_connection()

    try:
        topic = connection.execute(
            "SELECT * FROM topics WHERE id = ?",
            (topic_id,)
        ).fetchone()

        if topic is None:
            raise HTTPException(
                status_code=404,
                detail="Topic not found"
            )

        questions = connection.execute(
            """
            SELECT id, question_text, options, difficulty, topic_id
            FROM questions
            WHERE topic_id = ?
            """,
            (topic_id,)
        ).fetchall()

        if not questions:
            raise HTTPException(
                status_code=404,
                detail="No questions available for this topic"
            )

        selected_questions = random.sample(
            list(questions),
            min(limit, len(questions))
        )

        return {
            "topic": topic["name"],
            "total_questions": len(selected_questions),
            "questions": [
                {
                    "id": q["id"],
                    "question_text": q["question_text"],
                    "options": json.loads(q["options"]),
                    "difficulty": q["difficulty"]
                }
                for q in selected_questions
            ]
        }

    finally:
        connection.close()


@router.post("/answer")
def submit_answer(
    data: AnswerSubmission,
    student: dict = Depends(get_current_student)
):
    connection = get_db_connection()

    try:
        question = connection.execute(
            "SELECT * FROM questions WHERE id = ?",
            (data.question_id,)
        ).fetchone()

        if question is None:
            raise HTTPException(
                status_code=404,
                detail="Question not found"
            )

        selected_answer = data.selected_answer.strip()

        is_correct = (
            selected_answer.casefold()
            == question["correct_answer"].strip().casefold()
        )

        connection.execute(
            """
            INSERT INTO quiz_attempts
            (
                student_id,
                question_id,
                selected_answer,
                is_correct,
                time_taken
            )
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                student["id"],
                data.question_id,
                selected_answer,
                int(is_correct),
                data.time_taken
            )
        )

        mastery = connection.execute(
            """
            SELECT *
            FROM topic_mastery
            WHERE student_id = ? AND topic_id = ?
            """,
            (student["id"], question["topic_id"])
        ).fetchone()

        old_mastery = (
            mastery["mastery_probability"]
            if mastery else 0.10
        )

        new_mastery = update_mastery(
            old_mastery,
            is_correct
        )

        if mastery:
            connection.execute(
                """
                UPDATE topic_mastery
                SET mastery_probability = ?,
                    questions_attempted = questions_attempted + 1,
                    correct_answers = correct_answers + ?,
                    last_updated = CURRENT_TIMESTAMP
                WHERE student_id = ? AND topic_id = ?
                """,
                (
                    new_mastery,
                    int(is_correct),
                    student["id"],
                    question["topic_id"]
                )
            )
        else:
            connection.execute(
                """
                INSERT INTO topic_mastery
                (
                    student_id,
                    topic_id,
                    mastery_probability,
                    questions_attempted,
                    correct_answers
                )
                VALUES (?, ?, ?, 1, ?)
                """,
                (
                    student["id"],
                    question["topic_id"],
                    new_mastery,
                    int(is_correct)
                )
            )

        xp_earned = 10 if is_correct else 2

        connection.execute(
            """
            UPDATE students
            SET xp = xp + ?,
                level = CAST((xp + ?) / 100 AS INTEGER) + 1
            WHERE id = ?
            """,
            (
                xp_earned,
                xp_earned,
                student["id"]
            )
        )

        current_streak = update_streak(
            connection,
            student["id"]
        )

        connection.execute(
            """
            INSERT INTO activities
            (
                student_id,
                activity_type,
                description,
                xp_earned
            )
            VALUES (?, 'quiz', ?, ?)
            """,
            (
                student["id"],
                f"Answered a question in {question['topic_id']}",
                xp_earned
            )
        )

        new_badges = check_and_award_badges(
            connection,
            student["id"]
        )

        connection.commit()

        return {
            "correct": is_correct,
            "correct_answer": question["correct_answer"],
            "explanation": question["explanation"],
            "xp_earned": xp_earned,
            "mastery_probability": new_mastery,
            "current_streak": current_streak,
            "new_badges": new_badges
        }

    finally:
        connection.close()


@router.get("/history")
def quiz_history(
    student: dict = Depends(get_current_student)
):
    connection = get_db_connection()

    try:
        attempts = connection.execute(
            """
            SELECT
                qa.id,
                q.question_text,
                qa.selected_answer,
                qa.is_correct,
                qa.time_taken,
                qa.attempted_at,
                t.name AS topic_name
            FROM quiz_attempts qa
            JOIN questions q
                ON q.id = qa.question_id
            JOIN topics t
                ON t.id = q.topic_id
            WHERE qa.student_id = ?
            ORDER BY qa.id DESC
            """,
            (student["id"],)
        ).fetchall()

        return {
            "total_attempts": len(attempts),
            "history": [
                dict(attempt)
                for attempt in attempts
            ]
        }

    finally:
        connection.close()


# ==========================================
# ADMIN QUESTION VALIDATION
# ==========================================

def validate_question(data, connection):
    if data.difficulty not in ("easy", "medium", "hard"):
        raise HTTPException(
            status_code=400,
            detail="Difficulty must be easy, medium, or hard."
        )

    options = [option.strip() for option in data.options]

    if any(not option for option in options):
        raise HTTPException(
            status_code=400,
            detail="All four options must contain text."
        )

    if len({option.casefold() for option in options}) != 4:
        raise HTTPException(
            status_code=400,
            detail="All four options must be different."
        )

    correct_answer = data.correct_answer.strip()

    matching_option = next(
        (
            option for option in options
            if option.casefold() == correct_answer.casefold()
        ),
        None
    )

    if matching_option is None:
        raise HTTPException(
            status_code=400,
            detail="Correct answer must match one of the four options."
        )

    topic = connection.execute(
        "SELECT id FROM topics WHERE id = ?",
        (data.topic_id,)
    ).fetchone()

    if topic is None:
        raise HTTPException(
            status_code=404,
            detail="Topic not found."
        )

    return options, matching_option


# ==========================================
# ADMIN: GET ALL QUESTIONS
# ==========================================

@router.get("/admin/questions")
def get_admin_questions(
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        rows = connection.execute(
            """
            SELECT
                q.id,
                q.question_text,
                q.options,
                q.correct_answer,
                q.explanation,
                q.difficulty,
                q.topic_id,
                t.name AS topic_name,
                s.name AS subject_name
            FROM questions q
            JOIN topics t ON t.id = q.topic_id
            JOIN subjects s ON s.id = t.subject_id
            ORDER BY q.id DESC
            """
        ).fetchall()

        questions = []

        for row in rows:
            question = dict(row)
            question["options"] = json.loads(question["options"])
            questions.append(question)

        return {
            "total": len(questions),
            "questions": questions
        }

    finally:
        connection.close()


# ==========================================
# ADMIN: CREATE QUESTION
# ==========================================

@router.post("/admin/questions", status_code=201)
def create_admin_question(
    data: AdminQuestionCreate,
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        options, correct_answer = validate_question(
            data,
            connection
        )

        cursor = connection.execute(
            """
            INSERT INTO questions
            (
                question_text,
                options,
                correct_answer,
                explanation,
                difficulty,
                topic_id
            )
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                data.question_text.strip(),
                json.dumps(options),
                correct_answer,
                data.explanation.strip(),
                data.difficulty,
                data.topic_id
            )
        )

        connection.commit()

        return {
            "message": "Question created successfully.",
            "question_id": cursor.lastrowid
        }

    finally:
        connection.close()


# ==========================================
# ADMIN: UPDATE QUESTION
# ==========================================

@router.put("/admin/questions/{question_id}")
def update_admin_question(
    question_id: int,
    data: AdminQuestionCreate,
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        existing = connection.execute(
            "SELECT id FROM questions WHERE id = ?",
            (question_id,)
        ).fetchone()

        if existing is None:
            raise HTTPException(
                status_code=404,
                detail="Question not found."
            )

        options, correct_answer = validate_question(
            data,
            connection
        )

        connection.execute(
            """
            UPDATE questions
            SET question_text = ?,
                options = ?,
                correct_answer = ?,
                explanation = ?,
                difficulty = ?,
                topic_id = ?
            WHERE id = ?
            """,
            (
                data.question_text.strip(),
                json.dumps(options),
                correct_answer,
                data.explanation.strip(),
                data.difficulty,
                data.topic_id,
                question_id
            )
        )

        connection.commit()

        return {
            "message": "Question updated successfully."
        }

    finally:
        connection.close()


# ==========================================
# ADMIN: DELETE QUESTION
# ==========================================

@router.delete("/admin/questions/{question_id}")
def delete_admin_question(
    question_id: int,
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        existing = connection.execute(
            "SELECT id FROM questions WHERE id = ?",
            (question_id,)
        ).fetchone()

        if existing is None:
            raise HTTPException(
                status_code=404,
                detail="Question not found."
            )

        try:
            connection.execute(
                "DELETE FROM questions WHERE id = ?",
                (question_id,)
            )

            connection.commit()

        except sqlite3.IntegrityError:
            connection.rollback()

            raise HTTPException(
                status_code=409,
                detail=(
                    "This question has existing quiz attempts "
                    "and cannot be deleted."
                )
            )

        return {
            "message": "Question deleted successfully."
        }

    finally:
        connection.close()
