
import json
import random

from pydantic import BaseModel, Field
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query
)

from ..database import get_db_connection
from .auth import get_current_student, get_current_admin
from ..services.gamification import (
    update_streak,
    check_and_award_badges
)


router = APIRouter(
    prefix="/physics-quest",
    tags=["Physics Quest"]
)


# ==========================================
# REQUEST MODELS
# ==========================================

class AnswerSubmission(BaseModel):
    session_id: int
    question_id: int
    selected_answer: str = Field(
        min_length=1,
        max_length=200
    )


class GameQuestionCreate(BaseModel):
    question_text: str = Field(
        min_length=5,
        max_length=1000
    )
    options: list[str] = Field(
        min_length=2,
        max_length=4
    )
    correct_answer: str = Field(
        min_length=1,
        max_length=200
    )
    explanation: str = Field(
        min_length=1,
        max_length=2000
    )
    difficulty: str = Field(
        pattern="^(easy|medium|hard)$"
    )
    points: int = Field(
        default=10,
        ge=1,
        le=100
    )
    is_active: bool = True


# ==========================================
# STUDENT: START PHYSICS QUEST
# ==========================================

@router.post("/start")
def start_game(
    difficulty: str = Query(
        default="easy",
        pattern="^(easy|medium|hard)$"
    ),
    limit: int = Query(
        default=5,
        ge=1,
        le=5
    ),
    student: dict = Depends(get_current_student)
):
    connection = get_db_connection()

    try:
        questions = connection.execute(
            """
            SELECT
                id,
                question_text,
                options,
                difficulty,
                points
            FROM game_questions
            WHERE difficulty = ?
            AND is_active = 1
            """,
            (difficulty,)
        ).fetchall()

        if not questions:
            raise HTTPException(
                status_code=404,
                detail="No questions available for this difficulty"
            )

        selected = random.sample(
            list(questions),
            min(limit, len(questions))
        )

        cursor = connection.execute(
            """
            INSERT INTO game_sessions (
                student_id,
                difficulty,
                total_questions
            )
            VALUES (?, ?, ?)
            """,
            (
                student["id"],
                difficulty,
                len(selected)
            )
        )

        session_id = cursor.lastrowid

        for question in selected:
            connection.execute(
                """
                INSERT INTO game_session_questions
                (session_id, question_id)
                VALUES (?, ?)
                """,
                (session_id, question["id"])
            )

        connection.commit()

        return {
            "message": "Physics Quest started!",
            "session_id": session_id,
            "difficulty": difficulty,
            "total_questions": len(selected),
            "questions": [
                {
                    "id": q["id"],
                    "question_text": q["question_text"],
                    "options": json.loads(q["options"]),
                    "difficulty": q["difficulty"],
                    "points": q["points"]
                }
                for q in selected
            ]
        }

    finally:
        connection.close()


# ==========================================
# STUDENT: SUBMIT GAME ANSWER
# ==========================================

