
import { useEffect, useState } from "react";

import SubjectsManagement from "./SubjectsManagement";
import QuizManagement from "./QuizManagement";
import PhysicsQuestManagement from "./PhysicsQuestManagement";
import Analytics from "./Analytics";

import "./AdminDashboard.css";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

function AdminDashboard({ admin, onLogout }) {
  const [activePage, setActivePage] = useState("Overview");

  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [activities, setActivities] = useState([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("edugenius_token");

  // ==========================================
  // API REQUEST
  // ==========================================

  async function apiRequest(endpoint) {
    const response = await fetch(`${API_URL}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.detail || "Unable to load admin data.");
    }

    return data;
  }

  // ==========================================
  // LOAD DASHBOARD DATA
  // ==========================================

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const [statsData, studentsData, activityData] =
        await Promise.all([
          apiRequest("/admin/dashboard/stats"),
          apiRequest("/admin/students?limit=50&offset=0"),
          apiRequest("/admin/recent-activity?limit=10"),
        ]);

      setStats(statsData.stats);
      setStudents(studentsData.students || []);
      setActivities(activityData.activities || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  // ==========================================
  // SIDEBAR NAVIGATION
  // ==========================================

  const navigation = [
    { name: "Overview", icon: "⌂" },
    { name: "Students", icon: "♙" },
    { name: "Subjects", icon: "▤" },
    { name: "Quiz Management", icon: "☷" },
    { name: "Physics Quest", icon: "⚡" },
    { name: "AI Tutor", icon: "✦" },
    { name: "Analytics", icon: "▥" },
    { name: "Settings", icon: "⚙" },
  ];

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  const statCards = [
    {
      title: "Total Students",
      value: stats?.total_students ?? 0,
      icon: "♙",
      color: "purple",
    },
    {
      title: "Total Admins",
      value: stats?.total_admins ?? 0,
      icon: "♛",
      color: "blue",
    },
    {
      title: "Subjects",
      value: stats?.total_subjects ?? 0,
      icon: "▤",
      color: "pink",
    },
    {
      title: "Quiz Questions",
      value: stats?.total_questions ?? 0,
      icon: "☷",
      color: "orange",
    },
    {
      title: "Physics Questions",
      value: stats?.total_physics_questions ?? 0,
      icon: "⚡",
      color: "green",
    },
    {
      title: "Completed Games",
      value: stats?.completed_games ?? 0,
      icon: "🏆",
      color: "purple",
    },
  ];

  const filteredStudents = students.filter((student) => {
    const term = search.toLowerCase();

    return (
      (student.name || "").toLowerCase().includes(term) ||
      (student.email || "").toLowerCase().includes(term)
    );
  });

  // ==========================================
  // OVERVIEW PAGE
  // ==========================================

  function renderOverview() {
    return (
      <>
        <div className="admin-welcome">
          <div>
            <span className="admin-eyebrow">ADMINISTRATION</span>

            <h1>
              Welcome back, {admin?.name || "Admin"}!
            </h1>

            <p>
              Here's what's happening across your EduGenius platform.
            </p>
          </div>

          <button
            className="admin-refresh"
            onClick={loadDashboard}
          >
            ↻ Refresh Data
          </button>
        </div>

        {loading ? (
          <div className="admin-loading">
            Loading dashboard data...
          </div>
        ) : (
          <>
            <div className="admin-stats-grid">
              {statCards.map((card) => (
                <div
                  className="admin-stat-card"
                  key={card.title}
                >
                  <div className={`admin-stat-icon ${card.color}`}>
                    {card.icon}
                  </div>

                  <div>
                    <p>{card.title}</p>
                    <h2>{card.value.toLocaleString()}</h2>
                  </div>
                </div>
              ))}
            </div>

            <div className="admin-content-grid">
              {/* RECENT STUDENTS */}

              <section className="admin-panel">
                <div className="admin-panel-heading">
                  <div>
                    <h2>Recent Students</h2>
                    <p>Recently registered student accounts</p>
                  </div>

                  <button
                    onClick={() => setActivePage("Students")}
                  >
                    View All →
                  </button>
                </div>

                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Email</th>
                        <th>Level</th>
                        <th>XP</th>
                      </tr>
                    </thead>

                    <tbody>
                      {students.slice(0, 5).map((student) => (
                        <tr key={student.id}>
                          <td>{student.name}</td>
                          <td>{student.email}</td>
                          <td>{student.level}</td>
                          <td>{student.xp}</td>
                        </tr>
                      ))}

                      {students.length === 0 && (
                        <tr>
                          <td colSpan="4">
                            No students registered yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* RECENT ACTIVITY */}

              <section className="admin-panel">
                <div className="admin-panel-heading">
                  <div>
                    <h2>Recent Activity</h2>
                    <p>Latest learning activities</p>
                  </div>
                </div>

                <div className="admin-activity-list">
                  {activities.length > 0 ? (
                    activities.slice(0, 6).map((activity) => (
                      <div
                        className="admin-activity-item"
                        key={activity.id}
                      >
                        <div className="admin-activity-icon">
                          ✦
                        </div>

                        <div>
                          <strong>{activity.student_name}</strong>

                          <p>
                            {activity.description ||
                              activity.activity_type}
                          </p>

                          <small>
                            {activity.xp_earned} XP earned
                          </small>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="admin-empty">
                      No recent activity available.
                    </p>
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </>
    );
  }

  // ==========================================
  // STUDENTS PAGE
  // ==========================================

  function renderStudents() {
    return (
      <section className="admin-panel admin-students-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Student Management</h2>
            <p>
              View registered student accounts and their progress.
            </p>
          </div>

          <span className="admin-count">
            {filteredStudents.length} Students
          </span>
        </div>

        <input
          className="admin-search"
          type="search"
          placeholder="Search by student name or email..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Student Name</th>
                <th>Email</th>
                <th>XP</th>
                <th>Level</th>
                <th>Streak</th>
                <th>Joined</th>
              </tr>
            </thead>

            <tbody>
              {filteredStudents.map((student) => (
                <tr key={student.id}>
                  <td>#{student.id}</td>
                  <td>{student.name}</td>
                  <td>{student.email}</td>
                  <td>{student.xp}</td>
                  <td>{student.level}</td>
                  <td>{student.streak}</td>
                  <td>
                    {student.created_at
                      ? new Date(
                          student.created_at
                        ).toLocaleDateString()
                      : "—"}
                  </td>
                </tr>
              ))}

              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan="7">
                    No matching students found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  // ==========================================
  // PLACEHOLDER PAGES
  // ==========================================

  function renderPlaceholder() {
    const descriptions = {
      "AI Tutor":
        "Monitor AI Tutor usage and learning interactions.",

      Settings:
        "Manage your administrator account and preferences.",
    };

    return (
      <section className="admin-panel admin-coming-soon">
        <div className="admin-coming-icon">✦</div>

        <h2>{activePage}</h2>

        <p>{descriptions[activePage]}</p>

        <span>
          Management tools are coming in the next development phase.
        </span>
      </section>
    );
  }

  // ==========================================
  // ADMIN PROFILE
  // ==========================================

  const initials = (admin?.name || "A")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  // ==========================================
  // MAIN ADMIN DASHBOARD
  // ==========================================

  return (
    <div className="admin-layout">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-icon">E</span>

          <div>
            <strong>EduGenius</strong>
            <small>ADMIN PANEL</small>
          </div>
        </div>

        <div className="admin-nav-label">
          MAIN MENU
        </div>

        <nav className="admin-navigation">
          {navigation.map((item) => (
            <button
              key={item.name}
              className={
                activePage === item.name
                  ? "admin-nav-item active"
                  : "admin-nav-item"
              }
              onClick={() => {
                setActivePage(item.name);
                setError("");
              }}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">
              {initials}
            </div>

            <div>
              <strong>
                {admin?.name || "Administrator"}
              </strong>

              <small>Administrator</small>
            </div>
          </div>

          <button
            className="admin-logout"
            onClick={onLogout}
          >
            ↪ Logout
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="admin-main">

        <header className="admin-topbar">
          <div>
            <span>EduGenius / Admin</span>
            <h2>{activePage}</h2>
          </div>

          <div className="admin-topbar-right">
            <span className="admin-status">
              <i />
              System Online
            </span>

            <div className="admin-top-avatar">
              {initials}
            </div>
          </div>
        </header>

        <div className="admin-page-content">

          {error && (
            <div className="admin-error">
              {error}

              <button onClick={loadDashboard}>
                Retry
              </button>
            </div>
          )}

          {/* OVERVIEW */}

          {activePage === "Overview" && renderOverview()}

          {/* STUDENTS */}

          {activePage === "Students" && (
            loading ? (
              <div className="admin-loading">
                Loading students...
              </div>
            ) : (
              renderStudents()
            )
          )}

          {/* SUBJECTS MANAGEMENT */}

          {activePage === "Subjects" && (
            <SubjectsManagement />
          )}

          {/* QUIZ MANAGEMENT */}

          {activePage === "Quiz Management" && (
            <QuizManagement />
          )}

          {/* PHYSICS QUEST MANAGEMENT */}

          {activePage === "Physics Quest" && (
            <PhysicsQuestManagement />
          )}

          {/* ANALYTICS */}

          {activePage === "Analytics" && (
            <Analytics />
          )}

          {/* AI TUTOR AND SETTINGS */}

          {["AI Tutor", "Settings"].includes(activePage) &&
            renderPlaceholder()}

          <footer className="admin-footer">
            EduGenius Admin Panel © 2026
          </footer>

        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;
