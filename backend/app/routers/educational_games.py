
import json
import random

from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from ..database import get_db_connection
from ..services.gamification import (
    update_streak,
    check_and_award_badges
)
from .auth import get_current_student


router = APIRouter(
    prefix="/educational-games",
    tags=["Educational Games"]
)


# --------------------------------------------------
# QUESTION BANK
# Three questions per game and difficulty.
# --------------------------------------------------

QUESTION_BANK = {
    "math": {
        "easy": [
            {
                "id": "math_e1",
                "question": "What is 12 + 8?",
                "options": ["18", "20", "22", "24"],
                "answer": "20",
                "explanation": "12 + 8 = 20."
            },
            {
                "id": "math_e2",
                "question": "What is 7 × 6?",
                "options": ["36", "40", "42", "48"],
                "answer": "42",
                "explanation": "7 multiplied by 6 equals 42."
            },
            {
                "id": "math_e3",
                "question": "What is half of 100?",
                "options": ["25", "40", "50", "75"],
                "answer": "50",
                "explanation": "Half of 100 is 100 ÷ 2 = 50."
            }
        ],
        "medium": [
            {
                "id": "math_m1",
                "question": "Solve: 3x + 5 = 20.",
                "options": ["3", "5", "7", "10"],
                "answer": "5",
                "explanation": "3x = 15, so x = 5."
            },
            {
                "id": "math_m2",
                "question": "What is the square root of 144?",
                "options": ["10", "11", "12", "14"],
                "answer": "12",
                "explanation": "12 × 12 = 144."
            },
            {
                "id": "math_m3",
                "question": "What is 25% of 200?",
                "options": ["25", "40", "50", "75"],
                "answer": "50",
                "explanation": "25% of 200 = 0.25 × 200 = 50."
            }
        ],
        "hard": [
            {
                "id": "math_h1",
                "question": "Solve: x² - 5x + 6 = 0. What is the smaller root?",
                "options": ["1", "2", "3", "6"],
                "answer": "2",
                "explanation": "(x - 2)(x - 3) = 0. The roots are 2 and 3."
            },
            {
                "id": "math_h2",
                "question": "What is the derivative of x³?",
                "options": ["x²", "2x", "3x²", "3x"],
                "answer": "3x²",
                "explanation": "Using the power rule, d(x³)/dx = 3x²."
            },
            {
                "id": "math_h3",
                "question": "What is the sum of the first 10 positive integers?",
                "options": ["45", "50", "55", "60"],
                "answer": "55",
                "explanation": "Using n(n+1)/2: 10 × 11 / 2 = 55."
            }
        ]
    },

    "science": {
        "easy": [
            {
                "id": "science_e1",
                "question": "Which planet is known as the Red Planet?",
                "options": ["Venus", "Mars", "Jupiter", "Saturn"],
                "answer": "Mars",
                "explanation": "Mars appears reddish because of iron oxide on its surface."
            },
            {
                "id": "science_e2",
                "question": "Which gas do plants absorb during photosynthesis?",
                "options": ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"],
                "answer": "Carbon dioxide",
                "explanation": "Plants use carbon dioxide and water to make glucose during photosynthesis."
            },
            {
                "id": "science_e3",
                "question": "What is the chemical formula of water?",
                "options": ["CO2", "H2O", "O2", "NaCl"],
                "answer": "H2O",
                "explanation": "A water molecule contains two hydrogen atoms and one oxygen atom."
            }
        ],
        "medium": [
            {
                "id": "science_m1",
                "question": "What is the atomic number of carbon?",
                "options": ["4", "6", "8", "12"],
                "answer": "6",
                "explanation": "Carbon has six protons, giving it atomic number 6."
            },
            {
                "id": "science_m2",
                "question": "Which organelle is known as the powerhouse of the cell?",
                "options": ["Nucleus", "Ribosome", "Mitochondrion", "Golgi body"],
                "answer": "Mitochondrion",
                "explanation": "Mitochondria produce most of the usable energy in many cells."
            },
            {
                "id": "science_m3",
                "question": "What is the approximate pH of pure water at room temperature?",
                "options": ["3", "5", "7", "10"],
                "answer": "7",
                "explanation": "Pure water is approximately neutral, with a pH of 7 at room temperature."
            }
        ],
        "hard": [
            {
                "id": "science_h1",
                "question": "Which bond involves the sharing of electron pairs?",
                "options": ["Ionic bond", "Covalent bond", "Metallic bond", "Hydrogen bond"],
                "answer": "Covalent bond",
                "explanation": "Covalent bonds form when atoms share electron pairs."
            },
            {
                "id": "science_h2",
                "question": "Which enzyme unwinds DNA during replication?",
                "options": ["Ligase", "Helicase", "Amylase", "Lipase"],
                "answer": "Helicase",
                "explanation": "Helicase separates the two DNA strands during replication."
            },
            {
                "id": "science_h3",
                "question": "What is the SI unit of electric charge?",
                "options": ["Ampere", "Volt", "Coulomb", "Ohm"],
                "answer": "Coulomb",
                "explanation": "Electric charge is measured in coulombs (C)."
            }
        ]
    },

    "physics": {
        "easy": [
            {
                "id": "physics_e1",
                "question": "What is the SI unit of force?",
                "options": ["Joule", "Newton", "Watt", "Pascal"],
                "answer": "Newton",
                "explanation": "Force is measured in Newtons (N)."
            },
            {
                "id": "physics_e2",
                "question": "Which force pulls objects towards Earth?",
                "options": ["Friction", "Gravity", "Magnetism", "Tension"],
                "answer": "Gravity",
                "explanation": "Gravity attracts objects with mass towards one another."
            },
            {
                "id": "physics_e3",
                "question": "What is the SI unit of speed?",
                "options": ["Metre", "Second", "Metre per second", "Kilogram"],
                "answer": "Metre per second",
                "explanation": "Speed is measured in metres per second (m/s)."
            }
        ],
        "medium": [
            {
                "id": "physics_m1",
                "question": "A car travels 100 metres in 5 seconds. What is its speed?",
                "options": ["10 m/s", "20 m/s", "25 m/s", "50 m/s"],
                "answer": "20 m/s",
                "explanation": "Speed = distance / time = 100 / 5 = 20 m/s."
            },
            {
                "id": "physics_m2",
                "question": "A 5 kg object accelerates at 2 m/s². What force acts on it?",
                "options": ["5 N", "7 N", "10 N", "15 N"],
                "answer": "10 N",
                "explanation": "Newton's second law: F = ma = 5 × 2 = 10 N."
            },
            {
                "id": "physics_m3",
                "question": "What is the kinetic energy of a 2 kg object moving at 3 m/s?",
                "options": ["6 J", "9 J", "12 J", "18 J"],
                "answer": "9 J",
                "explanation": "KE = 1/2 mv² = 0.5 × 2 × 9 = 9 J."
            }
        ],
        "hard": [
            {
                "id": "physics_h1",
                "question": "A 2 kg object starts from rest. A 6 N force acts on it for 4 seconds. What is its final velocity?",
                "options": ["6 m/s", "8 m/s", "12 m/s", "24 m/s"],
                "answer": "12 m/s",
                "explanation": "Acceleration = 6/2 = 3 m/s². Final velocity = 0 + 3 × 4 = 12 m/s."
            },
            {
                "id": "physics_h2",
                "question": "A 10 ohm and 15 ohm resistor are connected in parallel. What is their equivalent resistance?",
                "options": ["5 ohms", "6 ohms", "12 ohms", "25 ohms"],
                "answer": "6 ohms",
                "explanation": "1/R = 1/10 + 1/15 = 1/6. Therefore R = 6 ohms."
            },
            {
                "id": "physics_h3",
                "question": "A 5 kg object moves in a circle of radius 2 m at 4 m/s. What is the centripetal force?",
                "options": ["10 N", "20 N", "40 N", "80 N"],
                "answer": "40 N",
                "explanation": "Centripetal force = mv²/r = 5 × 16 / 2 = 40 N."
            }
        ]
    }
}


