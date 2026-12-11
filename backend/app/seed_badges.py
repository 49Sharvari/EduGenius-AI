
from .database import get_db_connection


BADGES = [
    (
        "First Steps",
        "Complete your first learning activity.",
        "🌱"
    ),
    (
        "Quiz Explorer",
        "Attempt five quiz questions.",
        "📚"
    ),
    (
        "Rising Star",
        "Earn 100 XP.",
        "⭐"
    ),
    (
        "Dedicated Learner",
        "Maintain a three-day learning streak.",
        "🔥"
    ),
    (
        "Knowledge Seeker",
        "Answer ten questions correctly.",
        "🏆"
    )
]


def seed_badges():
    connection = get_db_connection()

    try:
        for name, description, icon in BADGES:
            connection.execute(
                """
                INSERT INTO badges (name, description, icon)
                SELECT ?, ?, ?
                WHERE NOT EXISTS (
                    SELECT 1 FROM badges WHERE name = ?
                )
                """,
                (name, description, icon, name)
            )

        connection.commit()
        print("EduGenius badges added successfully!")

    finally:
        connection.close()


if __name__ == "__main__":
    seed_badges()
