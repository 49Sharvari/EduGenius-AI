
from fastapi import APIRouter, Depends

from ..database import get_db_connection
from ..services.recommendation import generate_recommendations
from .auth import get_current_student

router = APIRouter(
    prefix="/learning",
    tags=["Personalized Learning"]
)


@router.get("/recommendations")
def get_recommendations(
    student: dict = Depends(get_current_student)
):
    connection = get_db_connection()

    try:
        topics = connection.execute(
            """
            SELECT
                t.id AS topic_id,
                t.name AS topic_name,
                s.name AS subject_name,
                COALESCE(tm.mastery_probability, 0.0)
                    AS mastery_probability,
                COALESCE(tm.questions_attempted, 0)
                    AS questions_attempted
            FROM topics t
            JOIN subjects s
                ON s.id = t.subject_id
            LEFT JOIN topic_mastery tm
                ON tm.topic_id = t.id
                AND tm.student_id = ?
            ORDER BY mastery_probability ASC, t.id ASC
            """,
            (student["id"],)
        ).fetchall()

        recommendations = generate_recommendations(
            [dict(topic) for topic in topics]
        )

        return {
            "student_name": student["name"],
            "total_recommendations": len(recommendations),
            "recommendations": recommendations
        }

    finally:
        connection.close()
