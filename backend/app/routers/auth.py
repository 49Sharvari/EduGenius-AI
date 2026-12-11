
import sqlite3

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from pwdlib import PasswordHash
from fastapi import Form
from ..database import get_db_connection
from ..schemas import (
    StudentRegister,
    StudentLogin,
    StudentResponse,
    TokenResponse
)
from ..security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")



def get_current_student(token: str = Depends(oauth2_scheme)):
    payload = decode_access_token(token)

    if not payload or not payload.get("sub"):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    try:
        student_id = int(payload["sub"])
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid student ID in token"
        )

    connection = get_db_connection()

    try:
        student = connection.execute(
            "SELECT * FROM students WHERE id = ?",
            (student_id,)
        ).fetchone()

        if student is None:
            raise HTTPException(
                status_code=401,
                detail="Student not found"
            )

        return dict(student)

    finally:
        connection.close()


@router.post("/register", response_model=TokenResponse, status_code=201)
def register_student(data: StudentRegister):
    connection = get_db_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO students (name, email, password_hash)
            VALUES (?, ?, ?)
            """,
            (
                data.name.strip(),
                str(data.email).lower(),
                hash_password(data.password)
            )
        )

        connection.commit()
        student_id = cursor.lastrowid

        student = connection.execute(
            "SELECT * FROM students WHERE id = ?",
            (student_id,)
        ).fetchone()

        student = dict(student)

        token = create_access_token(student_id)

        return {
            "access_token": token,
            "token_type": "bearer",
            "student": {
                "id": student["id"],
                "name": student["name"],
                "email": student["email"],
                "xp": student["xp"],
                "level": student["level"],
                "streak": student["streak"]
            }
        }

    except sqlite3.IntegrityError:
        connection.rollback()
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists"
        )

    finally:
        connection.close()



@router.post("/login", response_model=TokenResponse)
def login_student(
    username: str = Form(...),
    password: str = Form(...)
):
    connection = get_db_connection()

    try:
        student = connection.execute(
            "SELECT * FROM students WHERE email = ?",
            (username.lower(),)
        ).fetchone()

        if (
            student is None
            or not student["password_hash"]
            or not verify_password(
                password,
                student["password_hash"]
            )
        ):
            raise HTTPException(
                status_code=401,
                detail="Incorrect email or password"
            )

        student = dict(student)
        token = create_access_token(student["id"])

        return {
            "access_token": token,
            "token_type": "bearer",
            "student": {
                "id": student["id"],
                "name": student["name"],
                "email": student["email"],
                "xp": student["xp"],
                "level": student["level"],
                "streak": student["streak"]
            }
        }

    finally:
        connection.close()



@router.get("/me", response_model=StudentResponse)
def get_my_profile(student: dict = Depends(get_current_student)):
    return {
        "id": student["id"],
        "name": student["name"],
        "email": student["email"],
        "xp": student["xp"],
        "level": student["level"],
        "streak": student["streak"]
    }
