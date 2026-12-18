
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";

import {
  createNewtonState,
  resetNewtonState,
  pushNewtonCart,
  updateNewtonState,
  drawNewtonScene,
  syncNewtonSettings
} from "./NewtonScene";

import "./NewtonSimulation.css";

const LAW_INFO = {
  first: {
    number: "01",
    title: "First Law of Motion",
    subtitle:
      "An object remains at rest or continues in uniform motion unless acted upon by an unbalanced external force.",
    formula: "ΣF = 0 → constant velocity",
    description:
      "Apply a push. The cart continues moving due to inertia. Friction gradually slows it down."
  },
  second: {
    number: "02",
    title: "Second Law of Motion",
    subtitle:
      "An object's acceleration depends on the net force acting on it and its mass.",
    formula: "F = m × a",
    description:
      "Change force and mass to explore how acceleration changes. The applied force releases after a short time."
  },
  third: {
    number: "03",
    title: "Third Law of Motion",
    subtitle:
      "For every action, there is an equal and opposite reaction.",
    formula: "Fₐᵦ = −Fᵦₐ",
    description:
      "Choose the direction of Cart A. Both carts approach and collide. Experiment with both masses."
  }
};

function NewtonSimulation() {
  const canvasRef = useRef(null);
  const stateRef = useRef(createNewtonState("first"));
  const animationRef = useRef(null);
  const previousTimeRef = useRef(0);

  const [law, setLaw] = useState("first");
  const [mass, setMass] = useState(5);
  const [secondMass, setSecondMass] = useState(10);
  const [force, setForce] = useState(30);
  const [friction, setFriction] = useState(0.15);
  const [speed, setSpeed] = useState(1);
  const [direction, setDirection] = useState("left");

  const [running, setRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  const [readings, setReadings] = useState({
    time: 0,
    velocity: 0,
    acceleration: 0,
    netForce: 0,
    secondVelocity: 0,
    secondAcceleration: 0
  });

  const settings = useMemo(
    () => ({
      mass,
      secondMass,
      force,
      friction,
      speed,
      direction
    }),
    [mass, secondMass, force, friction, speed, direction]
  );

  const info = LAW_INFO[law];

  const stopAnimation = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }

    previousTimeRef.current = 0;
  }, []);

  const paint = useCallback(() => {
    if (!canvasRef.current) return;

    drawNewtonScene(
      canvasRef.current,
      stateRef.current,
      settings
    );
  }, [settings]);

  const updateReadings = useCallback(() => {
    const current = stateRef.current;

    setReadings({
      time: current.time,
      velocity: current.velocity,
      acceleration: current.acceleration,
      netForce: current.netForce || 0,
      secondVelocity: current.secondVelocity,
      secondAcceleration: current.secondAcceleration
    });
  }, []);

  useEffect(() => {
    stateRef.current = syncNewtonSettings(
      stateRef.current,
      settings
    );

    paint();
    updateReadings();
  }, [settings, paint, updateReadings]);

  const animate = useCallback((timestamp) => {
    if (!previousTimeRef.current) {
      previousTimeRef.current = timestamp;
    }

    const delta = Math.min(
      (timestamp - previousTimeRef.current) / 1000,
      0.04
    );

    previousTimeRef.current = timestamp;

    stateRef.current = updateNewtonState(
      stateRef.current,
      delta,
      settings
    );

    paint();
    updateReadings();

    if (!stateRef.current.running) {
      setRunning(false);
      animationRef.current = null;
      previousTimeRef.current = 0;
      return;
    }

    animationRef.current =
      requestAnimationFrame(animate);
  }, [settings, paint, updateReadings]);

  useEffect(() => {
    paint();

    if (running) {
      previousTimeRef.current = 0;
      animationRef.current =
        requestAnimationFrame(animate);
    } else {
      stopAnimation();
      paint();
      updateReadings();
    }

    return stopAnimation;
  }, [
    running,
    animate,
    stopAnimation,
    paint,
    updateReadings
  ]);

  useEffect(() => {
    return () => stopAnimation();
  }, [stopAnimation]);

  const resetSimulation = () => {
    setRunning(false);
    setHasStarted(false);

    stateRef.current = resetNewtonState(law, settings);

    setReadings({
      time: 0,
      velocity: 0,
      acceleration: 0,
      netForce: 0,
      secondVelocity: 0,
      secondAcceleration: 0
    });

    requestAnimationFrame(paint);
  };

  const changeLaw = (nextLaw) => {
    setRunning(false);
    setHasStarted(false);
    setLaw(nextLaw);

    stateRef.current = resetNewtonState(
      nextLaw,
      settings
    );

    setReadings({
      time: 0,
      velocity: 0,
      acceleration: 0,
      netForce: 0,
      secondVelocity: 0,
      secondAcceleration: 0
    });

    requestAnimationFrame(() => {
      if (canvasRef.current) {
        drawNewtonScene(
          canvasRef.current,
          stateRef.current,
          settings
        );
      }
    });
  };

  const startSimulation = () => {
    if (running) return;

    if (!hasStarted) {
      if (law === "first" || law === "third") {
        stateRef.current = pushNewtonCart(
          stateRef.current
        );
      }

      setHasStarted(true);
    }

    stateRef.current.running = true;
    setRunning(true);
  };

  const pauseSimulation = () => {
    stateRef.current.running = false;
    setRunning(false);
  };

  const resumeSimulation = () => {
    if (!hasStarted) {
      startSimulation();
      return;
    }

    stateRef.current.running = true;
    setRunning(true);
  };

  const changeDirection = (value) => {
    setDirection(value);

    setRunning(false);
    setHasStarted(false);

    const nextSettings = {
      ...settings,
      direction: value
    };

    stateRef.current = resetNewtonState(
      law,
      nextSettings
    );

    setReadings({
      time: 0,
      velocity: 0,
      acceleration: 0,
      netForce: 0,
      secondVelocity: 0,
      secondAcceleration: 0
    });

    requestAnimationFrame(() => {
      if (canvasRef.current) {
        drawNewtonScene(
          canvasRef.current,
          stateRef.current,
          nextSettings
        );
      }
    });
  };

  const changeSetting = (setter, value) => {
    setter(Number(value));
  };

  return (
    <div className="newton-lab">

      <header className="newton-heading">
        <div className="newton-eyebrow">
          EDUGENIUS • INTERACTIVE PHYSICS
        </div>

        <h1>
          Newton’s Laws <span>Laboratory</span>
        </h1>

        <p>
          Experiment with motion, force and the laws
          that govern our physical world.
        </p>
      </header>

      <nav
        className="newton-law-tabs"
        aria-label="Select Newton's law"
      >
        {Object.entries(LAW_INFO).map(([key, item]) => (
          <button
            key={key}
            className={`newton-law-tab ${
              law === key ? "active" : ""
            }`}
            onClick={() => changeLaw(key)}
          >
            <span className="newton-tab-number">
              {item.number}
            </span>

            <span>
              {key === "first"
                ? "First Law"
                : key === "second"
                ? "Second Law"
                : "Third Law"}
            </span>
          </button>
        ))}
      </nav>

      <section className="newton-concept-card">
        <div>
          <span className="newton-concept-label">
            EXPERIMENT {info.number}
          </span>

          <h2>{info.title}</h2>
          <p>{info.subtitle}</p>
        </div>

        <div className="newton-formula">
          {info.formula}
        </div>
      </section>

      <section className="newton-workspace">

        <div className="newton-simulation-panel">
          <div className="newton-panel-top">
            <div>
              <span className="newton-live-dot" />
              <strong>LIVE SIMULATION</strong>
            </div>

            <span
              className={`newton-status ${
                running ? "is-running" : ""
              }`}
            >
              {running ? "RUNNING" : "PAUSED"}
            </span>
          </div>

          <canvas
            ref={canvasRef}
            className="newton-canvas"
            width={900}
            height={470}
          />

          <div className="newton-action-row">
            <button
              className="newton-btn primary"
              onClick={startSimulation}
              disabled={running}
            >
              ▶ Start
            </button>

            <button
              className="newton-btn"
              onClick={pauseSimulation}
              disabled={!running}
            >
              Ⅱ Pause
            </button>

            <button
              className="newton-btn"
              onClick={resumeSimulation}
              disabled={running || !hasStarted}
            >
              ↻ Resume
            </button>

            <button
              className="newton-btn reset"
              onClick={resetSimulation}
            >
              ⟲ Reset
            </button>
          </div>
        </div>

        <aside className="newton-controls-panel">

          <div className="newton-panel-title">
            <div>
              <span className="newton-concept-label">
                EXPERIMENT SETTINGS
              </span>

              <h3>Control Panel</h3>
            </div>

            <span className="newton-settings-icon">⚙</span>
          </div>

          <div className="newton-control">
            <div className="newton-control-label">
              <label htmlFor="newton-force">
                Applied force
              </label>

              <strong>{force} N</strong>
            </div>

            <input
              id="newton-force"
              type="range"
              min="0"
              max="100"
              step="1"
              value={force}
              onChange={(event) =>
                changeSetting(setForce, event.target.value)
              }
            />

            <div className="newton-range-labels">
              <span>0 N</span>
              <span>100 N</span>
            </div>
          </div>

          <div className="newton-control">
            <div className="newton-control-label">
              <label htmlFor="newton-mass">
                Cart A mass
              </label>

              <strong>{mass} kg</strong>
            </div>

            <input
              id="newton-mass"
              type="range"
              min="1"
              max="20"
              step="1"
              value={mass}
              onChange={(event) =>
                changeSetting(setMass, event.target.value)
              }
            />

            <div className="newton-range-labels">
              <span>1 kg</span>
              <span>20 kg</span>
            </div>
          </div>

          {law === "third" && (
            <>
              <div className="newton-control">
                <div className="newton-control-label">
                  <label htmlFor="newton-second-mass">
                    Cart B mass
                  </label>

                  <strong>{secondMass} kg</strong>
                </div>

                <input
                  id="newton-second-mass"
                  type="range"
                  min="1"
                  max="20"
                  step="1"
                  value={secondMass}
                  onChange={(event) =>
                    changeSetting(setSecondMass, event.target.value)
                  }
                />

                <div className="newton-range-labels">
                  <span>1 kg</span>
                  <span>20 kg</span>
                </div>
              </div>

              <div className="newton-control">
                <div className="newton-control-label">
                  <label htmlFor="newton-direction">
                    Cart A direction
                  </label>

                  <strong>
                    {direction === "right" ? "→ Right" : "← Left"}
                  </strong>
                </div>

                <select
                  id="newton-direction"
                  className="newton-direction-select"
                  value={direction}
                  onChange={(event) =>
                    changeDirection(event.target.value)
                  }
                >
                  <option value="left">← Cart A moves left</option>
                  <option value="right">→ Cart A moves right</option>
                </select>

                <div className="newton-range-labels">
                  <span>Cart B moves opposite</span>
                </div>
              </div>
            </>
          )}

          <div className="newton-control">
            <div className="newton-control-label">
              <label htmlFor="newton-friction">
                Surface friction
              </label>

              <strong>{friction.toFixed(2)}</strong>
            </div>

            <input
              id="newton-friction"
              type="range"
              min="0"
              max="0.8"
              step="0.05"
              value={friction}
              onChange={(event) =>
                changeSetting(setFriction, event.target.value)
              }
            />

            <div className="newton-range-labels">
              <span>None</span>
              <span>High</span>
            </div>
          </div>

          <div className="newton-control">
            <div className="newton-control-label">
              <label htmlFor="newton-speed">
                Simulation speed
              </label>

              <strong>
                {speed === 0.5
                  ? "Slow"
                  : speed === 1
                  ? "Normal"
                  : "Fast"}
              </strong>
            </div>

            <input
              id="newton-speed"
              type="range"
              min="0.5"
              max="2"
              step="0.5"
              value={speed}
              onChange={(event) =>
                changeSetting(setSpeed, event.target.value)
              }
            />

            <div className="newton-range-labels">
              <span>0.5×</span>
              <span>2×</span>
            </div>
          </div>

          <div className="newton-hint">
            <span>💡</span>
            <p>{info.description}</p>
          </div>

        </aside>
      </section>

      <section className="newton-results">

        <div className="newton-results-heading">
          <div>
            <span className="newton-concept-label">
              REAL-TIME MEASUREMENTS
            </span>

            <h3>Physics Readings</h3>
          </div>

          <span className="newton-units">SI UNITS</span>
        </div>

        <div className="newton-metric-grid">

          <div className="newton-metric">
            <span>Applied force</span>
            <strong>
              {force.toFixed(1)} <small>N</small>
            </strong>
          </div>

          <div className="newton-metric">
            <span>Cart A mass</span>
            <strong>
              {mass.toFixed(1)} <small>kg</small>
            </strong>
          </div>

          {law === "third" && (
            <div className="newton-metric">
              <span>Cart B mass</span>
              <strong>
                {secondMass.toFixed(1)} <small>kg</small>
              </strong>
            </div>
          )}

          <div className="newton-metric">
            <span>{law === "third" ? "Contact force on A" : "Net force on A"}</span>
            <strong>
              {readings.netForce.toFixed(2)} <small>N</small>
            </strong>
          </div>

          <div className="newton-metric">
            <span>Acceleration A</span>
            <strong>
              {readings.acceleration.toFixed(2)} <small>m/s²</small>
            </strong>
          </div>

          <div className="newton-metric">
            <span>Velocity A</span>
            <strong>
              {readings.velocity.toFixed(2)} <small>m/s</small>
            </strong>
          </div>

          {law === "third" && (
            <>
              <div className="newton-metric">
                <span>Acceleration B</span>
                <strong>
                  {readings.secondAcceleration.toFixed(2)} <small>m/s²</small>
                </strong>
              </div>

              <div className="newton-metric">
                <span>Velocity B</span>
                <strong>
                  {readings.secondVelocity.toFixed(2)} <small>m/s</small>
                </strong>
              </div>
            </>
          )}

        </div>
      </section>
    </div>
  );
}

export default NewtonSimulation;
