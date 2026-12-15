
from fastapi import APIRouter, Depends, Query, HTTPException

from ..database import get_db_connection
from .auth import get_current_admin


router = APIRouter(
    prefix="/admin",
    tags=["Admin Dashboard"]
)


# =========================================================
# DASHBOARD STATISTICS
# =========================================================

@router.get("/dashboard/stats")
def get_dashboard_stats(
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        stats = {
            "total_students": connection.execute(
                "SELECT COUNT(*) FROM students WHERE role = 'student'"
            ).fetchone()[0],

            "total_admins": connection.execute(
                "SELECT COUNT(*) FROM students WHERE role = 'admin'"
            ).fetchone()[0],

            "total_subjects": connection.execute(
                "SELECT COUNT(*) FROM subjects"
            ).fetchone()[0],

            "total_topics": connection.execute(
                "SELECT COUNT(*) FROM topics"
            ).fetchone()[0],

            "total_questions": connection.execute(
                "SELECT COUNT(*) FROM questions"
            ).fetchone()[0],

            "total_physics_questions": connection.execute(
                "SELECT COUNT(*) FROM game_questions"
            ).fetchone()[0],

            "completed_games": connection.execute(
                """
                SELECT COUNT(*)
                FROM game_sessions
                WHERE status = 'completed'
                """
            ).fetchone()[0],

            "total_quiz_attempts": connection.execute(
                "SELECT COUNT(*) FROM quiz_attempts"
            ).fetchone()[0]
        }

        return {
            "message": "Admin dashboard statistics loaded",
            "admin": admin["name"],
            "stats": stats
        }

    finally:
        connection.close()


# =========================================================
# STUDENT MANAGEMENT
# =========================================================

@router.get("/students")
def get_students(
    search: str = Query(default="", max_length=100),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        search_term = f"%{search.strip()}%"

        total = connection.execute(
            """
            SELECT COUNT(*)
            FROM students
            WHERE role = 'student'
            AND (name LIKE ? OR email LIKE ?)
            """,
            (search_term, search_term)
        ).fetchone()[0]

        rows = connection.execute(
            """
            SELECT
                id,
                name,
                email,
                xp,
                level,
                streak,
                created_at
            FROM students
            WHERE role = 'student'
            AND (name LIKE ? OR email LIKE ?)
            ORDER BY id DESC
            LIMIT ? OFFSET ?
            """,
            (search_term, search_term, limit, offset)
        ).fetchall()

        return {
            "total": total,
            "students": [dict(row) for row in rows]
        }

    finally:
        connection.close()


# =========================================================
# RECENT STUDENT ACTIVITY
# =========================================================

@router.get("/recent-activity")
def get_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        rows = connection.execute(
            """
            SELECT
                activities.id,
                activities.activity_type,
                activities.description,
                activities.xp_earned,
                activities.created_at,
                students.name AS student_name,
                students.email AS student_email

            FROM activities

            JOIN students
                ON activities.student_id = students.id

            ORDER BY activities.created_at DESC
            LIMIT ?
            """,
            (limit,)
        ).fetchall()

        return {
            "activities": [dict(row) for row in rows]
        }

    finally:
        connection.close()


# =========================================================
# ANALYTICS OVERVIEW
# =========================================================

@router.get("/analytics/overview")
def get_analytics_overview(
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        quiz = connection.execute(
            """
            SELECT
                COUNT(*) AS total_attempts,
                COALESCE(SUM(is_correct), 0) AS correct_answers,
                COALESCE(AVG(time_taken), 0) AS average_time
            FROM quiz_attempts
            """
        ).fetchone()

        total_attempts = quiz["total_attempts"]
        correct_answers = quiz["correct_answers"]

        accuracy = (
            round((correct_answers / total_attempts) * 100, 2)
            if total_attempts else 0
        )

        mastery = connection.execute(
            """
            SELECT
                COUNT(*) AS total_records,
                COALESCE(AVG(mastery_probability), 0)
                    AS average_mastery
            FROM topic_mastery
            """
        ).fetchone()

        games = connection.execute(
            """
            SELECT
                COUNT(*) AS total_sessions,

                SUM(
                    CASE
                        WHEN status = 'completed' THEN 1
                        ELSE 0
                    END
                ) AS completed_sessions,

                COALESCE(SUM(xp_earned), 0) AS total_xp

            FROM game_sessions
            """
        ).fetchone()

        total_games = games["total_sessions"]
        completed_games = games["completed_sessions"] or 0

        completion_rate = (
            round((completed_games / total_games) * 100, 2)
            if total_games else 0
        )

        activity = connection.execute(
            """
            SELECT
                COUNT(*) AS total_activities,
                COALESCE(SUM(xp_earned), 0) AS total_activity_xp
            FROM activities
            """
        ).fetchone()

        return {
            "quiz": {
                "total_attempts": total_attempts,
                "correct_answers": correct_answers,
                "incorrect_answers": total_attempts - correct_answers,
                "accuracy_percentage": accuracy,
                "average_time_seconds": round(
                    quiz["average_time"] or 0, 2
                )
            },

            "mastery": {
                "total_topic_records": mastery["total_records"],
                "average_mastery_percentage": round(
                    (mastery["average_mastery"] or 0) * 100, 2
                )
            },

            "physics_quest": {
                "total_sessions": total_games,
                "completed_sessions": completed_games,
                "completion_rate": completion_rate,
                "total_xp_earned": games["total_xp"]
            },

            "activity": {
                "total_activities": activity["total_activities"],
                "total_xp_earned": activity["total_activity_xp"]
            }
        }

    finally:
        connection.close()


# =========================================================
# QUIZ PERFORMANCE ANALYTICS
# =========================================================

@router.get("/analytics/quiz-performance")
def get_quiz_performance(
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        overall = connection.execute(
            """
            SELECT
                COUNT(*) AS total_attempts,
                COALESCE(SUM(is_correct), 0) AS correct_answers,
                COALESCE(AVG(time_taken), 0) AS average_time
            FROM quiz_attempts
            """
        ).fetchone()

        daily = connection.execute(
            """
            SELECT
                substr(attempted_at, 1, 10) AS date,
                COUNT(*) AS attempts,
                SUM(is_correct) AS correct_answers
            FROM quiz_attempts
            GROUP BY substr(attempted_at, 1, 10)
            ORDER BY date DESC
            LIMIT 7
            """
        ).fetchall()

        topics = connection.execute(
            """
            SELECT
                t.id AS topic_id,
                t.name AS topic_name,
                COUNT(qa.id) AS total_attempts,
                COALESCE(SUM(qa.is_correct), 0)
                    AS correct_answers

            FROM topics t

            LEFT JOIN questions q
                ON q.topic_id = t.id

            LEFT JOIN quiz_attempts qa
                ON qa.question_id = q.id

            GROUP BY t.id, t.name
            ORDER BY total_attempts DESC
            """
        ).fetchall()

        total = overall["total_attempts"]
        correct = overall["correct_answers"]

        return {
            "total_attempts": total,
            "correct_answers": correct,
            "incorrect_answers": total - correct,

            "accuracy_percentage": round(
                (correct / total) * 100, 2
            ) if total else 0,

            "average_time_seconds": round(
                overall["average_time"] or 0, 2
            ),

            "daily_performance": [
                dict(row) for row in reversed(daily)
            ],

            "topic_performance": [
                dict(row) for row in topics
            ]
        }

    finally:
        connection.close()


# =========================================================
# TOPIC MASTERY ANALYTICS
# =========================================================

@router.get("/analytics/topic-mastery")
def get_topic_mastery(
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        topics = connection.execute(
            """
            SELECT
                tm.id,
                tm.student_id,
                s.name AS student_name,
                t.id AS topic_id,
                t.name AS topic_name,
                sub.name AS subject_name,
                tm.mastery_probability,
                tm.questions_attempted,
                tm.correct_answers,
                tm.last_updated

            FROM topic_mastery tm

            JOIN students s
                ON s.id = tm.student_id

            JOIN topics t
                ON t.id = tm.topic_id

            JOIN subjects sub
                ON sub.id = t.subject_id

            ORDER BY tm.mastery_probability DESC
            """
        ).fetchall()

        subject_summary = connection.execute(
            """
            SELECT
                sub.id AS subject_id,
                sub.name AS subject_name,
                COUNT(tm.id) AS mastery_records,

                COALESCE(AVG(tm.mastery_probability), 0)
                    AS average_mastery,

                COALESCE(SUM(tm.questions_attempted), 0)
                    AS questions_attempted,

                COALESCE(SUM(tm.correct_answers), 0)
                    AS correct_answers

            FROM subjects sub

            LEFT JOIN topics t
                ON t.subject_id = sub.id

            LEFT JOIN topic_mastery tm
                ON tm.topic_id = t.id

            GROUP BY sub.id, sub.name
            ORDER BY sub.name
            """
        ).fetchall()

        topic_data = []

        for row in topics:
            item = dict(row)

            item["mastery_percentage"] = round(
                (item["mastery_probability"] or 0) * 100, 2
            )

            topic_data.append(item)

        subject_data = []

        for row in subject_summary:
            item = dict(row)

            item["average_mastery_percentage"] = round(
                (item["average_mastery"] or 0) * 100, 2
            )

            subject_data.append(item)

        return {
            "total_records": len(topic_data),
            "topics": topic_data,
            "subjects": subject_data
        }

    finally:
        connection.close()


# =========================================================
# PHYSICS QUEST ANALYTICS
# =========================================================

@router.get("/analytics/physics-quest")
def get_physics_quest_analytics(
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        overall = connection.execute(
            """
            SELECT
                COUNT(*) AS total_sessions,
                COALESCE(SUM(correct_answers), 0) AS total_correct,
                COALESCE(SUM(total_questions), 0) AS total_questions,
                COALESCE(SUM(score), 0) AS total_score,
                COALESCE(SUM(xp_earned), 0) AS total_xp,

                SUM(
                    CASE
                        WHEN status = 'completed' THEN 1
                        ELSE 0
                    END
                ) AS completed_sessions

            FROM game_sessions
            """
        ).fetchone()

        difficulty = connection.execute(
            """
            SELECT
                difficulty,
                COUNT(*) AS total_sessions,

                SUM(
                    CASE
                        WHEN status = 'completed' THEN 1
                        ELSE 0
                    END
                ) AS completed_sessions,

                COALESCE(SUM(score), 0) AS total_score,
                COALESCE(SUM(xp_earned), 0) AS total_xp

            FROM game_sessions

            GROUP BY difficulty
            ORDER BY difficulty
            """
        ).fetchall()

        student_performance = connection.execute(
            """
            SELECT
                s.id AS student_id,
                s.name AS student_name,
                COUNT(gs.id) AS total_sessions,

                SUM(
                    CASE
                        WHEN gs.status = 'completed' THEN 1
                        ELSE 0
                    END
                ) AS completed_sessions,

                COALESCE(SUM(gs.score), 0) AS total_score,
                COALESCE(SUM(gs.xp_earned), 0) AS total_xp

            FROM students s

            JOIN game_sessions gs
                ON gs.student_id = s.id

            WHERE s.role = 'student'

            GROUP BY s.id, s.name
            ORDER BY total_xp DESC
            """
        ).fetchall()

        total_questions = overall["total_questions"] or 0
        total_correct = overall["total_correct"] or 0

        return {
            "overview": {
                "total_sessions": overall["total_sessions"],
                "completed_sessions": overall["completed_sessions"] or 0,
                "total_questions": total_questions,
                "correct_answers": total_correct,

                "accuracy_percentage": round(
                    (total_correct / total_questions) * 100, 2
                ) if total_questions else 0,

                "total_score": overall["total_score"],
                "total_xp": overall["total_xp"]
            },

            "difficulty_breakdown": [
                dict(row) for row in difficulty
            ],

            "student_performance": [
                dict(row) for row in student_performance
            ]
        }

    finally:
        connection.close()


# =========================================================
# ALL STUDENTS - INDIVIDUAL ANALYTICS SUMMARY
# =========================================================

@router.get("/analytics/students")
def get_all_student_analytics(
    search: str = Query(default="", max_length=100),
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:
        search_term = f"%{search.strip()}%"

        rows = connection.execute(
            """
            SELECT
                s.id AS student_id,
                s.name AS student_name,
                s.email,
                s.xp,
                s.level,
                s.streak,

                (
                    SELECT COUNT(*)
                    FROM quiz_attempts qa
                    WHERE qa.student_id = s.id
                ) AS total_quiz_attempts,

                (
                    SELECT COALESCE(SUM(qa.is_correct), 0)
                    FROM quiz_attempts qa
                    WHERE qa.student_id = s.id
                ) AS correct_answers,

                (
                    SELECT ROUND(
                        100.0 * COALESCE(SUM(qa.is_correct), 0)
                        / NULLIF(COUNT(*), 0), 2
                    )
                    FROM quiz_attempts qa
                    WHERE qa.student_id = s.id
                ) AS quiz_accuracy_percentage,

                (
                    SELECT ROUND(COALESCE(AVG(qa.time_taken), 0), 2)
                    FROM quiz_attempts qa
                    WHERE qa.student_id = s.id
                ) AS average_time_seconds,

                (
                    SELECT COUNT(*)
                    FROM topic_mastery tm
                    WHERE tm.student_id = s.id
                ) AS topic_records,

                (
                    SELECT ROUND(
                        COALESCE(AVG(tm.mastery_probability), 0) * 100,
                        2
                    )
                    FROM topic_mastery tm
                    WHERE tm.student_id = s.id
                ) AS average_mastery_percentage,

                (
                    SELECT COUNT(*)
                    FROM game_sessions gs
                    WHERE gs.student_id = s.id
                ) AS total_game_sessions,

                (
                    SELECT COUNT(*)
                    FROM game_sessions gs
                    WHERE gs.student_id = s.id
                    AND gs.status = 'completed'
                ) AS completed_game_sessions,

                (
                    SELECT COALESCE(SUM(gs.xp_earned), 0)
                    FROM game_sessions gs
                    WHERE gs.student_id = s.id
                ) AS physics_quest_xp,

                (
                    SELECT COUNT(*)
                    FROM activities a
                    WHERE a.student_id = s.id
                ) AS total_activities

            FROM students s

            WHERE s.role = 'student'
            AND (s.name LIKE ? OR s.email LIKE ?)

            ORDER BY s.id DESC
            """,
            (search_term, search_term)
        ).fetchall()

        students = []

        for row in rows:
            item = dict(row)

            total_games = item["total_game_sessions"]
            completed_games = item["completed_game_sessions"]

            item["game_completion_percentage"] = round(
                (completed_games / total_games) * 100, 2
            ) if total_games else 0

            # Replace NULL values for students with no attempts.
            for key in [
                "quiz_accuracy_percentage",
                "average_time_seconds",
                "average_mastery_percentage"
            ]:
                if item[key] is None:
                    item[key] = 0

            students.append(item)

        return {
            "total_students": len(students),
            "students": students
        }

    finally:
        connection.close()


# =========================================================
# INDIVIDUAL STUDENT DETAILED ANALYTICS REPORT
# =========================================================

@router.get("/analytics/students/{student_id}")
def get_student_analytics(
    student_id: int,
    admin: dict = Depends(get_current_admin)
):
    connection = get_db_connection()

    try:

        # -----------------------------------------
        # STUDENT INFORMATION
        # -----------------------------------------

        student = connection.execute(
            """
            SELECT
                id,
                name,
                email,
                xp,
                level,
                streak,
                created_at

            FROM students

            WHERE id = ?
            AND role = 'student'
            """,
            (student_id,)
        ).fetchone()

        if not student:
            raise HTTPException(
                status_code=404,
                detail="Student not found."
            )

        # -----------------------------------------
        # QUIZ SUMMARY
        # -----------------------------------------

        quiz_summary = connection.execute(
            """
            SELECT
                COUNT(*) AS total_attempts,
                COALESCE(SUM(is_correct), 0) AS correct_answers,
                COALESCE(AVG(time_taken), 0) AS average_time

            FROM quiz_attempts

            WHERE student_id = ?
            """,
            (student_id,)
        ).fetchone()

        total_attempts = quiz_summary["total_attempts"]
        correct_answers = quiz_summary["correct_answers"]

        quiz_accuracy = round(
            (correct_answers / total_attempts) * 100, 2
        ) if total_attempts else 0

        # -----------------------------------------
        # STUDENT QUIZ HISTORY
        # -----------------------------------------

        quiz_history = connection.execute(
            """
            SELECT
                qa.id AS attempt_id,
                qa.question_id,
                q.question_text,
                qa.selected_answer,
                qa.is_correct,
                qa.time_taken,
                qa.attempted_at,
                q.difficulty,
                t.id AS topic_id,
                t.name AS topic_name,
                sub.name AS subject_name

            FROM quiz_attempts qa

            JOIN questions q
                ON q.id = qa.question_id

            JOIN topics t
                ON t.id = q.topic_id

            JOIN subjects sub
                ON sub.id = t.subject_id

            WHERE qa.student_id = ?

            ORDER BY qa.attempted_at DESC
            LIMIT 50
            """,
            (student_id,)
        ).fetchall()

        # -----------------------------------------
        # STUDENT TOPIC MASTERY
        # -----------------------------------------

        mastery_rows = connection.execute(
            """
            SELECT
                tm.id,
                t.id AS topic_id,
                t.name AS topic_name,
                sub.name AS subject_name,
                tm.mastery_probability,

                ROUND(
                    tm.mastery_probability * 100, 2
                ) AS mastery_percentage,

                tm.questions_attempted,
                tm.correct_answers,
                tm.last_updated

            FROM topic_mastery tm

            JOIN topics t
                ON t.id = tm.topic_id

            JOIN subjects sub
                ON sub.id = t.subject_id

            WHERE tm.student_id = ?

            ORDER BY tm.mastery_probability ASC
            """,
            (student_id,)
        ).fetchall()

        mastery_records = [
            dict(row) for row in mastery_rows
        ]

        average_mastery = round(
            sum(
                row["mastery_probability"] or 0
                for row in mastery_records
            ) / len(mastery_records) * 100, 2
        ) if mastery_records else 0

        weak_topics = [
            row for row in mastery_records
            if (row["mastery_percentage"] or 0) < 50
        ]

        # -----------------------------------------
        # PHYSICS QUEST SUMMARY
        # -----------------------------------------

        game_summary = connection.execute(
            """
            SELECT
                COUNT(*) AS total_sessions,

                COALESCE(
                    SUM(
                        CASE
                            WHEN status = 'completed' THEN 1
                            ELSE 0
                        END
                    ), 0
                ) AS completed_sessions,

                COALESCE(SUM(correct_answers), 0)
                    AS correct_answers,

                COALESCE(SUM(total_questions), 0)
                    AS total_questions,

                COALESCE(SUM(score), 0) AS total_score,

                COALESCE(SUM(xp_earned), 0) AS total_xp

            FROM game_sessions

            WHERE student_id = ?
            """,
            (student_id,)
        ).fetchone()

        total_games = game_summary["total_sessions"]
        completed_games = game_summary["completed_sessions"]

        game_completion_rate = round(
            (completed_games / total_games) * 100, 2
        ) if total_games else 0

        # -----------------------------------------
        # PHYSICS QUEST HISTORY
        # -----------------------------------------

        game_history = connection.execute(
            """
            SELECT
                id AS session_id,
                difficulty,
                total_questions,
                correct_answers,
                score,
                xp_earned,
                status,
                started_at,
                completed_at

            FROM game_sessions

            WHERE student_id = ?

            ORDER BY started_at DESC
            LIMIT 50
            """,
            (student_id,)
        ).fetchall()

        # -----------------------------------------
        # STUDENT LEARNING ACTIVITY SUMMARY
        # -----------------------------------------

        activity_summary = connection.execute(
            """
            SELECT
                COUNT(*) AS total_activities,
                COALESCE(SUM(xp_earned), 0) AS total_xp

            FROM activities

            WHERE student_id = ?
            """,
            (student_id,)
        ).fetchone()

        # -----------------------------------------
        # STUDENT ACTIVITY HISTORY
        # -----------------------------------------

        activity_history = connection.execute(
            """
            SELECT
                id,
                activity_type,
                description,
                xp_earned,
                created_at

            FROM activities

            WHERE student_id = ?

            ORDER BY created_at DESC
            LIMIT 50
            """,
            (student_id,)
        ).fetchall()

        # -----------------------------------------
        # FINAL STUDENT REPORT
        # -----------------------------------------

        return {
            "student": dict(student),

            "quiz": {
                "total_attempts": total_attempts,
                "correct_answers": correct_answers,
                "incorrect_answers": total_attempts - correct_answers,
                "accuracy_percentage": quiz_accuracy,

                "average_time_seconds": round(
                    quiz_summary["average_time"] or 0, 2
                ),

                "history": [
                    dict(row) for row in quiz_history
                ]
            },

            "mastery": {
                "total_topic_records": len(mastery_records),
                "average_mastery_percentage": average_mastery,
                "weak_topics": weak_topics,
                "topics": mastery_records
            },

            "physics_quest": {
                "total_sessions": total_games,
                "completed_sessions": completed_games,
                "completion_rate": game_completion_rate,
                "correct_answers": game_summary["correct_answers"],
                "total_questions": game_summary["total_questions"],
                "total_score": game_summary["total_score"],
                "total_xp": game_summary["total_xp"],

                "history": [
                    dict(row) for row in game_history
                ]
            },

            "activity": {
                "total_activities": activity_summary["total_activities"],
                "total_xp_earned": activity_summary["total_xp"],

                "history": [
                    dict(row) for row in activity_history
                ]
            }
        }

    finally:
        connection.close()
