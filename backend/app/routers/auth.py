
import os
import hmac
import sqlite3

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, Form, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from ..database import get_db_connection
from ..schemas import (
    StudentRegister,
    AdminRegister,
    StudentResponse,
    TokenResponse
)
from ..security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token
)

load_dotenv()

router = APIRouter(prefix="/auth", tags=["Authentication"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def create_user_response(user: dict):
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "xp": user["xp"],
        "level": user["level"],
        "streak": user["streak"],
        "role": user["role"]
    }


def get_current_student(token: str = Depends(oauth2_scheme)):
    payload = decode_access_token(token)

    if not payload or not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )

    try:
        user_id = int(payload["sub"])
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user ID in token"
        )

    connection = get_db_connection()

    try:
        user = connection.execute(
            "SELECT * FROM students WHERE id = ?",
            (user_id,)
        ).fetchone()

        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Account not found"
            )

        user = dict(user)

        if payload.get("role") != user["role"]:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Account role changed. Please log in again."
            )

        return user

    finally:
        connection.close()


def get_current_admin(user: dict = Depends(get_current_student)):
    if user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    return user


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED
)
def register_student(data: StudentRegister):
    connection = get_db_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO students
            (name, email, password_hash, role)
            VALUES (?, ?, ?, 'student')
            """,
            (
                data.name.strip(),
                str(data.email).lower(),
                hash_password(data.password)
            )
        )

        connection.commit()

        user = connection.execute(
            "SELECT * FROM students WHERE id = ?",
            (cursor.lastrowid,)
        ).fetchone()

        user = dict(user)

        return {
            "access_token": create_access_token(
                user["id"], user["role"]
            ),
            "token_type": "bearer",
            "student": create_user_response(user)
        }

    except sqlite3.IntegrityError:
        connection.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists"
        )

    finally:
        connection.close()


@router.post(
    "/admin/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED
)
def register_admin(data: AdminRegister):
    setup_key = os.getenv("ADMIN_SETUP_KEY")

    if not setup_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Admin registration is not configured"
        )

    if not hmac.compare_digest(data.setup_key, setup_key):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid admin registration key"
        )

    connection = get_db_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO students
            (name, email, password_hash, role)
            VALUES (?, ?, ?, 'admin')
            """,
            (
                data.name.strip(),
                str(data.email).lower(),
                hash_password(data.password)
            )
        )

        connection.commit()

        user = connection.execute(
            "SELECT * FROM students WHERE id = ?",
            (cursor.lastrowid,)
        ).fetchone()

        user = dict(user)

        return {
            "access_token": create_access_token(
                user["id"], user["role"]
            ),
            "token_type": "bearer",
            "student": create_user_response(user)
        }

    except sqlite3.IntegrityError:
        connection.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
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
        user = connection.execute(
            "SELECT * FROM students WHERE email = ?",
            (username.strip().lower(),)
        ).fetchone()

        if (
            user is None
            or not user["password_hash"]
            or not verify_password(
                password, user["password_hash"]
            )
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password"
            )

        user = dict(user)

        return {
            "access_token": create_access_token(
                user["id"], user["role"]
            ),
            "token_type": "bearer",
            "student": create_user_response(user)
        }

    finally:
        connection.close()


@router.get("/me", response_model=StudentResponse)
def get_my_profile(user: dict = Depends(get_current_student)):
    return create_user_response(user)
