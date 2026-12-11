
from app.database import get_db_connection

connection = get_db_connection()

try:
    tables = connection.execute(
        """
        SELECT name
        FROM sqlite_master
        WHERE type = 'table'
        AND name LIKE 'game_%'
        ORDER BY name
        """
    ).fetchall()

    print("\n===== PHYSICS QUEST DATABASE TABLES =====")

    for table in tables:
        print("SUCCESS:", table["name"])

    if len(tables) == 3:
        print("\nPhysics Quest database setup verified!")
    else:
        print("\nExpected 3 game tables, found:", len(tables))

finally:
    connection.close()
