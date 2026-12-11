
from fastapi import APIRouter, Depends

from ..database import get_db_connection
from .auth import get_current_student

router = APIRouter(
    prefix="/gamification",
    tags=["Gamification"]
)


@router.get("/profile")
def gamification_profile(
    student: dict = Depends(get_current_student)
):
    connection = get_db_connection()

    try:
        current = connection.execute(
            """
            SELECT id, name, xp, level, streak
            FROM students
            WHERE id = ?
            """,
            (student["id"],)
        ).fetchone()

        return dict(current)

    finally:
        connection.close()


@router.get("/badges")
def get_badges(
    student: dict = Depends(get_current_student)
):
    connection = get_db_connection()

    try:
        badges = connection.execute(
            """
            SELECT
                b.id,
                b.name,
                b.description,
                b.icon,
                CASE
                    WHEN sb.id IS NOT NULL THEN 1
                    ELSE 0
                END AS earned
            FROM badges b
            LEFT JOIN student_badges sb
                ON sb.badge_id = b.id
                AND sb.student_id = ?
            ORDER BY b.id
            """,
            (student["id"],)
        ).fetchall()

        return {
            "badges": [dict(b) for b in badges]
        }

    finally:
        connection.close()


@router.get("/leaderboard")
def get_leaderboard(
    student: dict = Depends(get_current_student)
):
    connection = get_db_connection()

    try:
        leaderboard = connection.execute(
            """
            SELECT id, name, xp, level
            FROM students
            ORDER BY xp DESC, id ASC
            LIMIT 10
            """
        ).fetchall()

        return {
            "leaderboard": [
                {
                    **dict(row),
                    "is_current_student": (
                        row["id"] == student["id"]
                    )
                }
                for row in leaderboard
            ]
        }

    finally:
        connection.close()
