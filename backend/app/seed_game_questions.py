
import json

from app.database import get_db_connection


QUESTIONS = [
    # ================= EASY =================

    {
        "question_text": "What is the SI unit of force?",
        "options": ["Joule", "Newton", "Watt", "Pascal"],
        "correct_answer": "Newton",
        "explanation": "Force is measured in Newtons (N).",
        "difficulty": "easy",
        "points": 10
    },
    {
        "question_text": "What is the approximate acceleration due to gravity on Earth?",
        "options": ["4.9 m/s²", "9.8 m/s²", "15 m/s²", "20 m/s²"],
        "correct_answer": "9.8 m/s²",
        "explanation": "Earth's gravitational acceleration is approximately 9.8 m/s².",
        "difficulty": "easy",
        "points": 10
    },
    {
        "question_text": "Which instrument measures temperature?",
        "options": ["Barometer", "Thermometer", "Ammeter", "Voltmeter"],
        "correct_answer": "Thermometer",
        "explanation": "A thermometer measures temperature.",
        "difficulty": "easy",
        "points": 10
    },
    {
        "question_text": "What is the SI unit of energy?",
        "options": ["Newton", "Joule", "Watt", "Ampere"],
        "correct_answer": "Joule",
        "explanation": "Energy is measured in Joules (J).",
        "difficulty": "easy",
        "points": 10
    },
    {
        "question_text": "Which law states that an object remains at rest or in uniform motion unless acted upon by an external force?",
        "options": [
            "Newton's First Law",
            "Newton's Second Law",
            "Newton's Third Law",
            "Law of Gravitation"
        ],
        "correct_answer": "Newton's First Law",
        "explanation": "Newton's First Law is also called the law of inertia.",
        "difficulty": "easy",
        "points": 10
    },

    # ================= MEDIUM =================

    {
        "question_text": "A car travels 100 metres in 5 seconds. What is its average speed?",
        "options": ["10 m/s", "15 m/s", "20 m/s", "25 m/s"],
        "correct_answer": "20 m/s",
        "explanation": "Speed = Distance / Time = 100 / 5 = 20 m/s.",
        "difficulty": "medium",
        "points": 20
    },
    {
        "question_text": "A force of 20 N acts on a mass of 5 kg. What is the acceleration?",
        "options": ["2 m/s²", "4 m/s²", "5 m/s²", "10 m/s²"],
        "correct_answer": "4 m/s²",
        "explanation": "Newton's Second Law: a = F/m = 20/5 = 4 m/s².",
        "difficulty": "medium",
        "points": 20
    },
    {
        "question_text": "What is the kinetic energy of a 2 kg object moving at 3 m/s?",
        "options": ["6 J", "9 J", "12 J", "18 J"],
        "correct_answer": "9 J",
        "explanation": "KE = 1/2 × m × v² = 1/2 × 2 × 9 = 9 J.",
        "difficulty": "medium",
        "points": 20
    },
    {
        "question_text": "Which quantity remains constant for an ideal projectile when air resistance is ignored?",
        "options": [
            "Horizontal velocity",
            "Vertical velocity",
            "Vertical acceleration",
            "Total speed"
        ],
        "correct_answer": "Horizontal velocity",
        "explanation": "Without air resistance, horizontal acceleration is zero.",
        "difficulty": "medium",
        "points": 20
    },
    {
        "question_text": "What happens to the gravitational force between two objects if the distance between them doubles?",
        "options": [
            "It doubles",
            "It becomes half",
            "It becomes one-fourth",
            "It becomes four times"
        ],
        "correct_answer": "It becomes one-fourth",
        "explanation": "Gravitational force follows the inverse-square law.",
        "difficulty": "medium",
        "points": 20
    },

    # ================= HARD =================

    {
        "question_text": "A projectile is launched at 20 m/s at an angle of 30 degrees. What is its initial vertical velocity? (Take sin 30° = 0.5)",
        "options": ["5 m/s", "10 m/s", "15 m/s", "20 m/s"],
        "correct_answer": "10 m/s",
        "explanation": "Vertical velocity = u sin θ = 20 × 0.5 = 10 m/s.",
        "difficulty": "hard",
        "points": 30
    },
    {
        "question_text": "An object of mass 4 kg is lifted to a height of 5 m. What is its potential energy? (Take g = 10 m/s²)",
        "options": ["100 J", "150 J", "200 J", "250 J"],
        "correct_answer": "200 J",
        "explanation": "PE = mgh = 4 × 10 × 5 = 200 J.",
        "difficulty": "hard",
        "points": 30
    },
    {
        "question_text": "A 10 kg object experiences a net force of 50 N. What is its acceleration?",
        "options": ["2 m/s²", "5 m/s²", "10 m/s²", "50 m/s²"],
        "correct_answer": "5 m/s²",
        "explanation": "Acceleration = Force / Mass = 50 / 10 = 5 m/s².",
        "difficulty": "hard",
        "points": 30
    },
    {
        "question_text": "A body moving at 10 m/s comes to rest in 5 seconds. What is its acceleration?",
        "options": ["-2 m/s²", "-5 m/s²", "2 m/s²", "5 m/s²"],
        "correct_answer": "-2 m/s²",
        "explanation": "a = (Final velocity - Initial velocity) / Time = (0 - 10)/5 = -2 m/s².",
        "difficulty": "hard",
        "points": 30
    },
    {
        "question_text": "If the mass of one object doubles while the distance between two objects remains constant, what happens to their gravitational force?",
        "options": [
            "It becomes half",
            "It doubles",
            "It becomes four times",
            "It remains unchanged"
        ],
        "correct_answer": "It doubles",
        "explanation": "Gravitational force is directly proportional to the product of the two masses.",
        "difficulty": "hard",
        "points": 30
    }
]


def seed_game_questions():
    connection = get_db_connection()

    try:
        existing = connection.execute(
            "SELECT COUNT(*) AS total FROM game_questions"
        ).fetchone()["total"]

        if existing > 0:
            print(f"Question bank already contains {existing} questions.")
            print("No duplicate questions inserted.")
            return

        for question in QUESTIONS:
            connection.execute(
                """
                INSERT INTO game_questions (
                    question_text,
                    options,
                    correct_answer,
                    explanation,
                    difficulty,
                    points
                )
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    question["question_text"],
                    json.dumps(question["options"]),
                    question["correct_answer"],
                    question["explanation"],
                    question["difficulty"],
                    question["points"]
                )
            )

        connection.commit()

        print("Physics Quest question bank created successfully!")
        print("Total questions added:", len(QUESTIONS))

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


if __name__ == "__main__":
    seed_game_questions()
