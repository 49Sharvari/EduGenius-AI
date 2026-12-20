
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

// Get saved authentication token.
export function getToken() {
  return localStorage.getItem("edugenius_token");
}

// Save authentication token.
export function saveToken(token) {
  localStorage.setItem("edugenius_token", token);
}

// Remove token during logout.
export function removeToken() {
  localStorage.removeItem("edugenius_token");
}

// Common API request function.
async function apiRequest(endpoint, options = {}) {
  const token = getToken();

  const headers = {
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.detail || "Something went wrong. Please try again."
    );
  }

  return data;
}

// Register student.
export async function registerStudent(name, email, password) {
  const data = await apiRequest("/auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name, email, password }),
  });

  saveToken(data.access_token);
  return data.student;
}

// Login student.
export async function loginStudent(email, password) {
  const formData = new URLSearchParams();

  formData.append("username", email);
  formData.append("password", password);

  const data = await apiRequest("/auth/login", {
    method: "POST",
    body: formData,
  });

  saveToken(data.access_token);
  return data.student;
}

// Get authenticated student's profile.
export async function getMyProfile() {
  return apiRequest("/auth/me");
}

// Send a message to EduGenius AI Tutor.
export async function sendAiTutorMessage(
  provider,
  message,
  history = []
) {
  return apiRequest("/ai-tutor/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      provider,
      message,
      history,
    }),
  });
}

// Get Physics Quest history.
export async function getPhysicsQuestHistory() {
  return apiRequest("/physics-quest/history");
}

// Start Physics Quest.
export async function startPhysicsQuest(
  difficulty = "easy",
  limit = 5
) {
  return apiRequest(
    `/physics-quest/start?difficulty=${encodeURIComponent(difficulty)}&limit=${limit}`,
    {
      method: "POST",
    }
  );
}

// Submit a Physics Quest answer.
export async function submitPhysicsQuestAnswer(
  sessionId,
  questionId,
  selectedAnswer
) {
  return apiRequest("/physics-quest/answer", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      session_id: sessionId,
      question_id: questionId,
      selected_answer: selectedAnswer,
    }),
  });
}

// Logout.
export function logoutStudent() {
  removeToken();
  localStorage.removeItem("edugenius_student");
}

// ==========================================
// EDUCATIONAL GAMES API
// ==========================================

// Start Math, Science or Physics Challenge.
export async function startEducationalGame(
  gameType,
  difficulty
) {
  return apiRequest("/educational-games/start", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      game_type: gameType,
      difficulty,
    }),
  });
}

// Submit answers and receive server-calculated score and XP.
export async function submitEducationalGame(
  sessionId,
  answers
) {
  return apiRequest("/educational-games/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      session_id: sessionId,
      answers,
    }),
  });
}

// Get educational game history.
export async function getEducationalGameHistory() {
  return apiRequest("/educational-games/history");
}

// Get the existing EduGenius leaderboard.
export async function getEducationalGameLeaderboard() {
  return apiRequest("/gamification/leaderboard");
}


// ==========================================
// RESHMA'S LEARNING MODULES API
// ==========================================

// Get all available subjects.
export async function getSubjects() {
  return apiRequest("/subjects/");
}

// Get topics belonging to a subject.
export async function getSubjectTopics(subjectId) {
  return apiRequest(`/subjects/${subjectId}/topics`);
}

// Get personalized learning recommendations.
export async function getLearningRecommendations() {
  return apiRequest("/learning/recommendations");
}

// Start an adaptive quiz for a topic.
export async function startAdaptiveQuiz(topicId, limit = 5) {
  return apiRequest(`/quizzes/start/${topicId}?limit=${limit}`);
}

// Submit an adaptive quiz answer.
export async function submitAdaptiveQuizAnswer(
  questionId,
  selectedAnswer,
  timeTaken = 0
) {
  return apiRequest("/quizzes/answer", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      question_id: questionId,
      selected_answer: selectedAnswer,
      time_taken: timeTaken,
    }),
  });
}

// Get student's quiz history.
export async function getQuizHistory() {
  return apiRequest("/quizzes/history");
}


// RESHMA'S MY PROGRESS API

export async function getGamificationProfile() {
  return apiRequest("/gamification/profile");
}

export async function getStudentBadges() {
  return apiRequest("/gamification/badges");
}

export async function getLeaderboard() {
  return apiRequest("/gamification/leaderboard");
}
