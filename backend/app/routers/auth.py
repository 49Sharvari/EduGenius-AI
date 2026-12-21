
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


def get_admin_email():
    email = os.getenv("ADMIN_EMAIL", "").strip().lower()
    if not email:
        raise HTTPException(
            status_code=503,
            detail="Admin email is not configured"
        )
    return email


def verify_setup_key(provided_key):
    setup_key = os.getenv("ADMIN_SETUP_KEY")

    if not setup_key or not hmac.compare_digest(
        provided_key, setup_key
    ):
        raise HTTPException(
            status_code=403,
            detail="Invalid admin setup key"
        )


def create_user_response(user):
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
            status_code=401,
            detail="Invalid or expired token"
        )

    try:
        user_id = int(payload["sub"])
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=401,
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
                status_code=401,
                detail="Account not found"
            )

        user = dict(user)

        if payload.get("role") != user["role"]:
            raise HTTPException(
                status_code=401,
                detail="Account role changed. Please log in again."
            )

        return user

    finally:
        connection.close()


def get_current_admin(user: dict = Depends(get_current_student)):
    designated_email = get_admin_email()

    if (
        user["role"] != "admin"
        or user["email"].strip().lower() != designated_email
    ):
        raise HTTPException(
            status_code=403,
            detail="You are not authorized as the designated administrator"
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
                str(data.email).strip().lower(),
                hash_password(data.password)
            )
        )

        connection.commit()

        user = dict(connection.execute(
            "SELECT * FROM students WHERE id = ?",
            (cursor.lastrowid,)
        ).fetchone())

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
            status_code=409,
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
    verify_setup_key(data.setup_key)

    designated_email = get_admin_email()
    requested_email = str(data.email).strip().lower()

    if requested_email != designated_email:
        raise HTTPException(
            status_code=403,
            detail="Only the designated admin email can be registered"
        )

    connection = get_db_connection()

    try:
        existing = connection.execute(
            "SELECT * FROM students WHERE email = ?",
            (designated_email,)
        ).fetchone()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="The designated admin already exists. Use the admin password reset endpoint."
            )

        cursor = connection.execute(
            """
            INSERT INTO students
            (name, email, password_hash, role)
            VALUES (?, ?, ?, 'admin')
            """,
            (
                data.name.strip(),
                designated_email,
                hash_password(data.password)
            )
        )

        connection.commit()

        user = dict(connection.execute(
            "SELECT * FROM students WHERE id = ?",
            (cursor.lastrowid,)
        ).fetchone())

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
            status_code=409,
            detail="An account with this email already exists"
        )

    finally:
        connection.close()


@router.post("/admin/reset-password")
def reset_admin_password(data: AdminRegister):
    verify_setup_key(data.setup_key)

    designated_email = get_admin_email()
    requested_email = str(data.email).strip().lower()

    if requested_email != designated_email:
        raise HTTPException(
            status_code=403,
            detail="Only the designated admin email can be updated"
        )

    connection = get_db_connection()

    try:
        existing = connection.execute(
            "SELECT * FROM students WHERE email = ?",
            (designated_email,)
        ).fetchone()

        if existing and existing["role"] != "admin":
            raise HTTPException(
                status_code=409,
                detail="The designated email belongs to a non-admin account"
            )

        if existing:
            connection.execute(
                """
                UPDATE students
                SET name = ?, password_hash = ?
                WHERE email = ? AND role = 'admin'
                """,
                (
                    data.name.strip(),
                    hash_password(data.password),
                    designated_email
                )
            )
        else:
            connection.execute(
                """
                INSERT INTO students
                (name, email, password_hash, role)
                VALUES (?, ?, ?, 'admin')
                """,
                (
                    data.name.strip(),
                    designated_email,
                    hash_password(data.password)
                )
            )

        connection.commit()

        return {
            "message": "Designated admin account created or updated successfully",
            "email": designated_email
        }

    finally:
        connection.close()


@router.post("/login", response_model=TokenResponse)
def login_student(
    username: str = Form(...),
    password: str = Form(...)
):
    email = username.strip().lower()
    connection = get_db_connection()

    try:
        user = connection.execute(
            "SELECT * FROM students WHERE email = ?",
            (email,)
        ).fetchone()

        if (
            user is None
            or not user["password_hash"]
            or not verify_password(password, user["password_hash"])
        ):
            raise HTTPException(
                status_code=401,
                detail="Incorrect email or password"
            )

        user = dict(user)

        if user["role"] == "admin":
            designated_email = get_admin_email()

            if email != designated_email:
                raise HTTPException(
                    status_code=403,
                    detail="This administrator account is not authorized"
                )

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
