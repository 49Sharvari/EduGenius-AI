
import { useEffect, useState } from "react";
import { getSubjects, getSubjectTopics } from "./api";
import "./MyLearning.css";

function MyLearning() {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadSubjects() {
      try {
        const data = await getSubjects();
        setSubjects(Array.isArray(data) ? data : data.subjects || []);
      } catch (err) {
        setError(err.message || "Unable to load subjects.");
      } finally {
        setLoading(false);
      }
    }

    loadSubjects();
  }, []);

  async function handleSubjectClick(subject) {
    setSelectedSubject(subject);
    setTopics([]);
    setTopicsLoading(true);
    setError("");

    try {
      const data = await getSubjectTopics(subject.id);
      setTopics(data.topics || []);
    } catch (err) {
      setError(err.message || "Unable to load topics.");
    } finally {
      setTopicsLoading(false);
    }
  }

  return (
    <div className="my-learning">
      <div className="learning-heading">
        <span className="learning-eyebrow">YOUR LEARNING SPACE</span>
        <h1>My Learning</h1>
        <p>Explore subjects and discover topics to learn.</p>
      </div>

      {error && <p className="learning-error">{error}</p>}

      {loading ? (
        <p>Loading subjects...</p>
      ) : (
        <div className="learning-subject-grid">
          {subjects.map((subject) => (
            <button
              key={subject.id}
              className={`learning-subject-card ${
                selectedSubject?.id === subject.id ? "selected" : ""
              }`}
              onClick={() => handleSubjectClick(subject)}
            >
              <span className="learning-subject-icon">📚</span>
              <h3>{subject.name}</h3>
              <p>{subject.description || "Explore this subject."}</p>
              <span className="learning-card-link">Explore topics →</span>
            </button>
          ))}
        </div>
      )}

      {!loading && subjects.length === 0 && (
        <p>No subjects are available yet.</p>
      )}

      {selectedSubject && (
        <section className="learning-topics">
          <h2>{selectedSubject.name} Topics</h2>

          {topicsLoading ? (
            <p>Loading topics...</p>
          ) : topics.length > 0 ? (
            <div className="learning-topic-grid">
              {topics.map((topic) => (
                <div className="learning-topic-card" key={topic.id}>
                  <h3>{topic.name}</h3>
                  <p>{topic.description || "Start exploring this topic."}</p>
                </div>
              ))}
            </div>
          ) : (
            <p>No topics are available for this subject yet.</p>
          )}
        </section>
      )}
    </div>
  );
}

export default MyLearning;
