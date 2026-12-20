
import { useEffect, useState } from "react";
import "./PhysicsQuestManagement.css";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const emptyQuestion = {
  question_text: "",
  options: ["", "", "", ""],
  correct_answer: "",
  explanation: "",
  difficulty: "easy",
  points: 10,
  is_active: true,
};

function PhysicsQuestManagement() {
  const [questions, setQuestions] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [total, setTotal] = useState(0);
  const [activeTab, setActiveTab] = useState("questions");
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("all");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyQuestion);
  const [saving, setSaving] = useState(false);

  const token = localStorage.getItem("edugenius_token");

  async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.detail || "Request failed.");
    }

    return data;
  }

  async function loadQuestions() {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        search,
        difficulty,
        active_only: "false",
        limit: "100",
        offset: "0",
      });

      const data = await apiRequest(
        `/physics-quest/admin/questions?${params}`
      );

      setQuestions(data.questions || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadSessions() {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        status,
        limit: "100",
        offset: "0",
      });

      const data = await apiRequest(
        `/physics-quest/admin/sessions?${params}`
      );

      setSessions(data.sessions || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (activeTab === "questions") {
      loadQuestions();
    } else {
      loadSessions();
    }
  }, [activeTab, search, difficulty, status]);

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function updateOption(index, value) {
    setForm((previous) => {
      const options = [...previous.options];
      options[index] = value;

      return {
        ...previous,
        options,
      };
    });
  }

  function openAddForm() {
    setEditingId(null);
    setForm(emptyQuestion);
    setShowForm(true);
  }

  function openEditForm(question) {
    setEditingId(question.id);

    setForm({
      question_text: question.question_text,
      options: [...question.options],
      correct_answer: question.correct_answer,
      explanation: question.explanation,
      difficulty: question.difficulty,
      points: question.points,
      is_active: question.is_active,
    });

    setShowForm(true);
  }

  async function saveQuestion(event) {
    event.preventDefault();

    const cleanedOptions = form.options.map((option) =>
      option.trim()
    );

    if (
      cleanedOptions.some((option) => !option) ||
      cleanedOptions.some(
        (option, index) =>
          cleanedOptions.findIndex(
            (item) =>
              item.toLowerCase() === option.toLowerCase()
          ) !== index
      )
    ) {
      setError("Please enter four different, non-empty options.");
      return;
    }

    if (
      !cleanedOptions.some(
        (option) =>
          option.toLowerCase() ===
          form.correct_answer.trim().toLowerCase()
      )
    ) {
      setError("Choose a correct answer from the four options.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const payload = {
        ...form,
        options: cleanedOptions,
        correct_answer: form.correct_answer.trim(),
        points: Number(form.points),
      };

      const endpoint = editingId
        ? `/physics-quest/admin/questions/${editingId}`
        : "/physics-quest/admin/questions";

      await apiRequest(endpoint, {
        method: editingId ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      setShowForm(false);
      setEditingId(null);
      setForm(emptyQuestion);
      await loadQuestions();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deactivateQuestion(question) {
    const confirmed = window.confirm(
      "Deactivate this question? It will no longer appear in new games."
    );

    if (!confirmed) return;

    try {
      await apiRequest(
        `/physics-quest/admin/questions/${question.id}`,
        { method: "DELETE" }
      );

      await loadQuestions();
    } catch (err) {
      setError(err.message);
    }
  }

  async function refreshData() {
    if (activeTab === "questions") {
      await loadQuestions();
    } else {
      await loadSessions();
    }
  }

  return (
    <div className="pqm-container">
      <div className="pqm-heading">
        <div>
          <h1>Physics Quest Management</h1>
          <p>
            Manage Physics Quest questions and monitor student game sessions.
          </p>
        </div>

        {activeTab === "questions" && (
          <button className="pqm-primary-btn" onClick={openAddForm}>
            + Add Question
          </button>
        )}
      </div>

      <div className="pqm-tabs">
        <button
          className={activeTab === "questions" ? "active" : ""}
          onClick={() => {
            setActiveTab("questions");
            setShowForm(false);
          }}
        >
          Question Bank
        </button>

        <button
          className={activeTab === "sessions" ? "active" : ""}
          onClick={() => setActiveTab("sessions")}
        >
          Game Sessions
        </button>
      </div>

      {error && (
        <div className="pqm-error">
          {error}
          <button onClick={() => setError("")}>×</button>
        </div>
      )}

      {showForm && activeTab === "questions" && (
        <form className="pqm-form" onSubmit={saveQuestion}>
          <h2>{editingId ? "Edit Question" : "Add New Question"}</h2>

          <label>Question</label>
          <textarea
            value={form.question_text}
            onChange={(e) =>
              updateField("question_text", e.target.value)
            }
            placeholder="Enter the Physics question"
            required
          />

          <label>Answer Options</label>
          <div className="pqm-options-grid">
            {form.options.map((option, index) => (
              <input
                key={index}
                value={option}
                onChange={(e) =>
                  updateOption(index, e.target.value)
                }
                placeholder={`Option ${index + 1}`}
                required
              />
            ))}
          </div>

          <label>Correct Answer</label>
          <select
            value={form.correct_answer}
            onChange={(e) =>
              updateField("correct_answer", e.target.value)
            }
            required
          >
            <option value="">Select correct answer</option>
            {form.options
              .filter((option) => option.trim())
              .map((option, index) => (
                <option key={`${option}-${index}`} value={option}>
                  {option}
                </option>
              ))}
          </select>

          <label>Explanation</label>
          <textarea
            value={form.explanation}
            onChange={(e) =>
              updateField("explanation", e.target.value)
            }
            placeholder="Explain why the answer is correct"
            required
          />

          <div className="pqm-form-row">
            <div>
              <label>Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) =>
                  updateField("difficulty", e.target.value)
                }
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div>
              <label>Points</label>
              <input
                type="number"
                min="1"
                max="100"
                value={form.points}
                onChange={(e) =>
                  updateField("points", e.target.value)
                }
                required
              />
            </div>
          </div>

          <label className="pqm-checkbox">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                updateField("is_active", e.target.checked)
              }
            />
            Active question
          </label>

          <div className="pqm-form-actions">
            <button
              type="button"
              className="pqm-secondary-btn"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="pqm-primary-btn"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Question"
                  : "Create Question"}
            </button>
          </div>
        </form>
      )}

      <section className="pqm-panel">
        <div className="pqm-panel-heading">
          <div>
            <h2>
              {activeTab === "questions"
                ? "Physics Quest Question Bank"
                : "Student Game Sessions"}
            </h2>
            <p>{total} records found</p>
          </div>

          <button
            className="pqm-secondary-btn"
            onClick={refreshData}
          >
            ↻ Refresh
          </button>
        </div>

        {activeTab === "questions" ? (
          <>
            <div className="pqm-filters">
              <input
                type="search"
                placeholder="Search questions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            {loading ? (
              <p className="pqm-empty">Loading questions...</p>
            ) : questions.length === 0 ? (
              <p className="pqm-empty">No questions found.</p>
            ) : (
              <div className="pqm-question-list">
                {questions.map((question) => (
                  <article className="pqm-question-card" key={question.id}>
                    <div className="pqm-question-top">
                      <span>QUESTION #{question.id}</span>
                      <div className="pqm-badges">
                        <span className={`pqm-difficulty ${question.difficulty}`}>
                          {question.difficulty}
                        </span>
                        <span className={question.is_active ? "pqm-active" : "pqm-inactive"}>
                          {question.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>

                    <h3>{question.question_text}</h3>

                    <div className="pqm-options-display">
                      {question.options.map((option, index) => (
                        <div
                          key={index}
                          className={
                            option === question.correct_answer
                              ? "pqm-option correct"
                              : "pqm-option"
                          }
                        >
                          <span>{String.fromCharCode(65 + index)}.</span>
                          {option}
                          {option === question.correct_answer && (
                            <small>Correct answer</small>
                          )}
                        </div>
                      ))}
                    </div>

                    <p className="pqm-explanation">
                      <strong>Explanation:</strong>{" "}
                      {question.explanation}
                    </p>

                    <div className="pqm-question-bottom">
                      <span>{question.points} points</span>

                      <div>
                        <button
                          className="pqm-secondary-btn"
                          onClick={() => openEditForm(question)}
                        >
                          Edit
                        </button>

                        {question.is_active && (
                          <button
                            className="pqm-delete-btn"
                            onClick={() => deactivateQuestion(question)}
                          >
                            Deactivate
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="pqm-filters">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="all">All Sessions</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            {loading ? (
              <p className="pqm-empty">Loading game sessions...</p>
            ) : sessions.length === 0 ? (
              <p className="pqm-empty">No game sessions found.</p>
            ) : (
              <div className="pqm-table-wrapper">
                <table className="pqm-table">
                  <thead>
                    <tr>
                      <th>Session</th>
                      <th>Student</th>
                      <th>Difficulty</th>
                      <th>Questions</th>
                      <th>Correct</th>
                      <th>Score</th>
                      <th>XP</th>
                      <th>Status</th>
                      <th>Started</th>
                    </tr>
                  </thead>

                  <tbody>
                    {sessions.map((session) => (
                      <tr key={session.session_id}>
                        <td>#{session.session_id}</td>
                        <td>
                          <strong>{session.student_name}</strong>
                          <small>{session.student_email}</small>
                        </td>
                        <td>{session.difficulty}</td>
                        <td>{session.total_questions}</td>
                        <td>{session.correct_answers}</td>
                        <td>{session.score}</td>
                        <td>{session.xp_earned}</td>
                        <td>
                          <span className={`pqm-session-status ${session.status}`}>
                            {session.status}
                          </span>
                        </td>
                        <td>
                          {session.started_at
                            ? new Date(session.started_at).toLocaleString()
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default PhysicsQuestManagement;
