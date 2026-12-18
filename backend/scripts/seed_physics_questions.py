
import json
import sqlite3

from app.database import get_db_connection


QUESTIONS = [
    # EASY — 10 points
    (
        "What is the SI unit of force?",
        ["Joule", "Newton", "Watt", "Pascal"],
        "Newton",
        "Force is measured in Newtons (N), named after Isaac Newton.",
        "easy", 10
    ),
    (
        "What is the SI unit of speed?",
        ["Metre", "Second", "Metre per second", "Kilogram"],
        "Metre per second",
        "Speed is distance travelled per unit time, measured in m/s.",
        "easy", 10
    ),
    (
        "Which force pulls objects towards Earth?",
        ["Magnetic force", "Friction", "Gravity", "Tension"],
        "Gravity",
        "Gravity is the attractive force between objects with mass.",
        "easy", 10
    ),
    (
        "What is the SI unit of mass?",
        ["Newton", "Kilogram", "Metre", "Joule"],
        "Kilogram",
        "The kilogram (kg) is the SI base unit of mass.",
        "easy", 10
    ),
    (
        "Which instrument measures temperature?",
        ["Barometer", "Thermometer", "Ammeter", "Voltmeter"],
        "Thermometer",
        "A thermometer measures the temperature of an object or substance.",
        "easy", 10
    ),
    (
        "What is the speed of light approximately in vacuum?",
        ["300,000 km/s", "30 km/s", "3,000 km/s", "150 km/s"],
        "300,000 km/s",
        "Light travels at approximately 3 × 10^8 metres per second in vacuum.",
        "easy", 10
    ),
    (
        "Which form of energy is stored in a stretched spring?",
        ["Chemical energy", "Elastic potential energy", "Sound energy", "Nuclear energy"],
        "Elastic potential energy",
        "A stretched or compressed spring stores elastic potential energy.",
        "easy", 10
    ),
    (
        "What happens to an object when the net force on it is zero?",
        ["It must stop immediately", "Its velocity remains constant", "It always accelerates", "Its mass becomes zero"],
        "Its velocity remains constant",
        "According to Newton's first law, zero net force means no acceleration.",
        "easy", 10
    ),
    (
        "Which particle has a negative electric charge?",
        ["Proton", "Neutron", "Electron", "Photon"],
        "Electron",
        "Electrons carry a negative elementary electric charge.",
        "easy", 10
    ),
    (
        "Which type of mirror is commonly used as a rear-view mirror in vehicles?",
        ["Plane mirror", "Convex mirror", "Concave mirror", "Parabolic mirror"],
        "Convex mirror",
        "A convex mirror provides a wider field of view.",
        "easy", 10
    ),

    # MEDIUM — 20 points
    (
        "A car travels 100 metres in 5 seconds. What is its average speed?",
        ["10 m/s", "20 m/s", "25 m/s", "50 m/s"],
        "20 m/s",
        "Average speed = distance / time = 100 / 5 = 20 m/s.",
        "medium", 20
    ),
    (
        "A 5 kg object accelerates at 2 m/s². What is the net force?",
        ["2.5 N", "7 N", "10 N", "15 N"],
        "10 N",
        "Using F = ma, force = 5 × 2 = 10 N.",
        "medium", 20
    ),
    (
        "What is the kinetic energy of a 2 kg object moving at 3 m/s?",
        ["6 J", "9 J", "12 J", "18 J"],
        "9 J",
        "Kinetic energy = 1/2 × mass × velocity² = 0.5 × 2 × 9 = 9 J.",
        "medium", 20
    ),
    (
        "A 12 V battery is connected to a 4 ohm resistor. What current flows?",
        ["2 A", "3 A", "4 A", "48 A"],
        "3 A",
        "Ohm's law: I = V/R = 12/4 = 3 A.",
        "medium", 20
    ),
    (
        "What is the momentum of a 4 kg object moving at 5 m/s?",
        ["9 kg m/s", "10 kg m/s", "20 kg m/s", "25 kg m/s"],
        "20 kg m/s",
        "Momentum = mass × velocity = 4 × 5 = 20 kg m/s.",
        "medium", 20
    ),
    (
        "A wave has frequency 50 Hz and wavelength 4 m. What is its speed?",
        ["12.5 m/s", "46 m/s", "100 m/s", "200 m/s"],
        "200 m/s",
        "Wave speed = frequency × wavelength = 50 × 4 = 200 m/s.",
        "medium", 20
    ),
    (
        "What is the work done by a 10 N force moving an object 5 m in the force direction?",
        ["2 J", "15 J", "50 J", "100 J"],
        "50 J",
        "Work = force × displacement = 10 × 5 = 50 J.",
        "medium", 20
    ),
    (
        "An object is dropped from rest. What is its approximate speed after 2 seconds? Ignore air resistance.",
        ["9.8 m/s", "19.6 m/s", "29.4 m/s", "39.2 m/s"],
        "19.6 m/s",
        "Using v = u + gt, v = 0 + 9.8 × 2 = 19.6 m/s.",
        "medium", 20
    ),
    (
        "Two resistors of 2 ohms and 3 ohms are connected in series. What is their total resistance?",
        ["1 ohm", "2.5 ohms", "5 ohms", "6 ohms"],
        "5 ohms",
        "In series, resistances add: 2 + 3 = 5 ohms.",
        "medium", 20
    ),
    (
        "What is the acceleration of an object moving with constant velocity?",
        ["0 m/s²", "1 m/s²", "9.8 m/s²", "It depends on mass"],
        "0 m/s²",
        "Acceleration is the rate of change of velocity. Constant velocity means zero acceleration.",
        "medium", 20
    ),

    # HARD — 30 points
    (
        "A 2 kg object initially at rest is acted on by a constant 6 N force for 4 seconds. What is its final velocity?",
        ["6 m/s", "8 m/s", "12 m/s", "24 m/s"],
        "12 m/s",
        "Acceleration = F/m = 6/2 = 3 m/s². Final velocity = 0 + 3 × 4 = 12 m/s.",
        "hard", 30
    ),
    (
        "A projectile is launched at 20 m/s at 30 degrees above the horizontal. What is its horizontal velocity component? Use cos 30° = 0.866.",
        ["10 m/s", "14.32 m/s", "17.32 m/s", "20 m/s"],
        "17.32 m/s",
        "Horizontal velocity = u cos θ = 20 × 0.866 = 17.32 m/s.",
        "hard", 30
    ),
    (
        "A 1000 kg car moving at 20 m/s is brought to rest. What is the magnitude of the change in momentum?",
        ["1,000 kg m/s", "10,000 kg m/s", "20,000 kg m/s", "40,000 kg m/s"],
        "20,000 kg m/s",
        "Change in momentum = final momentum - initial momentum = 0 - 1000 × 20. Its magnitude is 20,000 kg m/s.",
        "hard", 30
    ),
    (
        "A 10 ohm resistor and a 15 ohm resistor are connected in parallel. What is the equivalent resistance?",
        ["5 ohms", "6 ohms", "12 ohms", "25 ohms"],
        "6 ohms",
        "For parallel resistors, 1/R = 1/10 + 1/15 = 5/30. Therefore R = 6 ohms.",
        "hard", 30
    ),
    (
        "A machine performs 600 J of work in 3 seconds. What is its power?",
        ["100 W", "180 W", "200 W", "300 W"],
        "200 W",
        "Power = work / time = 600/3 = 200 W.",
        "hard", 30
    ),
    (
        "A spring with spring constant 200 N/m is compressed by 0.1 m. What elastic potential energy is stored?",
        ["0.5 J", "1 J", "2 J", "10 J"],
        "1 J",
        "Elastic potential energy = 1/2 kx² = 0.5 × 200 × 0.1² = 1 J.",
        "hard", 30
    ),
    (
        "An object has a mass of 2 kg and is raised vertically by 5 m. What is its gain in gravitational potential energy? Use g = 9.8 m/s².",
        ["49 J", "98 J", "100 J", "196 J"],
        "98 J",
        "Potential energy = mgh = 2 × 9.8 × 5 = 98 J.",
        "hard", 30
    ),
    (
        "A wave travels at 340 m/s and has a frequency of 170 Hz. What is its wavelength?",
        ["0.5 m", "1 m", "2 m", "4 m"],
        "2 m",
        "Wavelength = wave speed / frequency = 340/170 = 2 m.",
        "hard", 30
    ),
    (
        "A 2 kg object moving at 6 m/s collides with a stationary 4 kg object. They stick together. What is their common velocity after collision?",
        ["1 m/s", "2 m/s", "3 m/s", "6 m/s"],
        "2 m/s",
        "Conservation of momentum: (2 × 6 + 4 × 0) / (2 + 4) = 12/6 = 2 m/s.",
        "hard", 30
    ),
    (
        "A 5 kg object moves in a circle of radius 2 m at 4 m/s. What is the centripetal force?",
        ["10 N", "20 N", "40 N", "80 N"],
        "40 N",
        "Centripetal force = mv²/r = 5 × 16 / 2 = 40 N.",
        "hard", 30
    ),
]


def seed_questions():
    connection = get_db_connection()

    try:
        inserted = 0
        skipped = 0

        for question in QUESTIONS:
            question_text, options, answer, explanation, difficulty, points = question

            existing = connection.execute(
                "SELECT id FROM game_questions WHERE question_text = ?",
                (question_text,)
            ).fetchone()

            if existing:
                skipped += 1
                continue

            connection.execute(
                """
                INSERT INTO game_questions
                (question_text, options, correct_answer, explanation,
                 difficulty, points, is_active)
                VALUES (?, ?, ?, ?, ?, ?, 1)
                """,
                (
                    question_text,
                    json.dumps(options),
                    answer,
                    explanation,
                    difficulty,
                    points
                )
            )
            inserted += 1

        connection.commit()

        print("\nPhysics Quest question bank setup complete!")
        print("Inserted:", inserted)
        print("Skipped existing:", skipped)

        for row in connection.execute(
            """
            SELECT difficulty, COUNT(*) AS total
            FROM game_questions
            WHERE is_active = 1
            GROUP BY difficulty
            ORDER BY difficulty
            """
        ).fetchall():
            print(f"{row['difficulty']}: {row['total']} active questions")

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


if __name__ == "__main__":
    seed_questions()
