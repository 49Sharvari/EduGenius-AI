
import { useEffect, useState } from "react";
import "./QuizManagement.css";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const emptyForm = {
  question_text: "",
  options: ["", "", "", ""],
  correct_answer: "",
  explanation: "",
  difficulty: "easy",
  topic_id: "",
};

function QuizManagement() {
  const [questions, setQuestions] = useState([]);
  const [topics, setTopics] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");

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
    const data = await apiRequest("/quizzes/admin/questions");
    setQuestions(data.questions || []);
  }

  async function loadSubjectsAndTopics() {
    const subjectData = await apiRequest("/subjects/");
    setSubjects(subjectData);

    const topicResults = await Promise.all(
      subjectData.map((subject) =>
        apiRequest(`/subjects/${subject.id}/topics`)
      )
    );

    const allTopics = topicResults.flatMap((result) =>
      (result.topics || []).map((topic) => ({
        ...topic,
        subject_name: result.subject.name,
      }))
    );

    setTopics(allTopics);
  }

  async function loadPage() {
    setLoading(true);
    setError("");

    try {
      await Promise.all([
        loadQuestions(),
        loadSubjectsAndTopics(),
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPage();
  }, []);

  function updateField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function updateOption(index, value) {
    setForm((previous) => {
      const updatedOptions = [...previous.options];
      updatedOptions[index] = value;

      return {
        ...previous,
        options: updatedOptions,
      };
    });
  }

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm, options: ["", "", "", ""] });
    setShowForm(true);
    setError("");
    setMessage("");
  }

  function openEditForm(question) {
    setEditingId(question.id);
    setForm({
      question_text: question.question_text,
      options: [...question.options],
      correct_answer: question.correct_answer,
      explanation: question.explanation || "",
      difficulty: question.difficulty,
      topic_id: String(question.topic_id),
    });

    setShowForm(true);
    setError("");
    setMessage("");
  }

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!form.topic_id) {
      setError("Please select a topic.");
      return;
    }

    const payload = {
      ...form,
      topic_id: Number(form.topic_id),
      options: form.options.map((option) => option.trim()),
      question_text: form.question_text.trim(),
      correct_answer: form.correct_answer.trim(),
      explanation: form.explanation.trim(),
    };

    setSaving(true);

    try {
      if (editingId) {
        await apiRequest(
          `/quizzes/admin/questions/${editingId}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );
        setMessage("Question updated successfully.");
      } else {
        await apiRequest("/quizzes/admin/questions", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setMessage("Question created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm, options: ["", "", "", ""] });

      await loadQuestions();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(question) {
    const confirmed = window.confirm(
      `Delete this question?\n\n${question.question_text}`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await apiRequest(
        `/quizzes/admin/questions/${question.id}`,
        { method: "DELETE" }
      );

      setMessage("Question deleted successfully.");
      await loadQuestions();
    } catch (err) {
      setError(err.message);
    }
  }

  const filteredQuestions = questions.filter((question) => {
    const matchesSearch = question.question_text
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesDifficulty =
      difficultyFilter === "all" ||
      question.difficulty === difficultyFilter;

    const matchesSubject =
      subjectFilter === "all" ||
      question.subject_name === subjectFilter;

    return (
      matchesSearch &&
      matchesDifficulty &&
      matchesSubject
    );
  });

  return (
    <div className="quiz-management">
      <div className="quiz-heading">
        <div>
          <h1>Quiz Management</h1>
          <p>Create and manage educational quiz questions.</p>
        </div>

        <button
          className="quiz-primary-btn"
          onClick={openAddForm}
        >
          + Add Question
        </button>
      </div>

      {error && (
        <div className="quiz-message error">
          {error}
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      {message && (
        <div className="quiz-message success">
          {message}
        </div>
      )}

      {showForm && (
        <form className="quiz-form" onSubmit={handleSave}>
          <h2>{editingId ? "Edit Question" : "Add New Question"}</h2>

          <label>
            Question
            <textarea
              value={form.question_text}
              onChange={(event) =>
                updateField("question_text", event.target.value)
              }
              placeholder="Enter your question"
              minLength={5}
              maxLength={1000}
              required
            />
          </label>

          <div className="quiz-options-grid">
            {form.options.map((option, index) => (
              <label key={index}>
                Option {index + 1}
                <input
                  value={option}
                  onChange={(event) =>
                    updateOption(index, event.target.value)
                  }
                  placeholder={`Enter option ${index + 1}`}
                  required
                />
              </label>
            ))}
          </div>

          <label>
            Correct Answer
            <select
              value={form.correct_answer}
              onChange={(event) =>
                updateField("correct_answer", event.target.value)
              }
              required
            >
              <option value="">Select the correct option</option>
              {form.options
                .filter((option) => option.trim())
                .map((option, index) => (
                  <option key={index} value={option}>
                    {option}
                  </option>
                ))}
            </select>
          </label>

          <label>
            Explanation
            <textarea
              value={form.explanation}
              onChange={(event) =>
                updateField("explanation", event.target.value)
              }
              placeholder="Explain why this answer is correct"
              maxLength={2000}
            />
          </label>

          <div className="quiz-form-grid">
            <label>
              Difficulty
              <select
                value={form.difficulty}
                onChange={(event) =>
                  updateField("difficulty", event.target.value)
                }
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </label>

            <label>
              Subject and Topic
              <select
                value={form.topic_id}
                onChange={(event) =>
                  updateField("topic_id", event.target.value)
                }
                required
              >
                <option value="">Select a topic</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.subject_name} — {topic.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="quiz-form-actions">
            <button
              className="quiz-primary-btn"
              type="submit"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "Create Question"}
            </button>

            <button
              className="quiz-secondary-btn"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="quiz-panel">
        <div className="quiz-panel-heading">
          <div>
            <h2>Question Bank</h2>
            <p>
              {filteredQuestions.length} of {questions.length} questions
            </p>
          </div>

          <button
            className="quiz-secondary-btn"
            onClick={loadPage}
          >
            ↻ Refresh
          </button>
        </div>

        <div className="quiz-filters">
          <input
            type="search"
            placeholder="Search questions..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={subjectFilter}
            onChange={(event) => setSubjectFilter(event.target.value)}
          >
            <option value="all">All Subjects</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.name}>
                {subject.name}
              </option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(event) =>
              setDifficultyFilter(event.target.value)
            }
          >
            <option value="all">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        {loading ? (
          <p className="quiz-empty">Loading questions...</p>
        ) : filteredQuestions.length === 0 ? (
          <p className="quiz-empty">No matching questions found.</p>
        ) : (
          <div className="quiz-question-list">
            {filteredQuestions.map((question) => (
              <article className="quiz-question-card" key={question.id}>
                <div className="quiz-question-top">
                  <span>Question #{question.id}</span>
                  <span className={`quiz-difficulty ${question.difficulty}`}>
                    {question.difficulty}
                  </span>
                </div>

                <h3>{question.question_text}</h3>

                <div className="quiz-question-meta">
                  {question.subject_name} / {question.topic_name}
                </div>

                <div className="quiz-option-list">
                  {question.options.map((option, index) => (
                    <div
                      className={
                        option === question.correct_answer
                          ? "quiz-option correct"
                          : "quiz-option"
                      }
                      key={index}
                    >
                      <span>{String.fromCharCode(65 + index)}.</span>
                      {option}
                      {option === question.correct_answer && (
                        <strong>Correct answer</strong>
                      )}
                    </div>
                  ))}
                </div>

                {question.explanation && (
                  <p className="quiz-explanation">
                    <strong>Explanation:</strong> {question.explanation}
                  </p>
                )}

                <div className="quiz-question-actions">
                  <button
                    className="quiz-secondary-btn"
                    onClick={() => openEditForm(question)}
                  >
                    Edit
                  </button>

                  <button
                    className="quiz-delete-btn"
                    onClick={() => handleDelete(question)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default QuizManagement;
