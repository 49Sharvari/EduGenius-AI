
import { useState } from "react";

import {
  startPhysicsQuest,
  submitPhysicsQuestAnswer,
} from "./api";

import "./PhysicsQuest.css";

function PhysicsQuest({ onBack, onGameComplete }) {
  const [difficulty, setDifficulty] = useState("easy");
  const [game, setGame] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);

  const [score, setScore] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [totalXP, setTotalXP] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);

  const currentQuestion = game?.questions?.[currentIndex];

  async function handleStartGame() {
    setLoading(true);
    setError("");

    try {
      const data = await startPhysicsQuest(difficulty, 5);

      setGame(data);
      setCurrentIndex(0);
      setSelectedAnswer("");
      setFeedback(null);
      setScore(0);
      setCorrectAnswers(0);
      setTotalXP(0);
      setCompleted(false);
    } catch (err) {
      setError(err.message || "Unable to start Physics Quest.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitAnswer() {
    if (!selectedAnswer || !currentQuestion || !game) return;

    setLoading(true);
    setError("");

    try {
      const result = await submitPhysicsQuestAnswer(
        game.session_id,
        currentQuestion.id,
        selectedAnswer
      );

      setFeedback(result);
      setScore(result.progress.score);
      setCorrectAnswers(result.progress.correct_answers);
      setTotalXP((previous) => previous + result.xp_earned);

      if (result.game_completed) {
        setCompleted(true);

        if (onGameComplete) {
          onGameComplete();
        }
      }
    } catch (err) {
      setError(err.message || "Unable to submit your answer.");
    } finally {
      setLoading(false);
    }
  }

  function handleNextQuestion() {
    setCurrentIndex((previous) => previous + 1);
    setSelectedAnswer("");
    setFeedback(null);
  }

  function handlePlayAgain() {
    setGame(null);
    setCurrentIndex(0);
    setSelectedAnswer("");
    setFeedback(null);
    setScore(0);
    setCorrectAnswers(0);
    setTotalXP(0);
    setCompleted(false);
    setError("");
  }

  // Completion screen
  if (completed) {
    return (
      <div className="quest-page">
        <div className="quest-container">
          <div className="quest-result-card">
            <div className="quest-result-icon">🏆</div>

            <h1>Quest Completed!</h1>

            <p className="quest-subtitle">
              Excellent work! You have completed your Physics Quest.
            </p>

            <div className="quest-result-grid">
              <div className="quest-result-stat">
                <span>⭐</span>
                <h2>{score}</h2>
                <p>Total Score</p>
              </div>

              <div className="quest-result-stat">
                <span>✅</span>
                <h2>{correctAnswers}/{game.total_questions}</h2>
                <p>Correct Answers</p>
              </div>

              <div className="quest-result-stat">
                <span>⚡</span>
                <h2>{totalXP}</h2>
                <p>XP Earned</p>
              </div>
            </div>

            <button
              className="quest-primary-button"
              onClick={handlePlayAgain}
            >
              Play Again →
            </button>

            <button
              className="quest-secondary-button"
              onClick={onBack}
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Difficulty selection screen
  if (!game) {
    return (
      <div className="quest-page">
        <div className="quest-container">

          <div className="quest-header">
            <div>
              <p className="quest-eyebrow">
                EDUGENIUS GAMING ZONE
              </p>

              <h1>⚡ Physics Quest</h1>

              <p className="quest-subtitle">
                Challenge your physics knowledge and earn XP!
              </p>
            </div>
          </div>

          <div className="quest-start-card">
            <div className="quest-large-icon">🚀</div>

            <h2>Choose Your Difficulty</h2>

            <p>
              Select your challenge level to begin your adventure.
            </p>

            <div className="quest-difficulty-grid">
              <button
                className={
                  difficulty === "easy"
                    ? "difficulty-card selected"
                    : "difficulty-card"
                }
                onClick={() => setDifficulty("easy")}
                disabled={loading}
              >
                <span>🌱</span>
                <strong>Easy</strong>
                <small>Beginner level</small>
              </button>

              <button
                className={
                  difficulty === "medium"
                    ? "difficulty-card selected"
                    : "difficulty-card"
                }
                onClick={() => setDifficulty("medium")}
                disabled={loading}
              >
                <span>🔥</span>
                <strong>Medium</strong>
                <small>Intermediate level</small>
              </button>

              <button
                className={
                  difficulty === "hard"
                    ? "difficulty-card selected"
                    : "difficulty-card"
                }
                onClick={() => setDifficulty("hard")}
                disabled={loading}
              >
                <span>⚡</span>
                <strong>Hard</strong>
                <small>Advanced level</small>
              </button>
            </div>

            {error && (
              <div className="quest-error">{error}</div>
            )}

            <button
              className="quest-primary-button"
              onClick={handleStartGame}
              disabled={loading}
            >
              {loading ? "Starting Quest..." : "Start Physics Quest →"}
            </button>

            <button
              className="quest-secondary-button"
              onClick={onBack}
            >
              ← Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Question screen
  return (
    <div className="quest-page">
      <div className="quest-container">

        <div className="quest-header">
          <div>
            <p className="quest-eyebrow">
              EDUGENIUS GAMING ZONE
            </p>

            <h1>⚡ Physics Quest</h1>

            <p className="quest-subtitle">
              Test your knowledge and earn experience points.
            </p>
          </div>

          <div className="quest-score">
            ⭐ {score} points
          </div>
        </div>

        <div className="quest-progress-section">
          <div className="quest-progress-info">
            <span>
              Question {currentIndex + 1} of {game.total_questions}
            </span>

            <span>
              {Math.round(
                ((currentIndex + 1) / game.total_questions) * 100
              )}%
            </span>
          </div>

          <div className="quest-progress-bar">
            <div
              className="quest-progress-fill"
              style={{
                width: `${
                  ((currentIndex + 1) / game.total_questions) * 100
                }%`,
              }}
            />
          </div>
        </div>

        <div className="quest-question-card">
          <div className="quest-question-meta">
            <span>Question {currentIndex + 1}</span>
            <span>{currentQuestion.difficulty.toUpperCase()}</span>
            <span>⭐ {currentQuestion.points} points</span>
          </div>

          <h2>{currentQuestion.question_text}</h2>

          <p className="quest-instruction">
            Select the correct answer:
          </p>

          <div className="quest-options">
            {currentQuestion.options.map((option, index) => {
              let optionClass = "quest-option";

              if (selectedAnswer === option) {
                optionClass += " selected";
              }

              if (feedback && option === feedback.correct_answer) {
                optionClass += " correct";
              }

              if (
                feedback &&
                selectedAnswer === option &&
                !feedback.correct
              ) {
                optionClass += " incorrect";
              }

              return (
                <button
                  key={`${currentQuestion.id}-${index}`}
                  className={optionClass}
                  onClick={() => setSelectedAnswer(option)}
                  disabled={loading || !!feedback}
                >
                  <span className="option-letter">
                    {String.fromCharCode(65 + index)}
                  </span>

                  <span>{option}</span>

                  {feedback &&
                    option === feedback.correct_answer && (
                      <span className="option-result">✓</span>
                    )}
                </button>
              );
            })}
          </div>

          {error && (
            <div className="quest-error">{error}</div>
          )}

          {feedback && (
            <div
              className={
                feedback.correct
                  ? "quest-feedback correct-feedback"
                  : "quest-feedback incorrect-feedback"
              }
            >
              <h3>
                {feedback.correct
                  ? "🎉 Correct Answer!"
                  : "❌ Not Quite Right!"}
              </h3>

              <p>
                <strong>Correct answer:</strong>{" "}
                {feedback.correct_answer}
              </p>

              <p>{feedback.explanation}</p>

              <p>
                XP earned: <strong>+{feedback.xp_earned}</strong>
              </p>
            </div>
          )}

          {!feedback ? (
            <button
              className="quest-primary-button"
              onClick={handleSubmitAnswer}
              disabled={!selectedAnswer || loading}
            >
              {loading ? "Submitting..." : "Submit Answer →"}
            </button>
          ) : (
            <button
              className="quest-primary-button"
              onClick={handleNextQuestion}
              disabled={loading}
            >
              Next Question →
            </button>
          )}
        </div>

        <div className="quest-bottom-info">
          <span>✅ Correct: {correctAnswers}</span>
          <span>⚡ XP earned: {totalXP}</span>
          <span>🎯 Difficulty: {difficulty}</span>
        </div>

      </div>
    </div>
  );
}

export default PhysicsQuest;
