
from .database import get_db_connection

connection = get_db_connection()

print("\n===== SUBJECTS =====")

subjects = connection.execute(
    "SELECT * FROM subjects"
).fetchall()

for subject in subjects:
    print(subject["id"], subject["name"])

print("\n===== TOPICS =====")

topics = connection.execute(
    "SELECT * FROM topics"
).fetchall()

for topic in topics:
    print(topic["id"], topic["name"])

print("\n===== QUESTIONS =====")

questions = connection.execute(
    "SELECT COUNT(*) AS total FROM questions"
).fetchone()

print("Total questions:", questions["total"])

connection.close()
