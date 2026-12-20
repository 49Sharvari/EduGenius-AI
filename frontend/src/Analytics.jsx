
import { useEffect, useMemo, useRef, useState } from "react";
import "./Analytics.css";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

// =====================================================
// API REQUEST
// =====================================================

async function apiRequest(endpoint) {
  const token = localStorage.getItem("edugenius_token");

  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.detail || "Unable to load analytics data.");
  }

  return data;
}

// =====================================================
// FORMAT HELPERS
// =====================================================

function formatLabel(value) {
  return String(value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(String(value).replace(" ", "T"));

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
}

// =====================================================
// STAT CARD
// =====================================================

function StatCard({ label, value, suffix = "", icon = "✦" }) {
  return (
    <div className="analytics-stat-card">
      <div className="analytics-stat-icon">{icon}</div>

      <div className="analytics-stat-content">
        <span>{label}</span>
        <strong>
          {typeof value === "number"
            ? value.toLocaleString()
            : value ?? "—"}
          {suffix}
        </strong>
      </div>
    </div>
  );
}

// =====================================================
// REUSABLE TABLE
// =====================================================

function ReportTable({ columns, rows, emptyMessage }) {
  if (!rows || rows.length === 0) {
    return (
      <p className="analytics-empty">
        {emptyMessage || "No records available."}
      </p>
    );
  }

  return (
    <div className="analytics-table-wrap">
      <table className="analytics-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>{column.label}</th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row, index) => (
            <tr
              key={
                row.id ??
                row.attempt_id ??
                row.session_id ??
                index
              }
            >
              {columns.map((column) => (
                <td key={column.key}>
                  {column.render
                    ? column.render(row[column.key], row)
                    : row[column.key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// =====================================================
// SECTION CONTAINER
// =====================================================

function Section({ title, description, children }) {
  return (
    <section className="analytics-panel">
      <div className="analytics-section-heading">
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>

      {children}
    </section>
  );
}

// =====================================================
// BAR GRAPH
// =====================================================

function BarGraph({
  title,
  items,
  emptyMessage = "No graph data available.",
}) {
  const maxValue = Math.max(
    1,
    ...items.map((item) => Number(item.value) || 0)
  );

  return (
    <div className="analytics-graph">
      <h3>{title}</h3>

      {items.length === 0 ? (
        <p className="analytics-empty">{emptyMessage}</p>
      ) : (
        items.map((item, index) => {
          const value = Number(item.value) || 0;
          const width = Math.max(0, (value / maxValue) * 100);

          return (
            <div
              className="analytics-bar-row"
              key={`${item.label}-${index}`}
            >
              <div className="analytics-bar-info">
                <span>{item.label}</span>
                <strong>
                  {value.toLocaleString()}
                  {item.suffix || ""}
                </strong>
              </div>

              <div className="analytics-bar-track">
                <div
                  className={`analytics-bar-fill ${item.color || ""}`}
                  style={{ width: `${width}%` }}
                />
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

// =====================================================
// INDIVIDUAL STUDENT GRAPHS
// =====================================================

function StudentGraphs({ quiz, mastery, physics, activity }) {
  const quizItems = [
    {
      label: "Correct Answers",
      value: quiz.correct_answers || 0,
      color: "graph-purple",
    },
    {
      label: "Incorrect Answers",
      value: quiz.incorrect_answers || 0,
      color: "graph-red",
    },
  ];

  const masteryItems = (mastery.topics || []).map((topic) => ({
    label: topic.topic_name,
    value: topic.mastery_percentage || 0,
    suffix: "%",
    color: "graph-purple",
  }));

  const completed = physics.completed_sessions || 0;
  const incomplete = Math.max(
    0,
    (physics.total_sessions || 0) - completed
  );

  const gameItems = [
    {
      label: "Completed Sessions",
      value: completed,
      color: "graph-green",
    },
    {
      label: "Incomplete Sessions",
      value: incomplete,
      color: "graph-orange",
    },
  ];

  const xpItems = [
    {
      label: "Physics Quest XP",
      value: physics.total_xp || 0,
      color: "graph-purple",
    },
    {
      label: "Activity XP",
      value: activity.total_xp_earned || 0,
      color: "graph-blue",
    },
  ];

  return (
    <div className="analytics-graphs-grid">
      <BarGraph
        title="Quiz Answer Performance"
        items={quizItems}
      />

      <BarGraph
        title="Topic-wise Mastery"
        items={masteryItems}
        emptyMessage="No topic mastery records for this student yet."
      />

      <BarGraph
        title="Physics Quest Sessions"
        items={gameItems}
      />

      <BarGraph
        title="XP Distribution"
        items={xpItems}
      />
    </div>
  );
}

// =====================================================
// MAIN ANALYTICS COMPONENT
// =====================================================

function Analytics() {
  const reportRef = useRef(null);

  // Platform analytics
  const [overview, setOverview] = useState(null);
  const [quizReport, setQuizReport] = useState(null);
  const [masteryReport, setMasteryReport] = useState(null);
  const [physicsReport, setPhysicsReport] = useState(null);

  // Student analytics
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [studentReport, setStudentReport] = useState(null);

  // UI state
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [studentLoading, setStudentLoading] = useState(false);
  const [error, setError] = useState("");
  const [studentError, setStudentError] = useState("");

  // =====================================================
  // LOAD ALL PLATFORM ANALYTICS
  // =====================================================

  async function loadPlatformAnalytics() {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.all([
        apiRequest("/admin/analytics/overview"),
        apiRequest("/admin/analytics/quiz-performance"),
        apiRequest("/admin/analytics/topic-mastery"),
        apiRequest("/admin/analytics/physics-quest"),
        apiRequest("/admin/analytics/students"),
      ]);

      setOverview(results[0]);
      setQuizReport(results[1]);
      setMasteryReport(results[2]);
      setPhysicsReport(results[3]);

      const studentList = results[4].students || [];

      setStudents(studentList);

      setSelectedStudentId((current) => {
        if (
          current &&
          studentList.some(
            (student) =>
              String(student.student_id) === String(current)
          )
        ) {
          return current;
        }

        return studentList.length > 0
          ? String(studentList[0].student_id)
          : "";
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // =====================================================
  // LOAD INDIVIDUAL STUDENT REPORT
  // =====================================================

  async function loadStudentReport(studentId) {
    if (!studentId) {
      setStudentReport(null);
      return;
    }

    setStudentLoading(true);
    setStudentError("");
    setStudentReport(null);

    try {
      const data = await apiRequest(
        `/admin/analytics/students/${studentId}`
      );

      setStudentReport(data);

    } catch (err) {
      setStudentError(err.message);
    } finally {
      setStudentLoading(false);
    }
  }

  useEffect(() => {
    loadPlatformAnalytics();
  }, []);

  useEffect(() => {
    if (selectedStudentId) {
      loadStudentReport(selectedStudentId);
    } else {
      setStudentReport(null);
    }
  }, [selectedStudentId]);

  // =====================================================
  // SEARCH STUDENTS
  // =====================================================

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return students;

    return students.filter((student) =>
      [
        student.student_name,
        student.email,
        String(student.student_id),
      ].some((value) =>
        String(value || "").toLowerCase().includes(term)
      )
    );
  }, [students, search]);

  const selectedStudent = students.find(
    (student) =>
      String(student.student_id) === String(selectedStudentId)
  );

  // =====================================================
  // VIEW STUDENT REPORT
  // =====================================================

  function viewStudentReport(studentId) {
    setSelectedStudentId(String(studentId));

    requestAnimationFrame(() => {
      reportRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  // =====================================================
  // DATA SHORTCUTS
  // =====================================================

  const quiz = overview?.quiz || {};
  const mastery = overview?.mastery || {};
  const physics = overview?.physics_quest || {};
  const activity = overview?.activity || {};

  const detailStudent = studentReport?.student || {};
  const detailQuiz = studentReport?.quiz || {};
  const detailMastery = studentReport?.mastery || {};
  const detailPhysics = studentReport?.physics_quest || {};
  const detailActivity = studentReport?.activity || {};

  // =====================================================
  // PAGE UI
  // =====================================================

  return (
    <div className="analytics-page">

      {/* PAGE HEADER */}

      <div className="analytics-heading">
        <div>
          <span className="analytics-eyebrow">
            PLATFORM INSIGHTS
          </span>

          <h1>Analytics Dashboard</h1>

          <p>
            Understand platform performance and individual student progress.
          </p>
        </div>

        <button
          className="analytics-refresh"
          onClick={loadPlatformAnalytics}
          disabled={loading}
        >
          {loading ? "Loading..." : "↻ Refresh Analytics"}
        </button>
      </div>

      {error && (
        <div className="analytics-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="analytics-loading">
          Loading platform analytics...
        </div>
      ) : (
        <>
          {/* =================================================
              PLATFORM OVERVIEW
          ================================================= */}

          <div className="analytics-block-heading">
            <div>
              <h2>Platform Overview</h2>
              <p>Combined statistics from all students.</p>
            </div>
          </div>

          <div className="analytics-summary-grid">
            <StatCard
              label="Quiz Attempts"
              value={quiz.total_attempts ?? 0}
              icon="☷"
            />

            <StatCard
              label="Quiz Accuracy"
              value={quiz.accuracy_percentage ?? 0}
              suffix="%"
              icon="✓"
            />

            <StatCard
              label="Average Mastery"
              value={mastery.average_mastery_percentage ?? 0}
              suffix="%"
              icon="◎"
            />

            <StatCard
              label="Physics Sessions"
              value={physics.total_sessions ?? 0}
              icon="⚡"
            />

            <StatCard
              label="Completed Games"
              value={physics.completed_sessions ?? 0}
              icon="🏆"
            />

            <StatCard
              label="Total Activities"
              value={activity.total_activities ?? 0}
              icon="✦"
            />
          </div>

          <div className="analytics-summary-grid analytics-summary-secondary">
            <StatCard
              label="Correct Answers"
              value={quiz.correct_answers ?? 0}
              icon="✓"
            />

            <StatCard
              label="Incorrect Answers"
              value={quiz.incorrect_answers ?? 0}
              icon="✕"
            />

            <StatCard
              label="Average Answer Time"
              value={quiz.average_time_seconds ?? 0}
              suffix=" sec"
              icon="◷"
            />

            <StatCard
              label="Game Completion"
              value={physics.completion_rate ?? 0}
              suffix="%"
              icon="◆"
            />

            <StatCard
              label="Physics Quest XP"
              value={physics.total_xp_earned ?? 0}
              icon="⚡"
            />

            <StatCard
              label="Activity XP"
              value={activity.total_xp_earned ?? 0}
              icon="✦"
            />
          </div>

          {/* =================================================
              STUDENT SELECTOR
          ================================================= */}

          <div className="analytics-block-heading student-analytics-heading">
            <div>
              <h2>Individual Student Analytics</h2>

              <p>
                Search for a student and inspect their learning progress.
              </p>
            </div>

            <span className="analytics-student-count">
              {students.length} Students
            </span>
          </div>

          <Section
            title="Find a Student"
            description="Search by student name, email or database ID."
          >
            <div className="analytics-student-selector">
              <input
                type="search"
                className="analytics-search"
                placeholder="Search student name, email or ID..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              <select
                className="analytics-student-select"
                value={selectedStudentId}
                onChange={(event) =>
                  setSelectedStudentId(event.target.value)
                }
              >
                <option value="">Select a student</option>

                {filteredStudents.map((student) => (
                  <option
                    key={student.student_id}
                    value={student.student_id}
                  >
                    ID: {student.student_id} — {student.student_name}
                  </option>
                ))}
              </select>
            </div>

            {filteredStudents.length === 0 && (
              <p className="analytics-empty">
                No students match your search.
              </p>
            )}

            <div className="analytics-table-wrap analytics-student-list">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Name</th>
                    <th>Quiz Accuracy</th>
                    <th>Topic Mastery</th>
                    <th>XP</th>
                    <th>Level</th>
                    <th>Game Completion</th>
                    <th>Report</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student.student_id}>
                      <td>#{student.student_id}</td>

                      <td>
                        <strong>{student.student_name}</strong>

                        <small className="analytics-email">
                          {student.email}
                        </small>
                      </td>

                      <td>
                        {student.quiz_accuracy_percentage ?? 0}%
                      </td>

                      <td>
                        {student.average_mastery_percentage ?? 0}%
                      </td>

                      <td>{student.xp ?? 0}</td>
                      <td>{student.level ?? 1}</td>

                      <td>
                        {student.game_completion_percentage ?? 0}%
                      </td>

                      <td>
                        <button
                          className="analytics-view-button"
                          onClick={() =>
                            viewStudentReport(student.student_id)
                          }
                        >
                          View Report
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan="8">
                        No student records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Section>

          {/* =================================================
              INDIVIDUAL STUDENT REPORT
          ================================================= */}

          {selectedStudentId && (
            <div
              className="analytics-individual-report"
              ref={reportRef}
            >
              <div className="analytics-block-heading">
                <div>
                  <span className="analytics-eyebrow">
                    INDIVIDUAL PERFORMANCE
                  </span>

                  <h2>
                    {selectedStudent?.student_name || "Student Report"}
                  </h2>

                  <p>
                    Student ID: #{selectedStudentId}
                    {selectedStudent?.email
                      ? ` • ${selectedStudent.email}`
                      : ""}
                  </p>
                </div>
              </div>

              {studentError && (
                <div className="analytics-error">
                  {studentError}
                </div>
              )}

              {studentLoading ? (
                <div className="analytics-loading">
                  Loading individual student report...
                </div>
              ) : studentReport ? (
                <>
                  {/* STUDENT PROFILE */}

                  <Section
                    title="Student Profile"
                    description="Account information and learning progress."
                  >
                    <div className="analytics-profile-grid">
                      <div>
                        <span>Student ID</span>
                        <strong>#{detailStudent.id}</strong>
                      </div>

                      <div>
                        <span>Student Name</span>
                        <strong>{detailStudent.name}</strong>
                      </div>

                      <div>
                        <span>Email</span>
                        <strong>{detailStudent.email}</strong>
                      </div>

                      <div>
                        <span>Joined</span>
                        <strong>
                          {formatDate(detailStudent.created_at)}
                        </strong>
                      </div>

                      <div>
                        <span>Total XP</span>
                        <strong>{detailStudent.xp ?? 0}</strong>
                      </div>

                      <div>
                        <span>Level</span>
                        <strong>{detailStudent.level ?? 1}</strong>
                      </div>

                      <div>
                        <span>Learning Streak</span>
                        <strong>
                          {detailStudent.streak ?? 0} days
                        </strong>
                      </div>
                    </div>
                  </Section>

                  {/* INDIVIDUAL PERFORMANCE CARDS */}

                  <div className="analytics-summary-grid">
                    <StatCard
                      label="Quiz Attempts"
                      value={detailQuiz.total_attempts ?? 0}
                      icon="☷"
                    />

                    <StatCard
                      label="Quiz Accuracy"
                      value={detailQuiz.accuracy_percentage ?? 0}
                      suffix="%"
                      icon="✓"
                    />

                    <StatCard
                      label="Topic Mastery"
                      value={detailMastery.average_mastery_percentage ?? 0}
                      suffix="%"
                      icon="◎"
                    />

                    <StatCard
                      label="Game Completion"
                      value={detailPhysics.completion_rate ?? 0}
                      suffix="%"
                      icon="⚡"
                    />

                    <StatCard
                      label="Physics Quest XP"
                      value={detailPhysics.total_xp ?? 0}
                      icon="🏆"
                    />

                    <StatCard
                      label="Activity XP"
                      value={detailActivity.total_xp_earned ?? 0}
                      icon="✦"
                    />
                  </div>

                  {/* PERFORMANCE GRAPHS */}

                  <Section
                    title="Visual Performance Analysis"
                    description="Graphs based on this student's actual recorded data."
                  >
                    <StudentGraphs
                      quiz={detailQuiz}
                      mastery={detailMastery}
                      physics={detailPhysics}
                      activity={detailActivity}
                    />
                  </Section>

                  {/* QUIZ HISTORY */}

                  <Section
                    title="Quiz Performance"
                    description="The student's latest recorded quiz attempts."
                  >
                    <div className="analytics-summary-grid analytics-mini-grid">
                      <StatCard
                        label="Correct Answers"
                        value={detailQuiz.correct_answers ?? 0}
                        icon="✓"
                      />

                      <StatCard
                        label="Incorrect Answers"
                        value={detailQuiz.incorrect_answers ?? 0}
                        icon="✕"
                      />

                      <StatCard
                        label="Average Time"
                        value={detailQuiz.average_time_seconds ?? 0}
                        suffix=" sec"
                        icon="◷"
                      />
                    </div>

                    <ReportTable
                      rows={detailQuiz.history || []}
                      emptyMessage="No quiz attempts recorded for this student."
                      columns={[
                        {
                          key: "attempt_id",
                          label: "Attempt ID",
                        },
                        {
                          key: "question_id",
                          label: "Question ID",
                        },
                        {
                          key: "subject_name",
                          label: "Subject",
                        },
                        {
                          key: "topic_name",
                          label: "Topic",
                        },
                        {
                          key: "difficulty",
                          label: "Difficulty",
                        },
                        {
                          key: "is_correct",
                          label: "Result",
                          render: (value) => (
                            <span
                              className={
                                value
                                  ? "analytics-result correct"
                                  : "analytics-result incorrect"
                              }
                            >
                              {value ? "Correct" : "Incorrect"}
                            </span>
                          ),
                        },
                        {
                          key: "time_taken",
                          label: "Time (sec)",
                        },
                        {
                          key: "attempted_at",
                          label: "Date",
                          render: (value) => formatDate(value),
                        },
                      ]}
                    />
                  </Section>

                  {/* TOPIC MASTERY */}

                  <Section
                    title="Subject and Topic Mastery"
                    description="Topics are ordered from lowest to highest mastery."
                  >
                    {detailMastery.weak_topics?.length > 0 ? (
                      <div className="analytics-weak-topics">
                        <strong>Topics to review</strong>

                        <p>
                          These topics have mastery below the 50% reporting
                          threshold.
                        </p>

                        <div className="analytics-topic-tags">
                          {detailMastery.weak_topics.map((topic) => (
                            <span key={topic.topic_id}>
                              {topic.topic_name} — {topic.mastery_percentage}%
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="analytics-empty">
                        No topics currently fall below the 50% reporting
                        threshold, or no mastery records exist.
                      </p>
                    )}

                    <ReportTable
                      rows={detailMastery.topics || []}
                      emptyMessage="No topic mastery records found for this student."
                      columns={[
                        {
                          key: "topic_id",
                          label: "Topic ID",
                        },
                        {
                          key: "subject_name",
                          label: "Subject",
                        },
                        {
                          key: "topic_name",
                          label: "Topic",
                        },
                        {
                          key: "mastery_percentage",
                          label: "Mastery",
                          render: (value) => `${value ?? 0}%`,
                        },
                        {
                          key: "questions_attempted",
                          label: "Questions Attempted",
                        },
                        {
                          key: "correct_answers",
                          label: "Correct Answers",
                        },
                        {
                          key: "last_updated",
                          label: "Last Updated",
                          render: (value) => formatDate(value),
                        },
                      ]}
                    />
                  </Section>

                  {/* PHYSICS QUEST */}

                  <Section
                    title="Physics Quest Performance"
                    description="Game sessions, scores and earned XP."
                  >
                    <div className="analytics-summary-grid analytics-mini-grid">
                      <StatCard
                        label="Total Sessions"
                        value={detailPhysics.total_sessions ?? 0}
                        icon="⚡"
                      />

                      <StatCard
                        label="Completed Sessions"
                        value={detailPhysics.completed_sessions ?? 0}
                        icon="🏆"
                      />

                      <StatCard
                        label="Correct Answers"
                        value={detailPhysics.correct_answers ?? 0}
                        icon="✓"
                      />

                      <StatCard
                        label="Total Score"
                        value={detailPhysics.total_score ?? 0}
                        icon="★"
                      />
                    </div>

                    <ReportTable
                      rows={detailPhysics.history || []}
                      emptyMessage="No Physics Quest sessions recorded for this student."
                      columns={[
                        {
                          key: "session_id",
                          label: "Session ID",
                        },
                        {
                          key: "difficulty",
                          label: "Difficulty",
                        },
                        {
                          key: "total_questions",
                          label: "Questions",
                        },
                        {
                          key: "correct_answers",
                          label: "Correct",
                        },
                        {
                          key: "score",
                          label: "Score",
                        },
                        {
                          key: "xp_earned",
                          label: "XP Earned",
                        },
                        {
                          key: "status",
                          label: "Status",
                          render: (value) =>
                            formatLabel(value || "Unknown"),
                        },
                        {
                          key: "started_at",
                          label: "Started",
                          render: (value) => formatDate(value),
                        },
                      ]}
                    />
                  </Section>

                  {/* LEARNING ACTIVITIES */}

                  <Section
                    title="Learning Activity History"
                    description="Recorded learning activities and XP earned."
                  >
                    <div className="analytics-summary-grid analytics-mini-grid">
                      <StatCard
                        label="Total Activities"
                        value={detailActivity.total_activities ?? 0}
                        icon="✦"
                      />

                      <StatCard
                        label="Total Activity XP"
                        value={detailActivity.total_xp_earned ?? 0}
                        icon="★"
                      />
                    </div>

                    <ReportTable
                      rows={detailActivity.history || []}
                      emptyMessage="No learning activities recorded for this student."
                      columns={[
                        {
                          key: "id",
                          label: "Activity ID",
                        },
                        {
                          key: "activity_type",
                          label: "Activity Type",
                          render: (value) =>
                            formatLabel(value || "Activity"),
                        },
                        {
                          key: "description",
                          label: "Description",
                        },
                        {
                          key: "xp_earned",
                          label: "XP Earned",
                        },
                        {
                          key: "created_at",
                          label: "Date",
                          render: (value) => formatDate(value),
                        },
                      ]}
                    />
                  </Section>
                </>
              ) : (
                <p className="analytics-empty">
                  Select a student to view their report.
                </p>
              )}
            </div>
          )}

          {!selectedStudentId && (
            <div className="analytics-panel analytics-no-student">
              <h2>No student selected</h2>
              <p>
                Select a student above to view their individual report.
              </p>
            </div>
          )}

          {/* =================================================
              PLATFORM PERFORMANCE REPORTS
          ================================================= */}

          <div className="analytics-block-heading">
            <div>
              <h2>Platform Performance Reports</h2>
              <p>Detailed reports across all students.</p>
            </div>
          </div>

          <div className="analytics-reports-grid">
            <Section title="Daily Quiz Performance">
              <ReportTable
                rows={quizReport?.daily_performance || []}
                emptyMessage="No daily quiz data available."
                columns={[
                  { key: "date", label: "Date" },
                  { key: "attempts", label: "Attempts" },
                  {
                    key: "correct_answers",
                    label: "Correct Answers",
                  },
                ]}
              />
            </Section>

            <Section title="Physics Quest by Difficulty">
              <ReportTable
                rows={physicsReport?.difficulty_breakdown || []}
                emptyMessage="No game difficulty data available."
                columns={[
                  { key: "difficulty", label: "Difficulty" },
                  { key: "total_sessions", label: "Sessions" },
                  {
                    key: "completed_sessions",
                    label: "Completed",
                  },
                  { key: "total_score", label: "Score" },
                  { key: "total_xp", label: "XP" },
                ]}
              />
            </Section>

            <Section title="Platform Topic Mastery">
              <ReportTable
                rows={masteryReport?.topics || []}
                emptyMessage="No platform topic mastery data available."
                columns={[
                  { key: "student_id", label: "Student ID" },
                  { key: "student_name", label: "Student" },
                  { key: "subject_name", label: "Subject" },
                  { key: "topic_name", label: "Topic" },
                  {
                    key: "mastery_percentage",
                    label: "Mastery",
                    render: (value) => `${value ?? 0}%`,
                  },
                ]}
              />
            </Section>

            <Section title="Physics Quest Student Rankings">
              <ReportTable
                rows={physicsReport?.student_performance || []}
                emptyMessage="No Physics Quest student data available."
                columns={[
                  { key: "student_id", label: "Student ID" },
                  { key: "student_name", label: "Student" },
                  { key: "total_sessions", label: "Sessions" },
                  {
                    key: "completed_sessions",
                    label: "Completed",
                  },
                  { key: "total_score", label: "Score" },
                  { key: "total_xp", label: "XP" },
                ]}
              />
            </Section>
          </div>
        </>
      )}
    </div>
  );
}

export default Analytics;
