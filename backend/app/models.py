
"""
EduGenius database operations.

These functions use Python's built-in SQLite library.
"""

from .database import get_db_connection


def create_student(name, email, password_hash=None):
    connection = get_db_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO students (name, email, password_hash)
            VALUES (?, ?, ?)
            """,
            (name, email, password_hash)
        )

        connection.commit()
        return cursor.lastrowid

    finally:
        connection.close()


def get_student(student_id):
    connection = get_db_connection()

    try:
        student = connection.execute(
            "SELECT * FROM students WHERE id = ?",
            (student_id,)
        ).fetchone()

        return dict(student) if student else None

    finally:
        connection.close()


def get_student_by_email(email):
    connection = get_db_connection()

    try:
        student = connection.execute(
            "SELECT * FROM students WHERE email = ?",
            (email,)
        ).fetchone()

        return dict(student) if student else None

    finally:
        connection.close()


def get_all_subjects():
    connection = get_db_connection()

    try:
        subjects = connection.execute(
            "SELECT * FROM subjects ORDER BY name"
        ).fetchall()

        return [dict(subject) for subject in subjects]

    finally:
        connection.close()


def get_topics_by_subject(subject_id):
    connection = get_db_connection()

    try:
        topics = connection.execute(
            "SELECT * FROM topics WHERE subject_id = ?",
            (subject_id,)
        ).fetchall()

        return [dict(topic) for topic in topics]

    finally:
        connection.close()
