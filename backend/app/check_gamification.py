
from .database import get_db_connection

connection = get_db_connection()

tables = ["students", "activities", "badges", "student_badges"]

for table in tables:
    print(f"\n===== {table.upper()} =====")

    columns = connection.execute(
        f"PRAGMA table_info({table})"
    ).fetchall()

    for column in columns:
        print(column["name"], "-", column["type"])

connection.close()
