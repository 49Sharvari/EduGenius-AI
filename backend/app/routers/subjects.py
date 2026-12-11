
from fastapi import APIRouter, HTTPException

from ..database import get_db_connection

router = APIRouter(prefix="/subjects", tags=["Subjects"])


@router.get("/")
def get_subjects():
    connection = get_db_connection()

    try:
        subjects = connection.execute(
            "SELECT * FROM subjects ORDER BY id"
        ).fetchall()

        return [dict(subject) for subject in subjects]

    finally:
        connection.close()


@router.get("/{subject_id}")
def get_subject(subject_id: int):
    connection = get_db_connection()

    try:
        subject = connection.execute(
            "SELECT * FROM subjects WHERE id = ?",
            (subject_id,)
        ).fetchone()

        if subject is None:
            raise HTTPException(
                status_code=404,
                detail="Subject not found"
            )

        return dict(subject)

    finally:
        connection.close()


@router.get("/{subject_id}/topics")
def get_subject_topics(subject_id: int):
    connection = get_db_connection()

    try:
        subject = connection.execute(
            "SELECT * FROM subjects WHERE id = ?",
            (subject_id,)
        ).fetchone()

        if subject is None:
            raise HTTPException(
                status_code=404,
                detail="Subject not found"
            )

        topics = connection.execute(
            """
            SELECT * FROM topics
            WHERE subject_id = ?
            ORDER BY id
            """,
            (subject_id,)
        ).fetchall()

        return {
            "subject": dict(subject),
            "topics": [dict(topic) for topic in topics]
        }

    finally:
        connection.close()
