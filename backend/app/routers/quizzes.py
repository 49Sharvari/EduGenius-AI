
import json
import random

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..database import get_db_connection
from ..services.learning_engine import update_mastery
from ..services.gamification import (
    update_streak,
    check_and_award_badges
)
from .auth import get_current_student


router = APIRouter(
    prefix="/quizzes",
    tags=["Adaptive Quizzes"]
)


class AnswerSubmission(BaseModel):
    question_id: int
    selected_answer: str
    time_taken: int = Field(default=0, ge=0)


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

        # Save the quiz attempt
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

        # Retrieve existing topic mastery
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

        # Calculate updated mastery using BKT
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

        # Calculate XP
        xp_earned = 10 if is_correct else 2

        # Update student XP and level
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

        # Update streak BEFORE inserting today's activity.
        # This allows the service to inspect the previous activity.
        current_streak = update_streak(
            connection,
            student["id"]
        )

        # Save activity history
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

        # Check and award newly unlocked badges
        new_badges = check_and_award_badges(
            connection,
            student["id"]
        )

        # Commit all changes together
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
