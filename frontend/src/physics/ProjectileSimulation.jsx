
import { useEffect, useMemo, useRef, useState } from "react";
import Phaser from "phaser";
import ProjectileScene from "./ProjectileScene";
import "./ProjectileSimulation.css";

const DEFAULTS = {
  angle: 35,
  velocity: 20,
  gravity: 9.8,
  power: 100
};

export default function ProjectileSimulation() {
  const hostRef = useRef(null);
  const gameRef = useRef(null);
  const sceneRef = useRef(null);

  const [settings, setSettings] = useState(DEFAULTS);
  const [status, setStatus] = useState("READY");

  const data = useMemo(() => {
    const rad = settings.angle * Math.PI / 180;
    const speed = settings.velocity * settings.power / 100;

    const vx = speed * Math.cos(rad);
    const vy = speed * Math.sin(rad);
    const g = settings.gravity;

    const flight =
      (vy + Math.sqrt(vy * vy + 2 * g * 4.5)) / g;

    return {
      speed,
      height: (vy * vy) / (2 * g),
      time: flight,
      range: vx * flight
    };
  }, [settings]);

  useEffect(() => {
    if (!hostRef.current || gameRef.current) return;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      width: 900,
      height: 470,
      parent: hostRef.current,
      backgroundColor: "#080d20",
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      scene: [ProjectileScene],
      render: {
        antialias: true
      }
    });

    gameRef.current = game;

    const attach = () => {
      const scene = game.scene.getScene("ProjectileScene");

      if (scene && scene.sys.isActive()) {
        sceneRef.current = scene;
        scene.updateSettings(DEFAULTS);
      }
    };

    game.events.once("ready", attach);

    const timer = window.setTimeout(attach, 500);

    return () => {
      window.clearTimeout(timer);
      game.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const scene =
      sceneRef.current ||
      gameRef.current?.scene.getScene("ProjectileScene");

    if (scene?.cannonBarrel) {
      sceneRef.current = scene;
      scene.updateSettings(settings);
      setStatus("READY");
    }
  }, [settings]);

  const change = (key, value) => {
    setSettings(current => ({
      ...current,
      [key]: Number(value)
    }));
  };

  const launch = () => {
    const scene =
      sceneRef.current ||
      gameRef.current?.scene.getScene("ProjectileScene");

    if (scene?.launch) {
      scene.launch();
      setStatus("IN FLIGHT");
    }
  };

  const pause = () => {
    sceneRef.current?.pause();
    setStatus("PAUSED");
  };

  const resume = () => {
    sceneRef.current?.resume();
    setStatus("IN FLIGHT");
  };

  const reset = () => {
    sceneRef.current?.resetProjectile();
    setStatus("READY");
  };

  const sliders = [
    {
      key: "angle",
      label: "Launch angle",
      min: 5,
      max: 85,
      step: 1,
      unit: "°",
      help: "Direction of the cannon barrel"
    },
    {
      key: "velocity",
      label: "Initial velocity",
      min: 5,
      max: 40,
      step: 1,
      unit: "m/s",
      help: "Starting speed of the projectile"
    },
    {
      key: "gravity",
      label: "Gravity",
      min: 1,
      max: 20,
      step: 0.1,
      unit: "m/s²",
      help: "Downward acceleration"
    },
    {
      key: "power",
      label: "Launch power",
      min: 25,
      max: 100,
      step: 5,
      unit: "%",
      help: "Cannon power multiplier"
    }
  ];

  return (
    <main className="projectile-lab">
      <header className="projectile-heading">
        <div className="projectile-eyebrow">
          EDUGENIUS • INTERACTIVE PHYSICS
        </div>

        <h1>
          Projectile Motion <span>Laboratory</span>
        </h1>

        <p>
          Adjust the cannon, launch a projectile and explore
          its motion through the air.
        </p>
      </header>

      <section className="projectile-concept-card">
        <div>
          <span className="projectile-label">EXPERIMENT 04</span>

          <h2>Motion in two dimensions</h2>

          <p>
            Horizontal velocity remains constant while gravity
            accelerates the projectile downward.
          </p>
        </div>

        <div className="projectile-formula">
          y = v₀ᵧt − ½gt²
        </div>
      </section>

      <section className="projectile-workspace">
        <div className="projectile-simulation-panel">
          <div className="projectile-panel-top">
            <strong><i /> LIVE SIMULATION</strong>

            <span
              className={
                status === "IN FLIGHT"
                  ? "projectile-status running"
                  : "projectile-status"
              }
            >
              {status}
            </span>
          </div>

          <div className="projectile-game-frame">
            <div
              ref={hostRef}
              className="projectile-game-host"
            />
          </div>

          <div className="projectile-actions">
            <button
              className="primary"
              onClick={launch}
              disabled={status === "IN FLIGHT"}
            >
              ▶ Launch
            </button>

            <button
              onClick={pause}
              disabled={status !== "IN FLIGHT"}
            >
              Ⅱ Pause
            </button>

            <button
              onClick={resume}
              disabled={status !== "PAUSED"}
            >
              ↻ Resume
            </button>

            <button
              className="reset"
              onClick={reset}
            >
              ⟲ Reset
            </button>
          </div>
        </div>

        <aside className="projectile-controls">
          <div className="projectile-controls-title">
            <div>
              <span className="projectile-label">
                EXPERIMENT SETTINGS
              </span>

              <h2>Launch controls</h2>
            </div>

            <b>⌁</b>
          </div>

          {sliders.map(item => (
            <div
              className="projectile-control"
              key={item.key}
            >
              <div className="projectile-control-heading">
                <label htmlFor={`projectile-${item.key}`}>
                  {item.label}
                </label>

                <output>
                  {settings[item.key]}{item.unit}
                </output>
              </div>

              <input
                id={`projectile-${item.key}`}
                type="range"
                min={item.min}
                max={item.max}
                step={item.step}
                value={settings[item.key]}
                onChange={e =>
                  change(item.key, e.target.value)
                }
              />

              <div className="projectile-range-labels">
                <span>{item.min}{item.unit}</span>
                <span>{item.max}{item.unit}</span>
              </div>

              <small>{item.help}</small>
            </div>
          ))}

          <div className="projectile-tip">
            <b>TIP</b>
            <span>
              Change one setting at a time to see how it
              affects the projectile's motion.
            </span>
          </div>
        </aside>
      </section>

      <section className="projectile-readings">
        <div className="projectile-section-heading">
          <div>
            <span className="projectile-label">LIVE DATA</span>
            <h2>Flight readings</h2>
          </div>

          <small>Calculated from current settings</small>
        </div>

        <div className="projectile-reading-grid">
          <article>
            <span>INITIAL SPEED</span>
            <strong>
              {data.speed.toFixed(1)} <small>m/s</small>
            </strong>
            <p>Resultant launch velocity</p>
          </article>

          <article>
            <span>MAXIMUM HEIGHT</span>
            <strong>
              {data.height.toFixed(1)} <small>m</small>
            </strong>
            <p>Peak above launch point</p>
          </article>

          <article>
            <span>FLIGHT TIME</span>
            <strong>
              {data.time.toFixed(2)} <small>s</small>
            </strong>
            <p>Estimated time in the air</p>
          </article>

          <article>
            <span>HORIZONTAL RANGE</span>
            <strong>
              {data.range.toFixed(1)} <small>m</small>
            </strong>
            <p>Estimated horizontal distance</p>
          </article>
        </div>
      </section>

      <section className="projectile-theory">
        <span className="projectile-label">
          THE PHYSICS BEHIND IT
        </span>

        <h2>What should you observe?</h2>

        <div className="projectile-theory-grid">
          <div>
            <b>Horizontal motion</b>
            <p>
              Ignoring air resistance, horizontal velocity
              stays constant: x = v₀ₓt.
            </p>
          </div>

          <div>
            <b>Vertical motion</b>
            <p>
              Gravity changes vertical velocity over time:
              vᵧ = v₀ᵧ − gt.
            </p>
          </div>

          <div>
            <b>Projectile motion</b>
            <p>
              Horizontal and vertical motion combine to
              create a curved path.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
