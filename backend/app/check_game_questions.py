
from app.database import get_db_connection

connection = get_db_connection()

try:
    questions = connection.execute(
        """
        SELECT difficulty, COUNT(*) AS total
        FROM game_questions
        GROUP BY difficulty
        ORDER BY
            CASE difficulty
                WHEN 'easy' THEN 1
                WHEN 'medium' THEN 2
                WHEN 'hard' THEN 3
            END
        """
    ).fetchall()

    print("\n===== PHYSICS QUEST QUESTION BANK =====")

    for row in questions:
        print(f"{row['difficulty'].upper()}: {row['total']} questions")

    total = connection.execute(
        "SELECT COUNT(*) AS total FROM game_questions"
    ).fetchone()["total"]

    print("\nTOTAL QUESTIONS:", total)

finally:
    connection.close()
