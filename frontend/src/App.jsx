
import { useState, useEffect } from "react";

import Auth from "./Auth";
import PhysicsQuest from "./PhysicsQuest";
import AdminDashboard from "./AdminDashboard";
import AITutor from "./AITutor";
import PhysicsLab from "./PhysicsLab";
import Games from "./games/Games";
import ChemistryLab from "./ChemistryLab";
import XPProgressBar from "./XPProgressBar";
import MyLearning from "./MyLearning";
import PersonalizedLearning from "./PersonalizedLearning";
import AdaptiveQuizzes from "./AdaptiveQuizzes";
import MyProgress from "./MyProgress";

import {
  getMyProfile,
  getPhysicsQuestHistory,
  getToken,
  logoutStudent,
} from "./api";

import "./App.css";

function App() {
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [student, setStudent] = useState(null);
  const [completedGames, setCompletedGames] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const menuItems = [
    { name: "Dashboard", icon: "⌂" },
    { name: "My Learning", icon: "▣" },
    { name: "Learning Path", icon: "🎯" },
    { name: "Adaptive Quizzes", icon: "📝" },
    { name: "Physics Quest", icon: "⚡" },
    { name: "AI Tutor", icon: "✦" },
    { name: "My Progress", icon: "📊" },
    { name: "Games", icon: "🎮" },
  ];

  // Load authenticated user information.
  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      const token = getToken();

      if (!token) {
        if (isMounted) {
          setStudent(null);
          setCompletedGames(0);
          setLoading(false);
        }
        return;
      }

      try {
        const profile = await getMyProfile();

        if (!isMounted) return;

        setStudent(profile);

        // Redirect administrators to their dashboard.
        if (profile.role === "admin") {
          setActiveTab("Admin");
          setLoading(false);
          return;
        }

        // Load student game history.
        const history = await getPhysicsQuestHistory();

        if (!isMounted) return;

        const completed = (history.history || []).filter(
          (game) => game.status === "completed"
        ).length;

        setCompletedGames(completed);
        setError("");
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load account information.");
          setStudent(null);
          setCompletedGames(0);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  // Logout.
  function handleLogout() {
    logoutStudent();
    setStudent(null);
    setCompletedGames(0);
    setError("");
    setActiveTab("Auth");
  }

  // Handle successful login or registration.
  function handleAuthSuccess(userData) {
    setStudent(userData);
    setError("");

    if (userData.role === "admin") {
      setActiveTab("Admin");
    } else {
      setActiveTab("Dashboard");
    }

    setRefreshKey((previous) => previous + 1);
  }

  const studentName = student?.name || "Guest Student";

  const initials = studentName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Authentication page.
  if (activeTab === "Auth") {
    return (
      <Auth
        onAuthSuccess={handleAuthSuccess}
        onBack={() => setActiveTab("Dashboard")}
      />
    );
  }

  // Administrator dashboard.
  if (activeTab === "Admin") {
    if (!student || student.role !== "admin") {
      return (
        <div className="app">
          <main className="main-content">
            <section className="section">
              <h2>Administrator access required</h2>
              <button
                className="primary-button"
                onClick={() => setActiveTab("Auth")}
              >
                Login
              </button>
            </section>
          </main>
        </div>
      );
    }

    return (
      <AdminDashboard
        admin={student}
        onLogout={handleLogout}
      />
    );
  }

  // Physics Quest page.
  if (activeTab === "Physics Quest") {
    return (
      <PhysicsQuest
        onBack={() => setActiveTab("Dashboard")}
        onGameComplete={() => {
          setRefreshKey((previous) => previous + 1);
        }}
      />
    );
  }

  // Educational Games page.
if (activeTab === "Games") {
  return (
    <Games
      onOpenPhysics={() => setActiveTab("Physics Lab")}
      onOpenChemistry={() => setActiveTab("Chemistry Lab")}
      onBackToDashboard={() => {
        setActiveTab("Dashboard");
        setRefreshKey((previous) => previous + 1);
      }}
    />
  );
}

  // AI Tutor page.
  if (activeTab === "AI Tutor") {
    if (!student || student.role !== "student") {
      return (
        <div className="app">
          <main className="main-content">
            <section className="section">
              <h2>Student login required</h2>
              <p>Please log in to use EduGenius AI Tutor.</p>
              <button
                className="primary-button"
                onClick={() => setActiveTab("Auth")}
              >
                Login
              </button>
            </section>
          </main>
        </div>
      );
    }

    return (
      <AITutor
        onBack={() => setActiveTab("Dashboard")}
      />
    );
  }

  // Physics Lab page.
if (activeTab === "Physics Lab") {
  return (
    <PhysicsLab
      onBack={() => setActiveTab("Games")}
    />
  );
}

  // Chemistry Lab page.
  if (activeTab === "Chemistry Lab") {
    return (
      <ChemistryLab
        onBack={() => setActiveTab("Games")}
      />
    );
  }

  return (
    <div className="app">

      {/* Student Sidebar */}
      <aside className="sidebar">

        <div className="brand">
          <span className="brand-icon">E</span>
          <span>EduGenius</span>
        </div>

        <p className="menu-heading">LEARNING SPACE</p>

        <nav className="sidebar-menu">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={
                activeTab === item.name
                  ? "menu-item active"
                  : "menu-item"
              }
              onClick={() => setActiveTab(item.name)}
            >
              <span className="menu-icon">{item.icon}</span>
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="student-avatar">
            {initials}
          </div>

          <div>
            <strong>{studentName}</strong>
            <p>Student Account</p>
          </div>
        </div>

        <button
          className="menu-item"
          onClick={handleLogout}
        >
          <span className="menu-icon">↪</span>
          <span>Logout</span>
        </button>

      </aside>

      {/* Student Main Content */}
      <main className="main-content">

        <header className="topbar">

          <div>
            <p className="welcome-label">
              YOUR LEARNING SPACE
            </p>
            <h2>EduGenius</h2>
          </div>

          <div className="top-profile">
            <span>
              🔥 Learning streak:{" "}
              {loading || !student ? "--" : student.streak}
            </span>

            <div className="student-avatar">
              {initials}
            </div>
          </div>

        </header>

        {loading && (
          <p className="dashboard-message">
            Loading your student information...
          </p>
        )}

        {activeTab === "Dashboard" ? (
          <>

            {/* Welcome Section */}
            <section className="welcome-card">

              <div className="welcome-content">

                <p>WELCOME TO EDUGENIUS!</p>

                <h1>
                  Learn smarter.
                  <br />
                  Grow faster.
                </h1>

                <span>
                  Your personalized learning journey starts here.
                </span>

                <button
                  className="primary-button"
                  onClick={() => setActiveTab("My Learning")}
                >
                  Explore Learning →
                </button>

              </div>

              <div className="welcome-art">
                🎓
              </div>

            </section>

            {/* Minecraft-style player XP bar */}
            <XPProgressBar
              xp={student?.xp}
              level={student?.level}
              loading={loading}
              isLoggedIn={Boolean(student)}
            />

            {/* Login Notice */}
            {!student && !loading && (
              <div className="login-notice">

                <div className="login-notice-icon">
                  🔐
                </div>

                <div className="login-notice-content">
                  <h3>Welcome to EduGenius!</h3>

                  <p>
                    Please log in to access your personalized
                    learning dashboard and track your progress.
                  </p>
                </div>

                <button
                  className="login-notice-button"
                  onClick={() => setActiveTab("Auth")}
                >
                  Login Now →
                </button>

              </div>
            )}

            {error && (
              <p className="dashboard-message">
                {error}
              </p>
            )}

            {/* Statistics */}
            <section className="stats-grid">

              <div className="stat-card">
                <span>⭐ Total XP</span>
                <h2>{loading || !student ? "--" : student.xp}</h2>
                <p>Total experience points earned</p>
              </div>

              <div className="stat-card">
                <span>🏆 Current Level</span>
                <h2>{loading || !student ? "--" : student.level}</h2>
                <p>Your current learning level</p>
              </div>

              <div className="stat-card">
                <span>🔥 Learning Streak</span>
                <h2>{loading || !student ? "--" : student.streak}</h2>
                <p>Your daily learning activity</p>
              </div>

              <div className="stat-card">
                <span>🎯 Completed Games</span>
                <h2>{loading || !student ? "--" : completedGames}</h2>
                <p>Completed Physics Quest games</p>
              </div>

            </section>

            {/* Learning Features */}
            <section className="section">

              <div className="section-heading">
                <h2>Explore Your Learning Space</h2>
                <p>
                  Choose an activity to continue learning.
                </p>
              </div>

              <div className="feature-grid">

                <div className="feature-card">
                  <div className="feature-icon purple">
                    ⚡
                  </div>

                  <h3>Physics Quest</h3>

                  <p>
                    Test your physics knowledge through
                    interactive challenges.
                  </p>

                  <button
                    onClick={() => setActiveTab("Physics Quest")}
                  >
                    Play Quest →
                  </button>
                </div>

                <div className="feature-card">
                  <div className="feature-icon blue">
                    🎮
                  </div>

                  <h3>Games Arena</h3>

                  <p>
                    Explore Math, Science and Physics challenges,
                    experiments and interactive simulations.
                  </p>

                  <button
                    onClick={() => setActiveTab("Games")}
                  >
                    Explore Games →
                  </button>
                </div>

                <div className="feature-card">
                  <div className="feature-icon orange">
                    🤖
                  </div>

                  <h3>AI Tutor</h3>

                  <p>
                    Get explanations and guidance
                    for difficult concepts.
                  </p>

                  <button
                    onClick={() => setActiveTab("AI Tutor")}
                  >
                    Meet Tutor →
                  </button>
                </div>

              </div>
            </section>

          </>
               ) : activeTab === "My Learning" ? (

  <MyLearning />

) : activeTab === "Learning Path" ? (
  <PersonalizedLearning />
) : activeTab === "Adaptive Quizzes" ? (
  <AdaptiveQuizzes />
) : activeTab === "My Progress" ? (
  <MyProgress />
) : (
          /* Other Student Sections */
          <section className="section page-placeholder">

            <h2>{activeTab}</h2>

            <p>
              This section is being developed.
              It will be connected to the EduGenius backend.
            </p>

            <button
              className="primary-button"
              onClick={() => setActiveTab("Dashboard")}
            >
              ← Back to Dashboard
            </button>

          </section>

        )}

        <footer>
          EduGenius © 2026 | Learn. Play. Discover.
        </footer>

      </main>
    </div>
  );
}

export default App;