@router.post("/answer")
def submit_game_answer(
    data: AnswerSubmission,
    student: dict = Depends(get_current_student)
):
    connection = get_db_connection()

    try:
        session = connection.execute(
            """
            SELECT *
            FROM game_sessions
            WHERE id = ? AND student_id = ?
            """,
            (data.session_id, student["id"])
        ).fetchone()

        if session is None:
            raise HTTPException(
                status_code=404,
                detail="Game session not found"
            )

        if session["status"] != "active":
            raise HTTPException(
                status_code=400,
                detail="This game session is already completed"
            )

        assigned = connection.execute(
            """
            SELECT id
            FROM game_session_questions
            WHERE session_id = ? AND question_id = ?
            """,
            (data.session_id, data.question_id)
        ).fetchone()

        if assigned is None:
            raise HTTPException(
                status_code=400,
                detail="This question does not belong to your game session"
            )

        previous = connection.execute(
            """
            SELECT id
            FROM game_answers
            WHERE session_id = ? AND question_id = ?
            """,
            (data.session_id, data.question_id)
        ).fetchone()

        if previous:
            raise HTTPException(
                status_code=409,
                detail="You have already answered this question"
            )

        question = connection.execute(
            """
            SELECT correct_answer, explanation, points
            FROM game_questions
            WHERE id = ?
            """,
            (data.question_id,)
        ).fetchone()

        if question is None:
            raise HTTPException(
                status_code=404,
                detail="Question not found"
            )

        is_correct = (
            data.selected_answer.strip().casefold()
            == question["correct_answer"].strip().casefold()
        )

        points_earned = question["points"] if is_correct else 0
        xp_earned = points_earned

        connection.execute(
            """
            INSERT INTO game_answers (
                session_id,
                question_id,
                selected_answer,
                is_correct,
                points_earned
            )
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                data.session_id,
                data.question_id,
                data.selected_answer.strip(),
                int(is_correct),
                points_earned
            )
        )

        answered_count = connection.execute(
            """
            SELECT COUNT(*) AS total
            FROM game_answers
            WHERE session_id = ?
            """,
            (data.session_id,)
        ).fetchone()["total"]

        completed = answered_count >= session["total_questions"]

        connection.execute(
            """
            UPDATE game_sessions
            SET correct_answers = correct_answers + ?,
                score = score + ?,
                xp_earned = xp_earned + ?,
                status = ?,
                completed_at = CASE
                    WHEN ? = 1 THEN CURRENT_TIMESTAMP
                    ELSE completed_at
                END
            WHERE id = ?
            """,
            (
                int(is_correct),
                points_earned,
                xp_earned,
                "completed" if completed else "active",
                int(completed),
                data.session_id
            )
        )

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

        connection.execute(
            """
            INSERT INTO activities (
                student_id,
                activity_type,
                description,
                xp_earned
            )
            VALUES (?, 'physics_quest', ?, ?)
            """,
            (
                student["id"],
                "Answered a Physics Quest question",
                xp_earned
            )
        )

        new_streak = update_streak(
            connection,
            student["id"]
        )

        new_badges = check_and_award_badges(
            connection,
            student["id"]
        )

        updated_session = connection.execute(
            """
            SELECT
                score,
                correct_answers,
                xp_earned,
                total_questions,
                status
            FROM game_sessions
            WHERE id = ?
            """,
            (data.session_id,)
        ).fetchone()

        updated_student = connection.execute(
            """
            SELECT xp, level
            FROM students
            WHERE id = ?
            """,
            (student["id"],)
        ).fetchone()

        connection.commit()

        return {
            "message": "Answer submitted successfully!",
            "correct": is_correct,
            "correct_answer": question["correct_answer"],
            "explanation": question["explanation"],
            "points_earned": points_earned,
            "xp_earned": xp_earned,
            "progress": {
                "answered": answered_count,
                "total": updated_session["total_questions"],
                "correct_answers": updated_session["correct_answers"],
                "score": updated_session["score"],
                "status": updated_session["status"]
            },
            "student": {
                "total_xp": updated_student["xp"],
                "level": updated_student["level"],
                "streak": new_streak
            },
            "new_badges": new_badges,
            "game_completed": completed
        }

    finally:
        connection.close()


# ==========================================
# STUDENT: GAME HISTORY
# ==========================================

@router.get("/history")
def get_game_history(
    student: dict = Depends(get_current_student)
):
    connection = get_db_connection()

    try:
        sessions = connection.execute(
            """
            SELECT
                id,
                difficulty,
                total_questions,
                correct_answers,
                score,
                xp_earned,
                status,
                started_at,
                completed_at
            FROM game_sessions
            WHERE student_id = ?
            ORDER BY id DESC
            """,
            (student["id"],)
        ).fetchall()

        history = []

        for session in sessions:
            answers = connection.execute(
                """
                SELECT
                    ga.question_id,
                    gq.question_text,
                    ga.selected_answer,
                    ga.is_correct,
                    ga.points_earned,
                    ga.answered_at
                FROM game_answers ga
                JOIN game_questions gq
                    ON gq.id = ga.question_id
                WHERE ga.session_id = ?
                ORDER BY ga.id ASC
                """,
                (session["id"],)
            ).fetchall()

            history.append({
                "session_id": session["id"],
                "difficulty": session["difficulty"],
                "total_questions": session["total_questions"],
                "correct_answers": session["correct_answers"],
                "score": session["score"],
                "xp_earned": session["xp_earned"],
                "status": session["status"],
                "started_at": session["started_at"],
                "completed_at": session["completed_at"],
                "answers": [
                    {
                        "question_id": answer["question_id"],
                        "question_text": answer["question_text"],
                        "selected_answer": answer["selected_answer"],
                        "is_correct": bool(answer["is_correct"]),
                        "points_earned": answer["points_earned"],
                        "answered_at": answer["answered_at"]
                    }
                    for answer in answers
                ]
            })

        return {
            "total_games": len(history),
            "history": history
        }

    finally:
        connection.close()


# ==========================================
# ADMIN: VALIDATE QUESTION
# ==========================================

def validate_game_question(data):
    options = [option.strip() for option in data.options]

    if any(not option for option in options):
        raise HTTPException(
            status_code=400,
            detail="Options cannot be empty"
        )

    if len(set(option.casefold() for option in options)) != len(options):
        raise HTTPException(
            status_code=400,
            detail="Options must be unique"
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
            detail="Correct answer must match one of the options"
        )

    return options, matching_option


# ==========================================
# ADMIN: GET ALL QUESTIONS
# ==========================================

@router.get("/admin/questions")
def get_admin_game_questions(
    search: str = Query(default="", max_length=100),
    difficulty: str = Query(
        default="all",
        pattern="^(all|easy|medium|hard)$"
    ),
    active_only: bool = False,
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        conditions = ["question_text LIKE ?"]
        params = [f"%{search.strip()}%"]

        if difficulty != "all":
            conditions.append("difficulty = ?")
            params.append(difficulty)

        if active_only:
            conditions.append("is_active = 1")

        where_clause = " AND ".join(conditions)

        total = connection.execute(
            f"""
            SELECT COUNT(*)
            FROM game_questions
            WHERE {where_clause}
            """,
            params
        ).fetchone()[0]

        rows = connection.execute(
            f"""
            SELECT *
            FROM game_questions
            WHERE {where_clause}
            ORDER BY id DESC
            LIMIT ? OFFSET ?
            """,
            (*params, limit, offset)
        ).fetchall()

        questions = []

        for row in rows:
            question = dict(row)
            question["options"] = json.loads(question["options"])
            question["is_active"] = bool(question["is_active"])
            questions.append(question)

        return {
            "total": total,
            "questions": questions
        }

    finally:
        connection.close()


# ==========================================
# ADMIN: CREATE QUESTION
# ==========================================

@router.post("/admin/questions", status_code=201)
def create_admin_game_question(
    data: GameQuestionCreate,
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        options, correct_answer = validate_game_question(data)

        cursor = connection.execute(
            """
            INSERT INTO game_questions (
                question_text,
                options,
                correct_answer,
                explanation,
                difficulty,
                points,
                is_active
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                data.question_text.strip(),
                json.dumps(options),
                correct_answer,
                data.explanation.strip(),
                data.difficulty,
                data.points,
                int(data.is_active)
            )
        )

        connection.commit()

        return {
            "message": "Physics Quest question created successfully",
            "question_id": cursor.lastrowid
        }

    finally:
        connection.close()


