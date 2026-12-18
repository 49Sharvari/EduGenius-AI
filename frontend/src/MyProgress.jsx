
import { useEffect, useState } from "react";
import {
  getGamificationProfile,
  getStudentBadges,
  getLeaderboard,
  getQuizHistory,
  getLearningRecommendations,
} from "./api";
import "./MyProgress.css";

export default function MyProgress() {
  const [profile, setProfile] = useState(null);
  const [badges, setBadges] = useState([]);
  const [history, setHistory] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProgress() {
      try {
        const results = await Promise.all([
          getGamificationProfile(),
          getStudentBadges(),
          getQuizHistory(),
          getLearningRecommendations(),
          getLeaderboard(),
        ]);

        setProfile(results[0]);
        setBadges(results[1].badges || []);
        setHistory(
          Array.isArray(results[2])
            ? results[2]
            : results[2].history || results[2].attempts || []
        );
        setRecommendations(
          results[3].recommendations || []
        );
        setLeaderboard(results[4].leaderboard || []);
      } catch (err) {
        setError(err.message || "Unable to load progress.");
      } finally {
        setLoading(false);
      }
    }

    loadProgress();
  }, []);

  if (loading) {
    return <div className="progress-page">Loading your progress...</div>;
  }

  if (error) {
    return <div className="progress-page progress-error">{error}</div>;
  }

  const totalAttempts = history.length;
  const correctAnswers = history.filter(
    (item) => item.is_correct === 1 || item.is_correct === true
  ).length;

  const accuracy = totalAttempts
    ? Math.round((correctAnswers / totalAttempts) * 100)
    : 0;

  const earnedBadges = badges.filter(
    (badge) => badge.earned === 1 || badge.earned === true
  );

  return (
    <section className="progress-page">
      <div className="progress-heading">
        <p className="progress-eyebrow">YOUR ACHIEVEMENTS</p>
        <h1>My Progress</h1>
        <p>Track your learning journey and celebrate your growth.</p>
      </div>

      <div className="progress-stats">
        <div className="progress-stat-card">
          <span>⭐</span>
          <p>Total XP</p>
          <h2>{profile?.xp ?? 0}</h2>
        </div>

        <div className="progress-stat-card">
          <span>🏆</span>
          <p>Current Level</p>
          <h2>{profile?.level ?? 1}</h2>
        </div>

        <div className="progress-stat-card">
          <span>📝</span>
          <p>Quizzes Attempted</p>
          <h2>{totalAttempts}</h2>
        </div>

        <div className="progress-stat-card">
          <span>🎯</span>
          <p>Quiz Accuracy</p>
          <h2>{accuracy}%</h2>
        </div>

        <div className="progress-stat-card">
          <span>🔥</span>
          <p>Learning Streak</p>
          <h2>{profile?.streak ?? 0} days</h2>
        </div>
      </div>

      <div className="progress-section">
        <h2>Topic Mastery</h2>
        <div className="mastery-grid">
          {recommendations.map((topic) => (
            <div className="mastery-card" key={topic.topic_id}>
              <p>{topic.subject_name}</p>
              <h3>{topic.topic_name}</h3>
              <div className="mastery-track">
                <div
                  className="mastery-fill"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, (topic.mastery_probability || 0) * 100)
                    )}%`,
                  }}
                />
              </div>
              <span>
                {Math.round((topic.mastery_probability || 0) * 100)}% mastery
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="progress-section">
        <h2>My Badges ({earnedBadges.length}/{badges.length})</h2>
        <div className="badges-grid">
          {badges.map((badge) => (
            <div
              className={`badge-card ${badge.earned ? "earned" : "locked"}`}
              key={badge.id}
            >
              <span className="badge-icon">{badge.icon || "🏅"}</span>
              <h3>{badge.name}</h3>
              <p>{badge.description}</p>
              <small>{badge.earned ? "Earned" : "Locked"}</small>
            </div>
          ))}
        </div>
      </div>

      <div className="progress-section">
        <h2>Recent Quiz Activity</h2>

        {history.length === 0 ? (
          <p className="progress-empty">
            No quiz attempts yet. Complete a quiz to see your activity!
          </p>
        ) : (
          <div className="activity-list">
            {history.slice(0, 8).map((item, index) => (
              <div className="activity-card" key={item.id || index}>
                <div>
                  <h3>{item.question_text || "Quiz question"}</h3>
                  <p>{item.topic_name || "Learning activity"}</p>
                </div>
                <span className={
                  item.is_correct ? "activity-correct" : "activity-incorrect"
                }>
                  {item.is_correct ? "Correct" : "Incorrect"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="progress-section">
        <h2>Leaderboard</h2>
        <div className="leaderboard-list">
          {leaderboard.map((student, index) => (
            <div
              className={`leaderboard-row ${
                student.is_current_student ? "current-student" : ""
              }`}
              key={student.id}
            >
              <span>#{index + 1}</span>
              <strong>{student.name}</strong>
              <span>Level {student.level}</span>
              <strong>{student.xp} XP</strong>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
