
from .database import get_db_connection

connection = get_db_connection()

students = connection.execute(
    "SELECT id, name, email, password_hash FROM students"
).fetchall()

print("\nRegistered Students:")

for student in students:
    print("ID:", student["id"])
    print("Name:", student["name"])
    print("Email:", student["email"])
    print("Password hash exists:", bool(student["password_hash"]))
    print("----------------------")

connection.close()
