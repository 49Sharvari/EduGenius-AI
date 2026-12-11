
from getpass import getpass

from .database import get_db_connection
from .security import verify_password

connection = get_db_connection()

student = connection.execute(
    "SELECT password_hash FROM students WHERE email = ?",
    ("demo@edugenius.com",)
).fetchone()

connection.close()

if student is None:
    print("Student account not found.")

elif not student["password_hash"]:
    print("No password hash found.")

else:
    entered_password = getpass("Enter your registered password: ")

    if verify_password(entered_password, student["password_hash"]):
        print("SUCCESS: Password is correct!")
    else:
        print("FAILED: Password does not match.")
