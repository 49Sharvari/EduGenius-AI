
import json

from .database import get_db_connection


def seed_database():
    connection = get_db_connection()

    subjects = [
        ("Mathematics", "Learn mathematics through interactive practice."),
        ("Science", "Explore physics and scientific concepts."),
        ("English", "Improve grammar and language skills.")
    ]

    for name, description in subjects:
        connection.execute(
            """
            INSERT OR IGNORE INTO subjects (name, description)
            VALUES (?, ?)
            """,
            (name, description)
        )

    connection.commit()

    subject_ids = {
        row["name"]: row["id"]
        for row in connection.execute(
            "SELECT id, name FROM subjects"
        ).fetchall()
    }

    topics = [
        ("Algebra", "Learn basic algebra.", "Mathematics"),
        ("Geometry", "Explore shapes and angles.", "Mathematics"),
        ("Motion", "Understand speed, velocity and acceleration.", "Science"),
        ("Newton's Laws", "Learn the laws of motion.", "Science"),
        ("Grammar", "Learn basic English grammar.", "English"),
        ("Vocabulary", "Improve your vocabulary.", "English")
    ]

    for name, description, subject in topics:
        connection.execute(
            """
            INSERT INTO topics (name, description, subject_id)
            SELECT ?, ?, ?
            WHERE NOT EXISTS (
                SELECT 1 FROM topics
                WHERE name = ? AND subject_id = ?
            )
            """,
            (
                name,
                description,
                subject_ids[subject],
                name,
                subject_ids[subject]
            )
        )

    connection.commit()

    topic_ids = {
        (row["name"], row["subject_id"]): row["id"]
        for row in connection.execute(
            "SELECT id, name, subject_id FROM topics"
        ).fetchall()
    }

    questions = [
        (
            "What is the value of x if x + 5 = 12?",
            ["5", "7", "8", "9"],
            "7",
            "Subtract 5 from both sides.",
            "easy", "Algebra", "Mathematics"
        ),
        (
            "What is 8 multiplied by 7?",
            ["48", "54", "56", "64"],
            "56",
            "8 × 7 = 56.",
            "easy", "Algebra", "Mathematics"
        ),
        (
            "How many degrees are in a triangle?",
            ["90", "180", "270", "360"],
            "180",
            "The interior angles of a triangle sum to 180 degrees.",
            "easy", "Geometry", "Mathematics"
        ),
        (
            "What is the SI unit of velocity?",
            ["Metre", "Metre per second", "Newton", "Joule"],
            "Metre per second",
            "Velocity is displacement per unit time.",
            "easy", "Motion", "Science"
        ),
        (
            "What is the formula for speed?",
            ["Distance × Time", "Distance / Time", "Time / Distance", "Mass × Acceleration"],
            "Distance / Time",
            "Speed equals distance divided by time.",
            "easy", "Motion", "Science"
        ),
        (
            "Which law explains inertia?",
            ["Newton's First Law", "Newton's Second Law", "Newton's Third Law", "Law of Gravitation"],
            "Newton's First Law",
            "Newton's First Law is also called the law of inertia.",
            "medium", "Newton's Laws", "Science"
        ),
        (
            "Which word is a noun?",
            ["Quickly", "Beautiful", "Teacher", "Run"],
            ["Quickly", "Beautiful", "Teacher", "Run"][2],
            "Teacher names a person, so it is a noun.",
            "easy", "Grammar", "English"
        ),
        (
            "Choose the correct plural of 'child'.",
            ["Childs", "Children", "Childes", "Childrens"],
            "Children",
            "Children is the irregular plural of child.",
            "easy", "Vocabulary", "English"
        )
    ]

    for question, options, answer, explanation, difficulty, topic, subject in questions:
        topic_id = topic_ids[(topic, subject_ids[subject])]

        connection.execute(
            """
            INSERT INTO questions
            (question_text, options, correct_answer, explanation, difficulty, topic_id)
            SELECT ?, ?, ?, ?, ?, ?
            WHERE NOT EXISTS (
                SELECT 1 FROM questions
                WHERE question_text = ? AND topic_id = ?
            )
            """,
            (
                question,
                json.dumps(options),
                answer,
                explanation,
                difficulty,
                topic_id,
                question,
                topic_id
            )
        )

    connection.commit()
    connection.close()

    print("EduGenius educational content seeded successfully!")


if __name__ == "__main__":
    seed_database()