# --------------------------------------------------
# DATABASE TABLE
# --------------------------------------------------

def ensure_games_table(connection):
    connection.execute("""
        CREATE TABLE IF NOT EXISTS educational_game_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            game_type TEXT NOT NULL,
            difficulty TEXT NOT NULL,
            questions_json TEXT NOT NULL,
            score INTEGER DEFAULT 0,
            correct_answers INTEGER DEFAULT 0,
            total_questions INTEGER NOT NULL,
            xp_earned INTEGER DEFAULT 0,
            status TEXT DEFAULT 'active',
            started_at TEXT DEFAULT CURRENT_TIMESTAMP,
            completed_at TEXT,
            FOREIGN KEY (student_id) REFERENCES students(id)
        )
    """)


# --------------------------------------------------
# REQUEST MODELS
# --------------------------------------------------

class StartGameRequest(BaseModel):
    game_type: Literal["math", "science", "physics"]
    difficulty: Literal["easy", "medium", "hard"]


class SubmittedAnswer(BaseModel):
    question_id: str
    selected_answer: str


class SubmitGameRequest(BaseModel):
    session_id: int
    answers: list[SubmittedAnswer]


# --------------------------------------------------
# START GAME
# --------------------------------------------------

@router.post("/start")
def start_game(
    request: StartGameRequest,
    student: dict = Depends(get_current_student)
):
    connection = get_db_connection()

    try:
        ensure_games_table(connection)

        available = QUESTION_BANK[request.game_type][request.difficulty]

        # A round contains three questions.
        selected = random.sample(available, 3)

        question_ids = [q["id"] for q in selected]

        cursor = connection.execute(
            """
            INSERT INTO educational_game_sessions
            (student_id, game_type, difficulty, questions_json, total_questions)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                student["id"],
                request.game_type,
                request.difficulty,
                json.dumps(question_ids),
                len(selected)
            )
        )

        connection.commit()

        # Never send correct answers to the frontend.
        public_questions = [
            {
                "id": q["id"],
                "question": q["question"],
                "options": q["options"]
            }
            for q in selected
        ]

        return {
            "message": "Educational game started!",
            "session_id": cursor.lastrowid,
            "game_type": request.game_type,
            "difficulty": request.difficulty,
            "total_questions": len(public_questions),
            "questions": public_questions
        }

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


# --------------------------------------------------
# SUBMIT GAME
# --------------------------------------------------

@router.post("/submit")
def submit_game(
    request: SubmitGameRequest,
    student: dict = Depends(get_current_student)
):
    connection = get_db_connection()

    try:
        ensure_games_table(connection)

        session = connection.execute(
            """
            SELECT *
            FROM educational_game_sessions
            WHERE id = ? AND student_id = ?
            """,
            (request.session_id, student["id"])
        ).fetchone()

        if session is None:
            raise HTTPException(
                status_code=404,
                detail="Game session not found."
            )

        if session["status"] != "active":
            raise HTTPException(
                status_code=400,
                detail="This game has already been submitted."
            )

        question_ids = json.loads(session["questions_json"])

        submitted_ids = [
            answer.question_id for answer in request.answers
        ]

        if len(submitted_ids) != len(set(submitted_ids)):
            raise HTTPException(
                status_code=400,
                detail="Duplicate question answers are not allowed."
            )

        if set(submitted_ids) != set(question_ids):
            raise HTTPException(
                status_code=400,
                detail="Please submit an answer for every game question."
            )

        question_lookup = {
            q["id"]: q
            for q in QUESTION_BANK[
                session["game_type"]
            ][session["difficulty"]]
        }

        points_per_answer = {
            "easy": 10,
            "medium": 20,
            "hard": 30
        }[session["difficulty"]]

        results = []
        correct_count = 0
        score = 0

        for submitted in request.answers:
            question = question_lookup.get(submitted.question_id)

            if question is None or submitted.question_id not in question_ids:
                raise HTTPException(
                    status_code=400,
                    detail="Invalid question submitted."
                )

            is_correct = (
                submitted.selected_answer.strip().casefold()
                == question["answer"].casefold()
            )

            earned = points_per_answer if is_correct else 0

            if is_correct:
                correct_count += 1
                score += earned

            results.append({
                "question_id": question["id"],
                "question": question["question"],
                "selected_answer": submitted.selected_answer,
                "correct_answer": question["answer"],
                "is_correct": is_correct,
                "points_earned": earned,
                "explanation": question["explanation"]
            })

        # Award XP based on server-validated score.
        xp_earned = score

        # Update student XP and level.
        connection.execute(
            """
            UPDATE students
            SET xp = xp + ?,
                level = CAST((xp + ?) / 100 AS INTEGER) + 1
            WHERE id = ?
            """,
            (xp_earned, xp_earned, student["id"])
        )

        # Update streak BEFORE inserting today's activity.
        new_streak = update_streak(
            connection,
            student["id"]
        )

        # Record educational game activity.
        connection.execute(
            """
            INSERT INTO activities
            (student_id, activity_type, description, xp_earned)
            VALUES (?, ?, ?, ?)
            """,
            (
                student["id"],
                "educational_game",
                f"Completed {session['game_type'].title()} Challenge",
                xp_earned
            )
        )

        # Mark session completed.
        connection.execute(
            """
            UPDATE educational_game_sessions
            SET score = ?,
                correct_answers = ?,
                xp_earned = ?,
                status = 'completed',
                completed_at = CURRENT_TIMESTAMP
            WHERE id = ?
            """,
            (
                score,
                correct_count,
                xp_earned,
                request.session_id
            )
        )

        # Award eligible badges.
        earned_badges = check_and_award_badges(
            connection,
            student["id"]
        )

        profile = connection.execute(
            """
            SELECT xp, level, streak
            FROM students
            WHERE id = ?
            """,
            (student["id"],)
        ).fetchone()

        connection.commit()

        return {
            "message": "Educational game completed!",
            "game_type": session["game_type"],
            "difficulty": session["difficulty"],
            "total_questions": session["total_questions"],
            "correct_answers": correct_count,
            "score": score,
            "xp_earned": xp_earned,
            "streak": new_streak,
            "level": profile["level"],
            "total_xp": profile["xp"],
            "earned_badges": earned_badges,
            "results": results
        }

    except HTTPException:
        connection.rollback()
        raise

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


# --------------------------------------------------
# GAME HISTORY
# --------------------------------------------------

@router.get("/history")
def get_game_history(
    student: dict = Depends(get_current_student)
):
    connection = get_db_connection()

    try:
        ensure_games_table(connection)

        history = connection.execute(
            """
            SELECT
                id,
                game_type,
                difficulty,
                score,
                correct_answers,
                total_questions,
                xp_earned,
                status,
                started_at,
                completed_at
            FROM educational_game_sessions
            WHERE student_id = ?
            ORDER BY id DESC
            """,
            (student["id"],)
        ).fetchall()

        return {
            "history": [dict(row) for row in history]
        }

    finally:
        connection.close()
