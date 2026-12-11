# EduGenius – AI-Powered Personalized Learning Platform 🎓

**Making learning smarter, interactive and personalized.**

EduGenius is an AI-powered personalized learning platform designed to make education more engaging through adaptive learning, educational games, interactive science simulations and intelligent learning assistance.

Our goal is to create a platform that understands students' learning progress, identifies knowledge gaps and recommends suitable learning activities based on their performance.

## 🌟 Problem Statement

Traditional learning platforms often provide the same learning experience to every student, regardless of their individual understanding, learning speed or knowledge gaps.

Students may struggle to identify weak topics, lose motivation during repetitive learning and lack opportunities to explore scientific concepts interactively.

## 💡 Our Solution

EduGenius aims to provide a personalized learning experience through:

- Adaptive quizzes that evaluate student performance.
- Personalized learning recommendations.
- Educational games that make learning engaging.
- Interactive scientific simulations.
- An AI educational tutor.
- Gamification through XP, levels, streaks and achievement badges.

## 🚀 Key Features

### Implemented Backend Features

- **Student Authentication:** Student registration, login and protected API endpoints.
- **Subject Management:** Organized subjects and educational topics.
- **Adaptive Quiz System:** Topic-based quizzes with answer evaluation.
- **Learning Progress Tracking:** Knowledge mastery estimation using a Bayesian Knowledge Tracing-inspired approach.
- **Personalized Recommendations:** Recommendations based on recorded learning progress.
- **Gamification:** XP points, levels, learning streaks and achievement badges.
- **Quiz History:** Records student answers and performance.
- **Leaderboard:** Ranks students based on experience points.

### Planned Features

- Interactive Physics Quest educational games.
- Projectile Motion science simulation.
- AI-powered educational tutor.
- Personalized student dashboard.
- Complete React frontend.
- Frontend and backend integration.

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| Database | SQLite |
| ORM / Database Toolkit | SQLAlchemy (planned/current integration as applicable) |
| Data Validation | Pydantic |
| Authentication | JWT and password hashing |
| Learning Model | BKT-inspired mastery tracking |
| API Testing | Swagger UI |
| Frontend | React, JavaScript, CSS (planned) |
| Version Control | Git and GitHub |

## 🏗️ Project Structure

```text
EduGenius-AI/
│
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   ├── auth.py
│   │   │   ├── subjects.py
│   │   │   ├── quizzes.py
│   │   │   ├── recommendations.py
│   │   │   └── gamification.py
│   │   │
│   │   ├── services/
│   │   │   ├── learning_engine.py
│   │   │   ├── recommendation.py
│   │   │   └── gamification.py
│   │   │
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── security.py
│   │   └── main.py
│   │
│   └── requirements.txt
│
├── docs/
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/49Sharvari/EduGenius-AI.git
```

### 2. Navigate to the Project

```bash
cd EduGenius-AI
```

### 3. Create a Virtual Environment

```bash
cd backend
python -m venv .venv
```

### 4. Activate the Environment

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

### 5. Install Dependencies

```bash
pip install -r requirements.txt
```

### 6. Start the Backend Server

```bash
python -m uvicorn app.main:app --reload
```

### 7. Open API Documentation

Visit:

http://127.0.0.1:8000/docs

Use Swagger UI to explore and test the available APIs.

## 🧠 How Personalized Learning Works

1. A student registers and logs in.
2. The student selects a subject and topic.
3. The student attempts an adaptive quiz.
4. The platform evaluates the submitted answers.
5. The learning engine updates the student's estimated topic mastery.
6. The recommendation engine suggests learning activities.
7. The gamification system awards XP and tracks progress.

## 🎯 Project Goals

- Make personalized education accessible and engaging.
- Encourage consistent learning through gamification.
- Identify student knowledge gaps.
- Improve conceptual understanding through interactive simulations.
- Provide a more adaptive learning experience.

## 👥 Team

**EduGenius Development Team**

A four-member student development team working on an AI-powered educational platform.

## 📌 Current Development Status

EduGenius is currently under active development.

The backend foundation, authentication, quiz functionality, learning progress tracking, recommendations and gamification APIs have been implemented. The frontend, educational games, interactive simulations and tutor are planned for upcoming development stages.

## 🔮 Future Scope

- More advanced adaptive learning algorithms.
- AI-based conversational tutoring.
- More interactive mathematics and science simulations.
- Personalized learning analytics.
- Additional educational subjects and languages.
- Deployment as a scalable web application.

---

**EduGenius – Learn Smarter. Play Better. Grow Further. 🚀**