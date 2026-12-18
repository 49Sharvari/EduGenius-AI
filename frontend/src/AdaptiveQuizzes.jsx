
import { useEffect, useState } from "react";
import {
  getSubjects,
  getSubjectTopics,
  startAdaptiveQuiz,
  submitAdaptiveQuizAnswer,
} from "./api";
import "./AdaptiveQuizzes.css";

export default function AdaptiveQuizzes() {
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");
  const [quiz, setQuiz] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getSubjects()
      .then((data) => setSubjects(Array.isArray(data) ? data : data.subjects || []))
      .catch((err) => setError(err.message));
  }, []);

  async function handleSubjectChange(subjectId) {
    setSelectedSubject(subjectId);
    setSelectedTopic("");
    setTopics([]);
    setQuiz(null);
    setResult(null);

    if (!subjectId) return;

    try {
      const data = await getSubjectTopics(subjectId);
      setTopics(data.topics || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStartQuiz() {
    if (!selectedTopic) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const data = await startAdaptiveQuiz(selectedTopic, 5);
      setQuiz(data);
      setCurrentIndex(0);
      setSelectedAnswer("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitAnswer() {
    const question = quiz?.questions?.[currentIndex];
    if (!question || !selectedAnswer) return;

    setLoading(true);
    setError("");

    try {
      const data = await submitAdaptiveQuizAnswer(
        question.id,
        selectedAnswer
      );

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleNextQuestion() {
    if (currentIndex + 1 >= quiz.questions.length) {
      setQuiz(null);
      setResult(null);
      return;
    }

    setCurrentIndex((index) => index + 1);
    setSelectedAnswer("");
    setResult(null);
  }

  const question = quiz?.questions?.[currentIndex];

  return (
    <section className="adaptive-quizzes">
      <div className="quiz-heading">
        <p className="quiz-eyebrow">TEST YOUR KNOWLEDGE</p>
        <h1>Adaptive Quizzes</h1>
        <p>Practice topics and improve your learning mastery.</p>
      </div>

      <div className="quiz-selection">
        <label>Choose Subject</label>
        <select
          value={selectedSubject}
          onChange={(e) => handleSubjectChange(e.target.value)}
        >
          <option value="">Select a subject</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>

        <label>Choose Topic</label>
        <select
          value={selectedTopic}
          onChange={(e) => setSelectedTopic(e.target.value)}
          disabled={!topics.length}
        >
          <option value="">Select a topic</option>
          {topics.map((topic) => (
            <option key={topic.id} value={topic.id}>
              {topic.name}
            </option>
          ))}
        </select>

        <button
          onClick={handleStartQuiz}
          disabled={!selectedTopic || loading}
        >
          {loading ? "Loading..." : "Start Quiz"}
        </button>
      </div>

      {error && <p className="quiz-error">{error}</p>}

      {question && (
        <div className="question-card">
          <p className="question-count">
            Question {currentIndex + 1} of {quiz.total_questions}
          </p>

          <h2>{question.question_text}</h2>

          <div className="quiz-options">
            {question.options.map((option, index) => (
              <button
                key={index}
                className={
                  selectedAnswer === option ? "selected" : ""
                }
                disabled={!!result || loading}
                onClick={() => setSelectedAnswer(option)}
              >
                {option}
              </button>
            ))}
          </div>

          {!result ? (
            <button
              className="submit-answer"
              onClick={handleSubmitAnswer}
              disabled={!selectedAnswer || loading}
            >
              {loading ? "Checking..." : "Submit Answer"}
            </button>
          ) : (
            <div className="answer-result">
              <h3>{result.is_correct ? "Correct! 🎉" : "Not quite!"}</h3>
              <p>{result.explanation}</p>
              <p>XP earned: {result.xp_earned}</p>
              <button onClick={handleNextQuestion}>
                {currentIndex + 1 >= quiz.questions.length
                  ? "Finish Quiz"
                  : "Next Question"}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
