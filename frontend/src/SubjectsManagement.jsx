
import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

function SubjectsManagement() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [selectedSubject, setSelectedSubject] = useState(null);
  const [topics, setTopics] = useState([]);
  const [topicName, setTopicName] = useState("");
  const [topicDescription, setTopicDescription] = useState("");
  const [topicLoading, setTopicLoading] = useState(false);

  const token = localStorage.getItem("edugenius_token");

  async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.detail || "Something went wrong.");
    }

    return data;
  }

  async function loadSubjects() {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/subjects/");
      setSubjects(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubjects();
  }, []);

  function openAddForm() {
    setEditingSubject(null);
    setName("");
    setDescription("");
    setMessage("");
    setShowForm(true);
  }

  function openEditForm(subject) {
    setEditingSubject(subject);
    setName(subject.name);
    setDescription(subject.description || "");
    setMessage("");
    setShowForm(true);
  }

  async function handleSaveSubject(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    const payload = {
      name: name.trim(),
      description: description.trim(),
    };

    try {
      if (editingSubject) {
        await apiRequest(`/subjects/${editingSubject.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setMessage("Subject updated successfully.");
      } else {
        await apiRequest("/subjects/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setMessage("Subject created successfully.");
      }

      setShowForm(false);
      setName("");
      setDescription("");
      setEditingSubject(null);
      await loadSubjects();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteSubject(subject) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${subject.name}"?`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      await apiRequest(`/subjects/${subject.id}`, {
        method: "DELETE",
      });

      setMessage("Subject deleted successfully.");

      if (selectedSubject?.id === subject.id) {
        setSelectedSubject(null);
        setTopics([]);
      }

      await loadSubjects();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleViewTopics(subject) {
    setSelectedSubject(subject);
    setTopics([]);
    setTopicName("");
    setTopicDescription("");
    setError("");
    setMessage("");
    setTopicLoading(true);

    try {
      const data = await apiRequest(
        `/subjects/${subject.id}/topics`
      );
      setTopics(data.topics || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setTopicLoading(false);
    }
  }

  async function handleAddTopic(event) {
    event.preventDefault();

    if (!selectedSubject) return;

    setError("");
    setMessage("");

    try {
      await apiRequest(
        `/subjects/${selectedSubject.id}/topics`,
        {
          method: "POST",
          body: JSON.stringify({
            name: topicName.trim(),
            description: topicDescription.trim(),
          }),
        }
      );

      setMessage("Topic added successfully.");
      setTopicName("");
      setTopicDescription("");

      await handleViewTopics(selectedSubject);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="subjects-page">
      <div className="subjects-heading">
        <div>
          <h1>Subjects Management</h1>
          <p>Manage educational subjects and their learning topics.</p>
        </div>

        <button
          className="subjects-primary-btn"
          onClick={openAddForm}
        >
          + Add Subject
        </button>
      </div>

      {error && (
        <div className="admin-error">
          {error}
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      {message && (
        <div className="subjects-message">{message}</div>
      )}

      {showForm && (
        <form
          className="subjects-form"
          onSubmit={handleSaveSubject}
        >
          <h2>
            {editingSubject ? "Edit Subject" : "Add New Subject"}
          </h2>

          <label>
            Subject Name
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter subject name"
              minLength={2}
              maxLength={100}
              required
            />
          </label>

          <label>
            Description
            <textarea
              value={description}
              onChange={(event) =>
                setDescription(event.target.value)
              }
              placeholder="Enter subject description"
              maxLength={500}
            />
          </label>

          <div className="subject-card-actions">
            <button
              className="subjects-primary-btn"
              type="submit"
            >
              {editingSubject ? "Save Changes" : "Create Subject"}
            </button>

            <button
              className="subjects-action-btn secondary"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>Available Subjects</h2>
            <p>{subjects.length} subjects in your platform</p>
          </div>

          <button onClick={loadSubjects}>↻ Refresh</button>
        </div>

        {loading ? (
          <div className="admin-loading">Loading subjects...</div>
        ) : subjects.length === 0 ? (
          <p className="admin-empty">No subjects available yet.</p>
        ) : (
          <div className="subjects-grid">
            {subjects.map((subject) => (
              <div className="subject-card" key={subject.id}>
                <h3>{subject.name}</h3>

                <p>
                  {subject.description || "No description provided."}
                </p>

                <div className="subject-card-actions">
                  <button
                    className="subjects-action-btn secondary"
                    onClick={() => handleViewTopics(subject)}
                  >
                    View Topics
                  </button>

                  <button
                    className="subjects-action-btn secondary"
                    onClick={() => openEditForm(subject)}
                  >
                    Edit
                  </button>

                  <button
                    className="subjects-action-btn danger"
                    onClick={() => handleDeleteSubject(subject)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedSubject && (
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <h2>{selectedSubject.name} — Topics</h2>
              <p>Manage topics under this subject.</p>
            </div>

            <button
              onClick={() => {
                setSelectedSubject(null);
                setTopics([]);
              }}
            >
              Close
            </button>
          </div>

          {topicLoading ? (
            <div className="admin-loading">Loading topics...</div>
          ) : topics.length > 0 ? (
            <div className="subject-topics">
              {topics.map((topic) => (
                <div className="subject-topic-item" key={topic.id}>
                  <strong>{topic.name}</strong>
                  <small>
                    {topic.description || "No description"}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <p className="admin-empty">
              No topics added to this subject yet.
            </p>
          )}

          <form
            className="subjects-form"
            onSubmit={handleAddTopic}
            style={{ marginTop: "20px" }}
          >
            <h2>Add New Topic</h2>

            <label>
              Topic Name
              <input
                type="text"
                value={topicName}
                onChange={(event) =>
                  setTopicName(event.target.value)
                }
                placeholder="Enter topic name"
                minLength={2}
                maxLength={100}
                required
              />
            </label>

            <label>
              Topic Description
              <textarea
                value={topicDescription}
                onChange={(event) =>
                  setTopicDescription(event.target.value)
                }
                placeholder="Enter topic description"
                maxLength={500}
              />
            </label>

            <button
              type="submit"
              className="subjects-primary-btn"
            >
              + Add Topic
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

export default SubjectsManagement;
