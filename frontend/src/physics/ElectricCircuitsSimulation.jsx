
import { useMemo, useState } from "react";
import {
  calculateCircuit,
  getCircuitExplanation
} from "./ElectricCircuitScene";

import "./ElectricCircuitsSimulation.css";

function ElectricCircuitsSimulation() {
  const [voltage, setVoltage] = useState(6);
  const [resistance, setResistance] = useState(10);
  const [isClosed, setIsClosed] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  const circuit = useMemo(
    () => calculateCircuit(voltage, resistance, isClosed),
    [voltage, resistance, isClosed]
  );

  const brightness = circuit.brightness;

  const bulbColor = !isClosed
    ? "#475569"
    : brightness > 0.7
      ? "#fff7ae"
      : brightness > 0.35
        ? "#facc15"
        : "#fb923c";

  const explanation = getCircuitExplanation(
    voltage,
    resistance,
    isClosed
  );

  const startSimulation = () => {
    setIsClosed(true);
    setIsRunning(true);
  };

  const pauseSimulation = () => {
    setIsClosed(false);
    setIsRunning(false);
  };

  const resetSimulation = () => {
    setVoltage(6);
    setResistance(10);
    setIsClosed(false);
    setIsRunning(false);
  };

  const toggleSwitch = () => {
    const nextState = !isClosed;
    setIsClosed(nextState);
    setIsRunning(nextState);
  };

  const bulbStyle = {
    "--bulb-brightness": brightness,
    "--bulb-color": bulbColor
  };

  return (
    <div className="electric-lab">
      <header className="electric-heading">
        <p>EDUGENIUS INTERACTIVE PHYSICS</p>
        <h1>
          Electric <span>Circuits Lab</span>
        </h1>
        <div>
          Build a circuit, control electricity and discover Ohm's Law.
        </div>
      </header>

      <section className="electric-concept-card">
        <div className="electric-concept-icon">⚡</div>
        <div>
          <h2>How does an electric circuit work?</h2>
          <p>
            An electric circuit is a closed path through which electric
            current flows. A battery provides voltage, while resistance
            opposes the flow of current. Close the switch to complete
            the circuit and light the bulb.
          </p>
          <strong>Ohm's Law: V = I × R</strong>
        </div>
      </section>

      <section className="electric-workspace">
        <div className="electric-simulation-panel">
          <div className="electric-panel-heading">
            <div>
              <h2>Live Circuit Simulation</h2>
              <p>Series circuit with a battery, switch and bulb</p>
            </div>

            <span className={isClosed ? "electric-status on" : "electric-status"}>
              {isClosed ? "CIRCUIT CLOSED" : "CIRCUIT OPEN"}
            </span>
          </div>

          <div
            className={`electric-circuit-canvas ${isClosed ? "circuit-active" : ""}`}
          >
            <svg
              viewBox="0 0 700 390"
              role="img"
              aria-label="Animated electric circuit with battery, switch, bulb and resistor"
            >
              <defs>
                <filter id="bulbGlow">
                  <feGaussianBlur stdDeviation="13" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Main circuit wires */}
              <path d="M145 90 H280" className="circuit-wire" />
              <path d="M420 90 H555 V275 H480" className="circuit-wire" />
              <path d="M340 275 H145 V90" className="circuit-wire" />

              {/* Moving current particles */}
              {isClosed && (
                <path
                  d="M145 90 H555 V275 H145 Z"
                  className="current-flow"
                  style={{
                    animationDuration: `${Math.max(0.45, 2.8 / Math.max(circuit.current, 0.1))}s`
                  }}
                />
              )}

              {/* Switch */}
              <line x1="280" y1="90" x2="315" y2="90" className="circuit-wire" />
              <line x1="385" y1="90" x2="420" y2="90" className="circuit-wire" />

              <circle cx="315" cy="90" r="6" className="switch-contact" />
              <circle cx="385" cy="90" r="6" className="switch-contact" />

              <line
                x1="315"
                y1="90"
                x2={isClosed ? "385" : "365"}
                y2={isClosed ? "90" : "55"}
                className="switch-lever"
              />

              <text x="350" y="35" textAnchor="middle" className="circuit-label">
                SWITCH
              </text>

              <text x="350" y="125" textAnchor="middle" className="circuit-small-label">
                {isClosed ? "CLOSED" : "OPEN"}
              </text>

              {/* Battery */}
              <line x1="115" y1="155" x2="175" y2="155" className="battery-short" />
              <line x1="100" y1="185" x2="190" y2="185" className="battery-long" />

              <line x1="145" y1="90" x2="145" y2="155" className="circuit-wire" />
              <line x1="145" y1="185" x2="145" y2="275" className="circuit-wire" />

              <text x="145" y="145" textAnchor="middle" className="battery-sign">
                +
              </text>
              <text x="145" y="215" textAnchor="middle" className="battery-sign">
                −
              </text>

              <text x="65" y="230" className="circuit-label">
                BATTERY
              </text>

              <text x="65" y="250" className="circuit-small-label">
                {voltage} V
              </text>

              {/* Bulb glow - dynamically changes with power */}
              {isClosed && (
                <>
                  <circle
                    cx="555"
                    cy="182"
                    r={20 + brightness * 35}
                    className="bulb-glow"
                    style={{
                      opacity: 0.08 + brightness * 0.72,
                      fill: bulbColor
                    }}
                    filter="url(#bulbGlow)"
                  />

                  <circle
                    cx="555"
                    cy="182"
                    r={42 + brightness * 18}
                    className="bulb-outer-glow"
                    style={{
                      opacity: brightness * 0.38,
                      fill: bulbColor
                    }}
                  />
                </>
              )}

              {/* Bulb connections */}
              <line x1="555" y1="90" x2="555" y2="145" className="circuit-wire" />
              <line x1="555" y1="220" x2="555" y2="275" className="circuit-wire" />

              {/* Bulb */}
              <circle
                cx="555"
                cy="182"
                r="34"
                className={isClosed ? "bulb-glass glowing" : "bulb-glass"}
                style={{
                  fill: isClosed ? bulbColor : "#334155",
                  opacity: isClosed ? 0.45 + brightness * 0.55 : 1
                }}
              />

              <path
                d="M540 167 L570 197 M570 167 L540 197"
                className={isClosed ? "bulb-filament glowing" : "bulb-filament"}
                style={{
                  stroke: isClosed ? "#fffde7" : "#94a3b8",
                  strokeWidth: isClosed ? 3 + brightness * 3 : 4
                }}
              />

              <text x="555" y="235" textAnchor="middle" className="circuit-label">
                BULB
              </text>

              <text x="555" y="253" textAnchor="middle" className="circuit-small-label">
                {isClosed ? `${Math.round(brightness * 100)}% BRIGHTNESS` : "OFF"}
              </text>

              {/* Resistor */}
              <path
                d="M480 275 L465 260 L445 290 L425 260 L405 290 L385 260 L365 290 L340 275"
                className="resistor-line"
              />

              <text x="410" y="325" textAnchor="middle" className="circuit-label">
                RESISTOR
              </text>

              <text x="410" y="345" textAnchor="middle" className="circuit-small-label">
                {resistance} Ω
              </text>

              {isClosed && (
                <text x="240" y="72" className="current-label">
                  CURRENT →
                </text>
              )}

              <text x="350" y="380" textAnchor="middle" className="circuit-footer">
                {isClosed
                  ? "Electric current is flowing through the complete circuit."
                  : "Close the switch to complete the circuit."}
              </text>
            </svg>
          </div>

          <div className="electric-brightness-indicator">
            <span>Bulb brightness</span>
            <div className="brightness-track">
              <div
                className="brightness-fill"
                style={{
                  width: `${isClosed ? brightness * 100 : 0}%`,
                  background: bulbColor
                }}
              />
            </div>
            <strong>{isClosed ? `${Math.round(brightness * 100)}%` : "0%"}</strong>
          </div>

          <div className="electric-action-buttons">
            <button onClick={startSimulation}>
              ▶ Start
            </button>

            <button
              className="electric-pause-button"
              onClick={pauseSimulation}
              disabled={!isRunning}
            >
              Ⅱ Pause
            </button>

            <button
              className="electric-reset-button"
              onClick={resetSimulation}
            >
              ↻ Reset
            </button>
          </div>

          <button
            className={`electric-switch-button ${isClosed ? "switch-active" : ""}`}
            onClick={toggleSwitch}
          >
            <span>{isClosed ? "●" : "○"}</span>
            {isClosed ? "Open Circuit Switch" : "Close Circuit Switch"}
          </button>
        </div>

        <aside className="electric-controls-panel">
          <h2>Experiment Controls</h2>
          <p className="electric-controls-description">
            Change the values and observe what happens.
          </p>

          <div className="electric-control">
            <div className="electric-control-heading">
              <label htmlFor="voltage-control">Battery Voltage</label>
              <strong>{voltage} V</strong>
            </div>

            <input
              id="voltage-control"
              type="range"
              min="1"
              max="12"
              step="1"
              value={voltage}
              onChange={(event) => setVoltage(Number(event.target.value))}
            />

            <div className="electric-range-labels">
              <span>1 V</span>
              <span>12 V</span>
            </div>
          </div>

          <div className="electric-control">
            <div className="electric-control-heading">
              <label htmlFor="resistance-control">Resistance</label>
              <strong>{resistance} Ω</strong>
            </div>

            <input
              id="resistance-control"
              type="range"
              min="1"
              max="100"
              step="1"
              value={resistance}
              onChange={(event) => setResistance(Number(event.target.value))}
            />

            <div className="electric-range-labels">
              <span>1 Ω</span>
              <span>100 Ω</span>
            </div>
          </div>

          <div className="electric-live-readings">
            <h3>Live Measurements</h3>

            <div className="electric-reading">
              <span>Voltage</span>
              <strong>{voltage.toFixed(1)} V</strong>
            </div>

            <div className="electric-reading">
              <span>Resistance</span>
              <strong>{resistance.toFixed(1)} Ω</strong>
            </div>

            <div className="electric-reading highlight-reading">
              <span>Current</span>
              <strong>{circuit.current.toFixed(2)} A</strong>
            </div>

            <div className="electric-reading">
              <span>Power</span>
              <strong>{circuit.power.toFixed(2)} W</strong>
            </div>
          </div>

          <div className="electric-formula-card">
            <h3>Ohm's Law</h3>
            <div className="electric-formula">V = I × R</div>
            <p>
              {voltage.toFixed(1)} V = {circuit.current.toFixed(2)} A × {resistance} Ω
            </p>
          </div>
        </aside>
      </section>

      <section className="electric-observation">
        <div className="electric-observation-icon">🔬</div>
        <div>
          <h3>What is happening?</h3>
          <p>{explanation}</p>
        </div>
      </section>

      <section className="electric-learning-cards">
        <article>
          <span>🔋</span>
          <h3>Voltage (V)</h3>
          <p>
            Voltage is the electrical potential difference that pushes
            electric charges around a circuit.
          </p>
        </article>

        <article>
          <span>🔌</span>
          <h3>Current (I)</h3>
          <p>
            Current is the rate at which electric charge flows.
            It is measured in amperes (A).
          </p>
        </article>

        <article>
          <span>🧱</span>
          <h3>Resistance (R)</h3>
          <p>
            Resistance opposes current flow. It is measured in ohms (Ω).
          </p>
        </article>
      </section>
    </div>
  );
}

export default ElectricCircuitsSimulation;
