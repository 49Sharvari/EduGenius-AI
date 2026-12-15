
import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

import { sendAiTutorMessage } from "./api";

import "katex/dist/katex.min.css";
import "./AITutor.css";

function AITutor({ onBack }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // Clean escaped Markdown and normalize line endings.
  function cleanMarkdown(content) {
    return content
      .replace(/\\([*_#`~>])/g, "$1")
      .replace(/\r\n/g, "\n");
  }

  // Send a message to the Gemini AI Tutor.
  async function handleSend(messageText = input) {
    const message = messageText.trim();

    if (!message || loading) return;

    const previousMessages = messages;

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: message,
      },
    ]);

    setInput("");
    setError("");
    setLoading(true);

    try {
      const history = previousMessages.slice(-10).map((item) => ({
        role: item.role,
        content: item.content,
      }));

      const response = await sendAiTutorMessage(
        "gemini",
        message,
        history
      );

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: response.answer,
        },
      ]);
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to EduGenius. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // Enter sends; Shift + Enter creates a new line.
  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  }

  // Clear conversation.
  function clearChat() {
    if (loading) return;

    setMessages([]);
    setInput("");
    setError("");
  }

  const suggestions = [
    "Explain Newton's laws of motion with examples",
    "Help me understand machine learning",
    "Explain Python loops with examples",
    "Teach me basic calculus",
  ];

  return (
    <div className="ai-tutor-page">

      <div className="ai-tutor-container">

        {/* HEADER */}

        <header className="ai-tutor-header">

          <button
            className="ai-tutor-back-button"
            onClick={onBack}
          >
            ← Dashboard
          </button>

          <div className="ai-tutor-title">

            <div className="ai-tutor-logo">
              ✦
            </div>

            <div>
              <h1>EduGenius AI Tutor</h1>
              <p>Your personal AI-powered learning companion</p>
            </div>

          </div>

          <div className="ai-tutor-header-actions">

            <span className="gemini-status">
              <span className="status-dot"></span>
              Gemini connected
            </span>

            <button
              className="clear-chat-button"
              onClick={clearChat}
              disabled={loading || messages.length === 0}
            >
              Clear chat
            </button>

          </div>

        </header>

        {/* CHAT AREA */}

        <main className="ai-tutor-chat">

          {messages.length === 0 ? (

            /* WELCOME SCREEN */

            <div className="ai-tutor-welcome">

              <div className="welcome-icon">
                ✦
              </div>

              <h2>
                What would you like to learn today?
              </h2>

              <p>
                Ask questions, understand difficult concepts,
                and explore new topics with your AI tutor.
              </p>

              <div className="suggestion-grid">

                {suggestions.map((suggestion) => (

                  <button
                    key={suggestion}
                    className="suggestion-card"
                    onClick={() => handleSend(suggestion)}
                    disabled={loading}
                  >
                    <span>✧</span>
                    {suggestion}
                  </button>

                ))}

              </div>

            </div>

          ) : (

            /* CHAT MESSAGES */

            <div className="chat-messages">

              {messages.map((message, index) => (

                <div
                  key={index}
                  className={`chat-message ${
                    message.role === "user"
                      ? "user-message"
                      : "assistant-message"
                  }`}
                >

                  <div className="message-avatar">
                    {message.role === "user" ? "You" : "✦"}
                  </div>

                  <div className="message-content">

                    <span className="message-sender">
                      {message.role === "user"
                        ? "You"
                        : "EduGenius Tutor"}
                    </span>

                    <div className="message-text">

                      {message.role === "assistant" ? (

                        <ReactMarkdown
                          remarkPlugins={[
                            remarkGfm,
                            remarkMath,
                          ]}
                          rehypePlugins={[
                            rehypeKatex,
                          ]}
                        >
                          {cleanMarkdown(message.content)}
                        </ReactMarkdown>

                      ) : (

                        <p>{message.content}</p>

                      )}

                    </div>

                  </div>

                </div>

              ))}

              {/* TYPING INDICATOR */}

              {loading && (

                <div className="chat-message assistant-message">

                  <div className="message-avatar">
                    ✦
                  </div>

                  <div className="message-content">

                    <span className="message-sender">
                      EduGenius Tutor
                    </span>

                    <div className="typing-indicator">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>

                  </div>

                </div>

              )}

              <div ref={messagesEndRef} />

            </div>

          )}

          {/* ERROR MESSAGE */}

          {error && (
            <div className="ai-tutor-error">
              {error}
            </div>
          )}

        </main>

        {/* MESSAGE INPUT */}

        <footer className="ai-tutor-input-area">

          <div className="ai-tutor-input-box">

            <textarea
              value={input}
              onChange={(event) =>
                setInput(event.target.value)
              }
              onKeyDown={handleKeyDown}
              placeholder="Ask EduGenius anything..."
              rows={2}
              maxLength={10000}
              disabled={loading}
            />

            <button
              className="send-message-button"
              onClick={() => handleSend()}
              disabled={!input.trim() || loading}
            >
              {loading ? "..." : "➤"}
            </button>

          </div>

          <p className="ai-tutor-disclaimer">
            Powered by Gemini · Check important answers
            with trusted sources.
            <br />
            Press Enter to send, Shift + Enter for a new line.
          </p>

        </footer>

      </div>

    </div>
  );
}

export default AITutor;
