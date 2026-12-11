
import { useState, useEffect } from "react";
import Auth from "./Auth";
import PhysicsQuest from "./PhysicsQuest";
import "./App.css";

import {
  getMyProfile,
  getPhysicsQuestHistory,
  getToken,
} from "./api";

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
    { name: "Physics Quest", icon: "⚡" },
    { name: "Physics Lab", icon: "🔬" },
    { name: "AI Tutor", icon: "✦" },
    { name: "My Progress", icon: "◈" },
  ];

  // Load student profile and Physics Quest history
  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      if (!getToken()) {
        if (isMounted) {
          setStudent(null);
          setCompletedGames(0);
          setError(
            "Please log in to view your student dashboard."
          );
          setLoading(false);
        }
        return;
      }

      try {
        const results = await Promise.allSettled([
          getMyProfile(),
          getPhysicsQuestHistory(),
        ]);

        if (!isMounted) return;

        const profileResult = results[0];
        const historyResult = results[1];

        if (profileResult.status === "fulfilled") {
          setStudent(profileResult.value);
        } else {
          throw profileResult.reason;
        }

        if (historyResult.status === "fulfilled") {
          const history = historyResult.value.history || [];

          const completed = history.filter(
            (game) => game.status === "completed"
          ).length;

          setCompletedGames(completed);
        } else {
          console.error(
            "Could not load Physics Quest history:",
            historyResult.reason
          );
          setCompletedGames(0);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.message || "Unable to load student information."
          );
          setStudent(null);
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

  const studentName = student?.name || "Guest Student";

  const initials = studentName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // Show Login and Registration page
 if (activeTab === "Auth") {
  return (
    <Auth
      onAuthSuccess={(studentData) => {
        setStudent(studentData);
        setError("");
        setActiveTab("Dashboard");
        setRefreshKey((previous) => previous + 1);
      }}
      onBack={() => setActiveTab("Dashboard")}
    />
  );
}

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
  return (
    <div className="app">

      {/* Sidebar */}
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

      </aside>

      {/* Main Content */}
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

            {/* Loading Message */}
            {loading && (
              <p className="dashboard-message">
                Loading your student information...
              </p>
            )}

            {/* Login Notice */}
            {error && (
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

            {/* Statistics */}
            <section className="stats-grid">

              <div className="stat-card">
                <span>⭐ Total XP</span>

                <h2>
                  {loading || !student ? "--" : student.xp}
                </h2>

                <p>Total experience points earned</p>
              </div>

              <div className="stat-card">
                <span>🏆 Current Level</span>

                <h2>
                  {loading || !student ? "--" : student.level}
                </h2>

                <p>Your current learning level</p>
              </div>

              <div className="stat-card">
                <span>🔥 Learning Streak</span>

                <h2>
                  {loading || !student ? "--" : student.streak}
                </h2>

                <p>Your daily learning activity</p>
              </div>

              <div className="stat-card">
                <span>🎯 Completed Games</span>

                <h2>
                  {loading || !student ? "--" : completedGames}
                </h2>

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
                    🔬
                  </div>

                  <h3>Physics Lab</h3>

                  <p>
                    Explore scientific concepts with
                    interactive simulations.
                  </p>

                  <button
                    onClick={() => setActiveTab("Physics Lab")}
                  >
                    Open Lab →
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
        ) : (

          /* Other Sections */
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
