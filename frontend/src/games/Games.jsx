import { useState, useEffect } from "react";
import { getEducationalGameLeaderboard } from "../api";
import MathChallenge from "./MathChallenge";
import "./Games.css";

function Games({ onOpenChemistry, onOpenPhysics, onBackToDashboard }) {
  const [activeGame, setActiveGame] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardError, setLeaderboardError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadLeaderboard() {
      try {
        const data = await getEducationalGameLeaderboard();
        if (mounted) setLeaderboard(data.leaderboard || []);
      } catch (error) {
        if (mounted) setLeaderboardError(error.message || "Unable to load leaderboard.");
      }
    }

    loadLeaderboard();
    return () => { mounted = false; };
  }, []);

  if (activeGame === "math") {
    return <MathChallenge onBack={() => setActiveGame(null)} />;
  }

  return (
    <div className="games-page">
      <div className="games-heading">
        <div>
          <p className="games-eyebrow">EDUGENIUS GAMING ARENA</p>
          <h1>Choose Your <span>Challenge.</span></h1>
          <p className="games-subtitle">Train your brain. Complete challenges. Earn XP.</p>
        </div>
        <div className="games-heading-actions">
          <button
            type="button"
            className="games-back-button"
            onClick={onBackToDashboard}
            style={{
              padding: "11px 16px",
              borderRadius: "10px",
              border: "1px solid #49327d",
              background: "#1d1830",
              color: "#d8ccff",
              fontWeight: 700,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            ← Back to Dashboard
          </button>
          <div className="games-heading-icon">🎮</div>
        </div>
      </div>

      <section className="games-grid">
        <article className="game-card math-game">
          <div className="game-card-top">
            <span className="game-emoji">🧮</span>
            <span className="game-status">AVAILABLE</span>
          </div>
          <h2>Math Challenge</h2>
          <p>Solve equations, crack puzzles and test your mathematical thinking.</p>
          <div className="game-tags"><span>Logic</span><span>Algebra</span><span>Arithmetic</span></div>
          <button className="game-start-button" onClick={() => setActiveGame("math")}>
            Play Math Challenge →
          </button>
        </article>

        <article className="game-card science-game">
          <div className="game-card-top">
            <span className="game-emoji">🧬</span>
            <span className="game-status">AVAILABLE</span>
          </div>
          <h2>Science Challenge</h2>
          <p>Explore chemistry through element discovery, molecule building, pH challenges and virtual reactions.</p>
          <div className="game-tags"><span>Chemistry Lab</span><span>Elements</span><span>Molecules</span></div>
          <button className="game-start-button" onClick={onOpenChemistry}>
            Explore Science Challenge →
          </button>
        </article>

        <article className="game-card physics-game">
          <div className="game-card-top">
            <span className="game-emoji">⚡</span>
            <span className="game-status">AVAILABLE</span>
          </div>
          <h2>Physics Challenge</h2>
          <p>Explore motion, forces, electricity and gravity through interactive physics simulations and games.</p>
          <div className="game-tags"><span>Physics Lab</span><span>Motion</span><span>Energy</span></div>
          <button className="game-start-button" onClick={onOpenPhysics}>
            Explore Physics Challenge →
          </button>
        </article>
      </section>

      <section className="leaderboard-section">
        <div className="leaderboard-heading">
          <div><p className="games-eyebrow">GLOBAL RANKINGS</p><h2>🏆 Leaderboard</h2></div>
          <span>TOP 10 LEARNERS</span>
        </div>
        {leaderboardError && <p className="games-error">{leaderboardError}</p>}
        {leaderboard.length > 0 ? (
          <div className="leaderboard-list">
            {leaderboard.map((user, index) => (
              <div className={user.is_current_student ? "leaderboard-row current-player" : "leaderboard-row"} key={user.id}>
                <span className="leaderboard-rank">{index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `#${index + 1}`}</span>
                <strong>{user.name}{user.is_current_student && " (You)"}</strong>
                <span className="leaderboard-xp">⭐ {user.xp} XP</span>
              </div>
            ))}
          </div>
        ) : (!leaderboardError && <p className="leaderboard-empty">Loading leaderboard...</p>)}
      </section>
    </div>
  );
}

export default Games;