# ==========================================
# ADMIN: UPDATE QUESTION
# ==========================================

@router.put("/admin/questions/{question_id}")
def update_admin_game_question(
    question_id: int,
    data: GameQuestionCreate,
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        existing = connection.execute(
            "SELECT id FROM game_questions WHERE id = ?",
            (question_id,)
        ).fetchone()

        if existing is None:
            raise HTTPException(
                status_code=404,
                detail="Physics Quest question not found"
            )

        options, correct_answer = validate_game_question(data)

        connection.execute(
            """
            UPDATE game_questions
            SET question_text = ?,
                options = ?,
                correct_answer = ?,
                explanation = ?,
                difficulty = ?,
                points = ?,
                is_active = ?
            WHERE id = ?
            """,
            (
                data.question_text.strip(),
                json.dumps(options),
                correct_answer,
                data.explanation.strip(),
                data.difficulty,
                data.points,
                int(data.is_active),
                question_id
            )
        )

        connection.commit()

        return {
            "message": "Physics Quest question updated successfully",
            "question_id": question_id
        }

    finally:
        connection.close()


# ==========================================
# ADMIN: DEACTIVATE QUESTION
# ==========================================

@router.delete("/admin/questions/{question_id}")
def delete_admin_game_question(
    question_id: int,
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        existing = connection.execute(
            """
            SELECT id
            FROM game_questions
            WHERE id = ?
            """,
            (question_id,)
        ).fetchone()

        if existing is None:
            raise HTTPException(
                status_code=404,
                detail="Physics Quest question not found"
            )

        connection.execute(
            """
            UPDATE game_questions
            SET is_active = 0
            WHERE id = ?
            """,
            (question_id,)
        )

        connection.commit()

        return {
            "message": "Physics Quest question deactivated successfully",
            "question_id": question_id
        }

    finally:
        connection.close()


# ==========================================
# ADMIN: VIEW GAME SESSIONS
# ==========================================

@router.get("/admin/sessions")
def get_admin_game_sessions(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    status: str = Query(
        default="all",
        pattern="^(all|active|completed)$"
    ),
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        conditions = []
        params = []

        if status != "all":
            conditions.append("gs.status = ?")
            params.append(status)

        where_clause = (
            "WHERE " + " AND ".join(conditions)
            if conditions else ""
        )

        total = connection.execute(
            f"""
            SELECT COUNT(*)
            FROM game_sessions gs
            {where_clause}
            """,
            params
        ).fetchone()[0]

        rows = connection.execute(
            f"""
            SELECT
                gs.id AS session_id,
                gs.student_id,
                s.name AS student_name,
                s.email AS student_email,
                gs.difficulty,
                gs.total_questions,
                gs.correct_answers,
                gs.score,
                gs.xp_earned,
                gs.status,
                gs.started_at,
                gs.completed_at
            FROM game_sessions gs
            JOIN students s
                ON s.id = gs.student_id
            {where_clause}
            ORDER BY gs.id DESC
            LIMIT ? OFFSET ?
            """,
            (*params, limit, offset)
        ).fetchall()

        return {
            "total": total,
            "sessions": [dict(row) for row in rows]
        }

    finally:
        connection.close()
