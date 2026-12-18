
import { useEffect, useState } from "react";
import { getLearningRecommendations } from "./api";
import "./PersonalizedLearning.css";

function PersonalizedLearning() {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadRecommendations() {
      try {
        const data = await getLearningRecommendations();
        setRecommendations(data.recommendations || []);
      } catch (err) {
        setError(err.message || "Unable to load your learning path.");
      } finally {
        setLoading(false);
      }
    }

    loadRecommendations();
  }, []);

  function getMasteryLabel(value) {
    const percentage = Math.round((value || 0) * 100);

    if (percentage >= 80) return "Advanced";
    if (percentage >= 50) return "Intermediate";
    return "Beginner";
  }

  return (
    <div className="personalized-learning">
      <div className="personalized-heading">
        <span>SMART LEARNING</span>
        <h1>Your Personalized Learning Path</h1>
        <p>
          Discover what to study next based on your learning progress.
        </p>
      </div>

      {loading && <p>Creating your learning path...</p>}

      {error && <p className="path-error">{error}</p>}

      {!loading && !error && recommendations.length === 0 && (
        <div className="path-empty">
          <h3>No recommendations available yet.</h3>
          <p>
            Explore subjects and complete some quizzes to build your
            personalized learning path.
          </p>
        </div>
      )}

      {!loading && recommendations.length > 0 && (
        <div className="path-list">
          {recommendations.map((item) => (
            <article className="path-card" key={item.topic_id}>
              <div className="path-card-top">
                <div>
                  <span className="path-subject">
                    {item.subject_name}
                  </span>
                  <h3>{item.topic_name}</h3>
                </div>

                <span className="path-level">
                  {getMasteryLabel(item.mastery_probability)}
                </span>
              </div>

              <div className="path-progress-info">
                <span>Topic Mastery</span>
                <strong>
                  {Math.round((item.mastery_probability || 0) * 100)}%
                </strong>
              </div>

              <div className="path-progress-track">
                <div
                  className="path-progress-fill"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, (item.mastery_probability || 0) * 100)
                    )}%`,
                  }}
                />
              </div>

              <p className="path-action">{item.action}</p>
              <p className="path-reason">{item.reason}</p>

              <small>
                Questions attempted: {item.questions_attempted || 0}
              </small>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default PersonalizedLearning;
