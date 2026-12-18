import React from "react";
import "./XPProgressBar.css";

const XP_PER_LEVEL = 100;

function XPProgressBar({ xp, level, loading = false, isLoggedIn = true }) {
  const parsedXP = Number(xp);
  const totalXP = Number.isFinite(parsedXP) ? Math.max(0, parsedXP) : 0;

  // The backend advances one level for every 100 total XP.
  const parsedLevel = Number(level);
  const currentLevel = Number.isFinite(parsedLevel) && parsedLevel > 0
    ? Math.floor(parsedLevel)
    : Math.floor(totalXP / XP_PER_LEVEL) + 1;

  const xpWithinLevel = totalXP % XP_PER_LEVEL;
  const progressPercent = (xpWithinLevel / XP_PER_LEVEL) * 100;
  const xpRemaining = XP_PER_LEVEL - xpWithinLevel;

  return (
    <section className="xp-progress-card" aria-label="Player experience progress">
      <div className="xp-progress-heading">
        <div className="xp-player-label">
          <span className="xp-orb" aria-hidden="true">✦</span>
          <div>
            <p className="xp-eyebrow">PLAYER EXPERIENCE</p>
            <h2>{loading ? "Loading XP..." : isLoggedIn ? "Your adventure progress" : "Your XP journey starts here"}</h2>
          </div>
        </div>

        <div className="xp-level-badge">
          <span className="xp-level-caption">LEVEL</span>
          <strong>{loading || !isLoggedIn ? "—" : currentLevel}</strong>
        </div>
      </div>

      <div className="xp-bar-meta">
        <span>
          {loading || !isLoggedIn ? "0 XP" : `${totalXP.toLocaleString()} TOTAL XP`}
        </span>
        <strong>
          {loading || !isLoggedIn ? `0 / ${XP_PER_LEVEL} XP` : `${xpWithinLevel} / ${XP_PER_LEVEL} XP`}
        </strong>
      </div>

      <div
        className="xp-bar-track"
        role="progressbar"
        aria-label="XP progress to next level"
        aria-valuemin={0}
        aria-valuemax={XP_PER_LEVEL}
        aria-valuenow={loading || !isLoggedIn ? 0 : xpWithinLevel}
        aria-valuetext={loading ? "Loading" : `${xpWithinLevel} of ${XP_PER_LEVEL} XP toward the next level`}
      >
        <div
          className="xp-bar-fill"
          style={{ width: `${loading || !isLoggedIn ? 0 : progressPercent}%` }}
        />
      </div>

      <div className="xp-bar-footer">
        <span>{loading ? "Calculating your progress..." : !isLoggedIn ? "Log in to save your progress and earn XP." : `${xpRemaining} XP to Level ${currentLevel + 1}`}</span>
        <span className="xp-next-level">NEXT LEVEL <span aria-hidden="true">➜</span></span>
      </div>
    </section>
  );
}

export default XPProgressBar;
