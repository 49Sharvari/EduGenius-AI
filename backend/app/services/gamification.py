
from datetime import date, timedelta


def update_streak(connection, student_id):
    today = date.today()

    last_activity = connection.execute(
        """
        SELECT created_at
        FROM activities
        WHERE student_id = ?
        ORDER BY id DESC
        LIMIT 1
        """,
        (student_id,)
    ).fetchone()

    student = connection.execute(
        "SELECT streak FROM students WHERE id = ?",
        (student_id,)
    ).fetchone()

    current_streak = student["streak"]

    if last_activity is None:
        new_streak = 1
    else:
        last_date = date.fromisoformat(
            last_activity["created_at"][:10]
        )

        if last_date == today:
            new_streak = current_streak
        elif last_date == today - timedelta(days=1):
            new_streak = current_streak + 1
        else:
            new_streak = 1

    connection.execute(
        "UPDATE students SET streak = ? WHERE id = ?",
        (new_streak, student_id)
    )

    return new_streak


def check_and_award_badges(connection, student_id):
    student = connection.execute(
        "SELECT * FROM students WHERE id = ?",
        (student_id,)
    ).fetchone()

    activity_count = connection.execute(
        """
        SELECT COUNT(*) AS total
        FROM activities
        WHERE student_id = ?
        """,
        (student_id,)
    ).fetchone()["total"]

    correct_count = connection.execute(
        """
        SELECT COUNT(*) AS total
        FROM quiz_attempts
        WHERE student_id = ? AND is_correct = 1
        """,
        (student_id,)
    ).fetchone()["total"]

    earned_badges = []

    rules = [
        ("First Steps", activity_count >= 1),
        ("Quiz Explorer", activity_count >= 5),
        ("Rising Star", student["xp"] >= 100),
        ("Dedicated Learner", student["streak"] >= 3),
        ("Knowledge Seeker", correct_count >= 10)
    ]

    for badge_name, condition in rules:
        if not condition:
            continue

        badge = connection.execute(
            "SELECT id FROM badges WHERE name = ?",
            (badge_name,)
        ).fetchone()

        if badge is None:
            continue

        existing = connection.execute(
            """
            SELECT id FROM student_badges
            WHERE student_id = ? AND badge_id = ?
            """,
            (student_id, badge["id"])
        ).fetchone()

        if existing is None:
            connection.execute(
                """
                INSERT INTO student_badges (student_id, badge_id)
                VALUES (?, ?)
                """,
                (student_id, badge["id"])
            )

            earned_badges.append(badge_name)

    return earned_badges
