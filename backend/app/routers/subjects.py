
import sqlite3

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..database import get_db_connection
from .auth import get_current_admin

router = APIRouter(prefix="/subjects", tags=["Subjects"])


# Request models

class SubjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str = Field(default="", max_length=500)


class TopicCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str = Field(default="", max_length=500)


# GET: View all subjects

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


# GET: View one subject

@router.get("/{subject_id}")
def get_subject(subject_id: int):
    connection = get_db_connection()

    try:
        subject = connection.execute(
            "SELECT * FROM subjects WHERE id = ?",
            (subject_id,)
        ).fetchone()

        if subject is None:
            raise HTTPException(404, "Subject not found")

        return dict(subject)

    finally:
        connection.close()


# GET: View topics belonging to a subject

@router.get("/{subject_id}/topics")
def get_subject_topics(subject_id: int):
    connection = get_db_connection()

    try:
        subject = connection.execute(
            "SELECT * FROM subjects WHERE id = ?",
            (subject_id,)
        ).fetchone()

        if subject is None:
            raise HTTPException(404, "Subject not found")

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


# POST: Add a subject (Admin only)

@router.post("/", status_code=201)
def create_subject(
    subject: SubjectCreate,
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO subjects (name, description)
            VALUES (?, ?)
            """,
            (subject.name.strip(), subject.description.strip())
        )

        connection.commit()

        return {
            "message": "Subject created successfully",
            "subject": {
                "id": cursor.lastrowid,
                "name": subject.name.strip(),
                "description": subject.description.strip()
            }
        }

    except sqlite3.IntegrityError:
        connection.rollback()
        raise HTTPException(
            status_code=409,
            detail="A subject with this name may already exist."
        )

    finally:
        connection.close()


# PUT: Update a subject (Admin only)

@router.put("/{subject_id}")
def update_subject(
    subject_id: int,
    subject: SubjectCreate,
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        existing = connection.execute(
            "SELECT id FROM subjects WHERE id = ?",
            (subject_id,)
        ).fetchone()

        if existing is None:
            raise HTTPException(404, "Subject not found")

        connection.execute(
            """
            UPDATE subjects
            SET name = ?, description = ?
            WHERE id = ?
            """,
            (
                subject.name.strip(),
                subject.description.strip(),
                subject_id
            )
        )

        connection.commit()

        return {"message": "Subject updated successfully"}

    except sqlite3.IntegrityError:
        connection.rollback()
        raise HTTPException(
            status_code=409,
            detail="A subject with this name may already exist."
        )

    finally:
        connection.close()


# DELETE: Delete a subject (Admin only)

@router.delete("/{subject_id}")
def delete_subject(
    subject_id: int,
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        existing = connection.execute(
            "SELECT id FROM subjects WHERE id = ?",
            (subject_id,)
        ).fetchone()

        if existing is None:
            raise HTTPException(404, "Subject not found")

        connection.execute(
            "DELETE FROM subjects WHERE id = ?",
            (subject_id,)
        )

        connection.commit()

        return {"message": "Subject deleted successfully"}

    except sqlite3.IntegrityError:
        connection.rollback()
        raise HTTPException(
            status_code=409,
            detail="Cannot delete this subject because it is being used by other records."
        )

    finally:
        connection.close()


# POST: Add a topic to a subject (Admin only)

@router.post("/{subject_id}/topics", status_code=201)
def create_topic(
    subject_id: int,
    topic: TopicCreate,
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        subject = connection.execute(
            "SELECT id FROM subjects WHERE id = ?",
            (subject_id,)
        ).fetchone()

        if subject is None:
            raise HTTPException(404, "Subject not found")

        cursor = connection.execute(
            """
            INSERT INTO topics (name, description, subject_id)
            VALUES (?, ?, ?)
            """,
            (
                topic.name.strip(),
                topic.description.strip(),
                subject_id
            )
        )

        connection.commit()

        return {
            "message": "Topic created successfully",
            "topic": {
                "id": cursor.lastrowid,
                "name": topic.name.strip(),
                "description": topic.description.strip(),
                "subject_id": subject_id
            }
        }

    except sqlite3.IntegrityError:
        connection.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to create this topic because of a database constraint."
        )

    finally:
        connection.close()
