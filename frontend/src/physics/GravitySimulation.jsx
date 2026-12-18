import { useCallback, useEffect, useRef, useState } from "react";
import "./GravitySimulation.css";

const PLANETS = {
  earth: { name: "Earth", gravity: 9.81, symbol: "🌍", density: 1.225 },
  moon: { name: "Moon", gravity: 1.62, symbol: "🌕", density: 0 },
  mars: { name: "Mars", gravity: 3.71, symbol: "🔴", density: 0.020 },
  jupiter: { name: "Jupiter", gravity: 24.79, symbol: "🪐", density: 0.16 }
};

const BALLS = {
  rubber: { name: "Rubber", restitution: 0.85, color: "#60a5fa", stiffness: 18000 },
  tennis: { name: "Tennis ball", restitution: 0.72, color: "#bef264", stiffness: 12000 },
  steel: { name: "Steel", restitution: 0.60, color: "#cbd5e1", stiffness: 90000 },
  wood: { name: "Wood", restitution: 0.35, color: "#d6a56d", stiffness: 35000 },
  clay: { name: "Clay", restitution: 0.08, color: "#c084fc", stiffness: 8000 }
};

const GROUNDS = {
  concrete: { name: "Concrete", restitution: 0.90, stiffness: 180000 },
  wood: { name: "Wood", restitution: 0.72, stiffness: 65000 },
  rubber: { name: "Rubber mat", restitution: 0.45, stiffness: 25000 },
  sand: { name: "Sand", restitution: 0.12, stiffness: 10000 }
};

const initialFall = () => ({
  time: 0,
  distance: 0,
  velocity: 0,
  acceleration: 9.81,
  bounceCount: 0,
  stopped: false,
  lastImpactSpeed: 0,
  lastReboundSpeed: 0,
  effectiveRestitution: 0
});

const initialPendulum = () => ({
  theta: (35 * Math.PI) / 180,
  omega: 0,
  time: 0,
  angle: 35,
  velocity: 0,
  energy: 0
});

// Convert a restitution coefficient into a Kelvin-Voigt damping ratio.
function restitutionToDamping(e) {
  const safeE = Math.max(0.001, Math.min(e, 0.999));
  const logarithm = Math.log(safeE);

  return Math.abs(logarithm) /
    Math.sqrt(Math.PI ** 2 + logarithm ** 2);
}

// Effective restitution from a simplified spring-damper contact model.
// Contact damping is calibrated at a 1 kg reference mass.
// Changing mass changes the damping ratio and therefore the rebound.
function calculateCollision(ball, ground, mass, impactSpeed) {
  const pairRestitution = Math.min(
    0.98,
    Math.sqrt(ball.restitution * ground.restitution)
  );

  const referenceDamping = restitutionToDamping(pairRestitution);

  const stiffness = 1 /
    (1 / ball.stiffness + 1 / ground.stiffness);

  const dampingCoefficient =
    2 * referenceDamping * Math.sqrt(stiffness * 1);

  const dampingRatio =
    dampingCoefficient / (2 * Math.sqrt(stiffness * mass));

  let effectiveRestitution = 0;

  if (dampingRatio < 1) {
    effectiveRestitution = Math.exp(
      (-Math.PI * dampingRatio) /
      Math.sqrt(1 - dampingRatio ** 2)
    );
  }

  // A small impact-speed adjustment represents additional
  // deformation and energy loss at higher impact energies.
  const speedFactor = 1 / (1 + Math.max(0, impactSpeed - 5) * 0.002);

  effectiveRestitution = Math.min(
    0.98,
    Math.max(0, effectiveRestitution * speedFactor)
  );

  return {
    restitution: effectiveRestitution,
    stiffness,
    dampingRatio,
    dampingCoefficient
  };
}

function drawBackground(ctx, width, height, planetKey) {
  const palettes = {
    earth: ["#102b50", "#2879a5", "#a9d5d7", "#315d45"],
    moon: ["#070b19", "#20283a", "#545b69", "#727887"],
    mars: ["#321b25", "#9b4c3d", "#d48b65", "#a6533d"],
    jupiter: ["#30202a", "#976b51", "#d7aa7f", "#b9825d"],
    custom: ["#101b36", "#284b78", "#8cb8d5", "#315d45"]
  };

  const palette = palettes[planetKey] || palettes.custom;
  const sky = ctx.createLinearGradient(0, 0, 0, height);

  sky.addColorStop(0, palette[0]);
  sky.addColorStop(0.62, palette[1]);
  sky.addColorStop(0.84, palette[2]);
  sky.addColorStop(1, palette[3]);

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  if (planetKey === "moon") {
    for (let i = 0; i < 75; i++) {
      const x = (i * 137.5) % width;
      const y = (i * 47.7) % (height * 0.65);

      ctx.beginPath();
      ctx.arc(x, y, i % 5 === 0 ? 1.5 : 0.8, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fill();
    }
  }

  if (planetKey === "earth") {
    ctx.fillStyle = "rgba(255,255,255,0.12)";

    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(
        width * (0.12 + i * 0.2),
        75 + (i % 2) * 42,
        45,
        12,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  const floorY = height - 52;
  const ground = ctx.createLinearGradient(0, floorY, 0, height);

  ground.addColorStop(0, palette[3]);
  ground.addColorStop(1, "#17202b");

  ctx.fillStyle = ground;
  ctx.fillRect(0, floorY, width, height - floorY);

  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(0, floorY, width, 2);

  return floorY;
}

function drawBallScene(canvas, config, sim) {
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const width = Math.max(rect.width, 320);
  const height = Math.max(rect.height, 300);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const floorY = drawBackground(ctx, width, height, config.planetKey);
  const startY = 75;
  const available = Math.max(100, floorY - startY - 15);

  const progress = Math.max(
    0,
    Math.min(sim.distance / config.dropHeight, 1)
  );

  const ballX = width * 0.62;
  const radius = 17 + Math.min(config.mass * 0.25, 5);
  const ballY = startY + progress * available;

  // Measurement scale
  ctx.strokeStyle = "rgba(255,255,255,0.38)";
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.moveTo(28, startY);
  ctx.lineTo(28, floorY);
  ctx.stroke();

  ctx.font = "10px Arial";
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.textAlign = "left";

  for (let i = 0; i <= 5; i++) {
    const y = startY + (available * i) / 5;

    ctx.beginPath();
    ctx.moveTo(23, y);
    ctx.lineTo(33, y);
    ctx.stroke();

    ctx.fillText(
      `${(config.dropHeight * (1 - i / 5)).toFixed(0)} m`,
      39,
      y + 4
    );
  }

  // Ground shadow
  const heightAboveGround = Math.max(0, floorY - ballY - radius);

  ctx.save();
  ctx.globalAlpha = Math.max(0.1, 0.4 - heightAboveGround / 500);
  ctx.filter = "blur(6px)";
  ctx.fillStyle = "#050810";

  ctx.beginPath();
  ctx.ellipse(
    ballX,
    floorY - 3,
    18 + (1 - progress) * 23,
    6,
    0,
    0,
    Math.PI * 2
  );

  ctx.fill();
  ctx.restore();

  // Material appearance
  const ball = BALLS[config.ballMaterial];

  const gradient = ctx.createRadialGradient(
    ballX - radius * 0.4,
    ballY - radius * 0.45,
    2,
    ballX,
    ballY,
    radius * 1.4
  );

  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.28, ball.color);
  gradient.addColorStop(1, "#29364d");

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;

  ctx.beginPath();
  ctx.arc(ballX, ballY, radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.arc(ballX, ballY, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.font = "700 11px Arial";
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillText(`${config.dropHeight} m DROP`, 18, 25);

  ctx.textAlign = "right";
  ctx.fillText(config.planetKey.toUpperCase(), width - 18, 25);

  ctx.textAlign = "center";
  ctx.font = "11px Arial";

  ctx.fillText(
    sim.stopped
      ? "AT REST"
      : sim.bounceCount > 0
        ? `BOUNCE ${sim.bounceCount}`
        : "READY TO DROP",
    ballX,
    Math.max(43, ballY - radius - 16)
  );

  ctx.textAlign = "right";
  ctx.fillText(
    GROUNDS[config.groundMaterial].name.toUpperCase(),
    width - 15,
    floorY - 10
  );
}

function drawPendulumScene(canvas, config, sim) {
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const width = Math.max(rect.width, 320);
  const height = Math.max(rect.height, 300);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const pixelWidth = Math.round(width * dpr);
  const pixelHeight = Math.round(height * dpr);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#101c35");
  gradient.addColorStop(1, "#253b5c");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(255,255,255,0.045)";

  for (let y = 40; y < height; y += 35) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  const pivotX = width * 0.5;
  const pivotY = 75;
  const lengthPixels = Math.min(height * 0.59, width * 0.68);

  const angle = sim.theta;
  const bobX = pivotX + Math.sin(angle) * lengthPixels;
  const bobY = pivotY + Math.cos(angle) * lengthPixels;

  ctx.fillStyle = "#64748b";
  ctx.fillRect(pivotX - 95, pivotY - 12, 190, 12);

  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(pivotX - 95, pivotY - 12, 190, 3);

  ctx.setLineDash([5, 6]);
  ctx.strokeStyle = "rgba(255,255,255,0.25)";

  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(pivotX, pivotY + lengthPixels);
  ctx.stroke();

  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(pivotX, pivotY, 55, Math.PI / 2 - angle, Math.PI / 2);
  ctx.strokeStyle = "rgba(125,211,252,0.8)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(bobX, bobY);
  ctx.strokeStyle = "#dbeafe";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(pivotX, pivotY, 7, 0, Math.PI * 2);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();

  const bobGradient = ctx.createRadialGradient(
    bobX - 8,
    bobY - 9,
    2,
    bobX,
    bobY,
    27
  );

  bobGradient.addColorStop(0, "#ffffff");
  bobGradient.addColorStop(0.28, "#93c5fd");
  bobGradient.addColorStop(1, "#1d4ed8");

  ctx.save();
  ctx.shadowColor = "#60a5fa";
  ctx.shadowBlur = 18;

  ctx.beginPath();
  ctx.arc(bobX, bobY, 19, 0, Math.PI * 2);
  ctx.fillStyle = bobGradient;
  ctx.fill();
  ctx.restore();

  ctx.textAlign = "left";
  ctx.font = "700 11px Arial";
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillText("PENDULUM EXPERIMENT", 18, 25);

  ctx.textAlign = "right";
  ctx.fillStyle = "#bfdbfe";

  ctx.fillText(
    `${config.planetKey.toUpperCase()} · ${config.gravity.toFixed(2)} m/s²`,
    width - 18,
    25
  );

  ctx.textAlign = "left";
  ctx.font = "11px Arial";

  ctx.fillText(
    `Angle: ${Math.abs((angle * 180) / Math.PI).toFixed(1)}°`,
    18,
    height - 22
  );

  ctx.textAlign = "right";
  ctx.fillText(`Length: ${config.length.toFixed(2)} m`, width - 18, height - 22);
}

function GravitySimulation() {
  const [activeTab, setActiveTab] = useState("fall");

  const [planetKey, setPlanetKey] = useState("earth");
  const [gravity, setGravity] = useState(9.81);
  const [mass, setMass] = useState(1);
  const [dropHeight, setDropHeight] = useState(20);

  const [ballMaterial, setBallMaterial] = useState("rubber");
  const [groundMaterial, setGroundMaterial] = useState("concrete");
  const [airResistance, setAirResistance] = useState(false);

  const [pendulumLength, setPendulumLength] = useState(1.5);
  const [startingAngle, setStartingAngle] = useState(35);
  const [damping, setDamping] = useState(0.04);

  const [runState, setRunState] = useState("idle");
  const [fallMetrics, setFallMetrics] = useState(initialFall);
  const [pendulumMetrics, setPendulumMetrics] = useState(initialPendulum);

  const canvasRef = useRef(null);
  const simulationRef = useRef(initialFall());
  const pendulumRef = useRef(initialPendulum());
  const configRef = useRef({});

  const planet = PLANETS[planetKey] || {
    name: "Custom Gravity",
    gravity,
    density: 0,
    symbol: "🌌"
  };

  const ball = BALLS[ballMaterial];
  const ground = GROUNDS[groundMaterial];

  const collisionPreview = calculateCollision(ball, ground, mass, 10);

  configRef.current = {
    activeTab,
    planetKey,
    gravity,
    mass,
    dropHeight,
    ballMaterial,
    groundMaterial,
    airResistance,
    airDensity: planet.density,
    length: pendulumLength,
    startingAngle,
    damping
  };

  const drawCurrentScene = useCallback(() => {
    if (activeTab === "fall") {
      drawBallScene(canvasRef.current, configRef.current, simulationRef.current);
    } else {
      drawPendulumScene(canvasRef.current, configRef.current, pendulumRef.current);
    }
  }, [activeTab]);

  const resetFall = useCallback(() => {
    simulationRef.current = {
      ...initialFall(),
      acceleration: gravity
    };

    setFallMetrics({
      ...initialFall(),
      acceleration: gravity
    });

    setRunState("idle");
  }, [gravity]);

  const resetPendulum = useCallback(() => {
    const initial = initialPendulum();

    initial.theta = (startingAngle * Math.PI) / 180;
    initial.angle = startingAngle;

    pendulumRef.current = initial;
    setPendulumMetrics(initial);
    setRunState("idle");
  }, [startingAngle]);

  const resetCurrent = () => {
    if (activeTab === "fall") resetFall();
    else resetPendulum();
  };

  const startCurrent = () => {
    if (activeTab === "fall") {
      if (runState !== "paused") {
        simulationRef.current = {
          ...initialFall(),
          acceleration: gravity
        };

        setFallMetrics({
          ...initialFall(),
          acceleration: gravity
        });
      }
    } else if (runState !== "paused") {
      const initial = initialPendulum();

      initial.theta = (startingAngle * Math.PI) / 180;
      initial.angle = startingAngle;

      pendulumRef.current = initial;
      setPendulumMetrics(initial);
    }

    setRunState("running");
  };

  const switchTab = (tab) => {
    setRunState("idle");
    setActiveTab(tab);

    simulationRef.current = {
      ...initialFall(),
      acceleration: gravity
    };

    setFallMetrics({
      ...initialFall(),
      acceleration: gravity
    });

    const initial = initialPendulum();
    initial.theta = (startingAngle * Math.PI) / 180;
    initial.angle = startingAngle;

    pendulumRef.current = initial;
    setPendulumMetrics(initial);
  };

  const selectPlanet = (key) => {
    const newGravity = PLANETS[key].gravity;

    setPlanetKey(key);
    setGravity(newGravity);
    setRunState("idle");

    simulationRef.current = {
      ...initialFall(),
      acceleration: newGravity
    };

    setFallMetrics({
      ...initialFall(),
      acceleration: newGravity
    });

    const initial = initialPendulum();
    initial.theta = (startingAngle * Math.PI) / 180;
    initial.angle = startingAngle;

    pendulumRef.current = initial;
    setPendulumMetrics(initial);
  };

  const changeGravity = (value) => {
    const next = Number(value);

    setGravity(next);
    setPlanetKey("custom");
    setRunState("idle");

    simulationRef.current = {
      ...initialFall(),
      acceleration: next
    };

    setFallMetrics({
      ...initialFall(),
      acceleration: next
    });

    const initial = initialPendulum();
    initial.theta = (startingAngle * Math.PI) / 180;
    initial.angle = startingAngle;

    pendulumRef.current = initial;
    setPendulumMetrics(initial);
  };

  useEffect(() => {
    if (runState !== "running" && activeTab === "pendulum") {
      const initial = initialPendulum();

      initial.theta = (startingAngle * Math.PI) / 180;
      initial.angle = startingAngle;

      pendulumRef.current = initial;
      setPendulumMetrics(initial);
    }
  }, [startingAngle, activeTab, runState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let animationId;
    let previousTime = null;
    let lastUpdate = 0;

    const animate = (timestamp) => {
      const config = configRef.current;

      const dt = previousTime === null
        ? 0
        : Math.min((timestamp - previousTime) / 1000, 0.04);

      previousTime = timestamp;

      if (runState === "running" && dt > 0) {
        if (config.activeTab === "fall") {
          const sim = simulationRef.current;

          if (!sim.stopped) {
            const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
            const step = dt / steps;

            for (let i = 0; i < steps; i++) {
              sim.time += step;

              let acceleration = config.gravity;

              if (config.airResistance && config.airDensity > 0) {
                const dragCoefficient = 0.47;
                const radius = 0.08;
                const area = Math.PI * radius ** 2;

                const dragFactor =
                  (0.5 * config.airDensity * dragCoefficient * area) /
                  config.mass;

                acceleration =
                  config.gravity -
                  dragFactor *
                    sim.velocity *
                    Math.abs(sim.velocity);
              }

              sim.acceleration = acceleration;
              sim.velocity += acceleration * step;
              sim.distance += sim.velocity * step;

              // Collision with the ground.
              if (sim.distance >= config.dropHeight) {
                sim.distance = config.dropHeight;

                if (sim.velocity > 0) {
                  const impactSpeed = sim.velocity;

                  const ballInfo = BALLS[config.ballMaterial];
                  const groundInfo = GROUNDS[config.groundMaterial];

                  const collision = calculateCollision(
                    ballInfo,
                    groundInfo,
                    config.mass,
                    impactSpeed
                  );

                  sim.lastImpactSpeed = impactSpeed;
                  sim.effectiveRestitution = collision.restitution;

                  sim.velocity =
                    -impactSpeed * collision.restitution;

                  sim.lastReboundSpeed = Math.abs(sim.velocity);
                  sim.bounceCount += 1;
                }

                if (Math.abs(sim.velocity) < 0.35) {
                  sim.velocity = 0;
                  sim.stopped = true;
                  sim.acceleration = 0;
                  break;
                }
              }
            }
          }

          if (sim.stopped) {
            setRunState("landed");
          }

          if (timestamp - lastUpdate > 55 || sim.stopped) {
            setFallMetrics({ ...sim });
            lastUpdate = timestamp;
          }
        } else {
          const sim = pendulumRef.current;
          const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
          const step = dt / steps;

          for (let i = 0; i < steps; i++) {
            const angularAcceleration =
              -(config.gravity / config.length) * Math.sin(sim.theta) -
              config.damping * sim.omega;

            sim.omega += angularAcceleration * step;
            sim.theta += sim.omega * step;
            sim.time += step;
          }

          sim.angle = (sim.theta * 180) / Math.PI;
          sim.velocity = config.length * sim.omega;

          sim.energy =
            0.5 * config.mass * sim.velocity ** 2 +
            config.mass *
              config.gravity *
              config.length *
              (1 - Math.cos(sim.theta));

          if (timestamp - lastUpdate > 55) {
            setPendulumMetrics({ ...sim });
            lastUpdate = timestamp;
          }

          if (
            Math.abs(sim.theta) < 0.002 &&
            Math.abs(sim.omega) < 0.004
          ) {
            sim.theta = 0;
            sim.omega = 0;
            sim.angle = 0;

            setPendulumMetrics({ ...sim });
            setRunState("landed");
          }
        }
      }

      drawCurrentScene();

      const shouldContinue =
        runState === "running" &&
        (
          activeTab === "fall"
            ? !simulationRef.current.stopped
            : !(
                Math.abs(pendulumRef.current.theta) < 0.002 &&
                Math.abs(pendulumRef.current.omega) < 0.004
              )
        );

      if (shouldContinue) {
        animationId = requestAnimationFrame(animate);
      }
    };

    animate(performance.now());

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [runState, activeTab, drawCurrentScene]);

  useEffect(() => {
    drawCurrentScene();

    const handleResize = () => drawCurrentScene();

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, [
    drawCurrentScene,
    gravity,
    mass,
    dropHeight,
    ballMaterial,
    groundMaterial,
    airResistance,
    planetKey,
    pendulumLength,
    startingAngle,
    damping
  ]);

  const format = (value, digits = 2) =>
    Number.isFinite(value) ? value.toFixed(digits) : "0.00";

  const idealFallTime = Math.sqrt((2 * dropHeight) / gravity);
  const idealImpactSpeed = Math.sqrt(2 * gravity * dropHeight);
  const weight = mass * gravity;
  const idealPeriod = 2 * Math.PI * Math.sqrt(pendulumLength / gravity);

  const statusText = {
    idle: "READY",
    running: "EXPERIMENT RUNNING",
    paused: "PAUSED",
    landed: activeTab === "fall" ? "BOUNCING COMPLETE" : "OSCILLATION COMPLETE"
  }[runState];

  return (
    <div className="gravity-sim">
      <div className="gravity-sim__heading">
        <div>
          <p className="gravity-sim__eyebrow">EDUGENIUS · PHYSICS LAB</p>
          <h1>Gravity <span>Lab</span></h1>
          <p className="gravity-sim__intro">
            Explore falling objects, material elasticity and pendulum motion.
          </p>
        </div>

        <div className={`gravity-status gravity-status--${runState}`}>
          <span />
          {statusText}
        </div>
      </div>

      <div className="gravity-tabs" role="tablist" aria-label="Gravity experiments">
        <button
          role="tab"
          aria-selected={activeTab === "fall"}
          className={activeTab === "fall" ? "is-active" : ""}
          onClick={() => switchTab("fall")}
        >
          <span>🏀</span> Free Fall & Rebound
        </button>

        <button
          role="tab"
          aria-selected={activeTab === "pendulum"}
          className={activeTab === "pendulum" ? "is-active" : ""}
          onClick={() => switchTab("pendulum")}
        >
          <span>⏱️</span> Pendulum Motion
        </button>
      </div>

      {activeTab === "fall" ? (
        <>
          <div className="gravity-sim__layout">
            <section className="gravity-visual-panel">
              <div className="gravity-panel-heading">
                <div>
                  <h2>Free Fall & Rebound Experiment</h2>
                  <p>Observe impact, rebound and energy loss.</p>
                </div>
                <span className="gravity-live-tag"><i /> LIVE VIEW</span>
              </div>

              <div className="gravity-canvas-wrap">
                <canvas ref={canvasRef} className="gravity-canvas" />
              </div>

              <div className="gravity-playback">
                <div className="gravity-playback__time">
                  <span>ELAPSED TIME</span>
                  <strong>{format(fallMetrics.time)} s</strong>
                </div>

                <div className="gravity-playback__buttons">
                  {runState === "running" ? (
                    <button
                      className="gravity-button gravity-button--secondary"
                      onClick={() => setRunState("paused")}
                    >
                      Ⅱ Pause
                    </button>
                  ) : (
                    <button
                      className="gravity-button gravity-button--primary"
                      onClick={startCurrent}
                    >
                      ▶ {runState === "paused"
                        ? "Resume"
                        : runState === "landed"
                          ? "Run Again"
                          : "Drop Ball"}
                    </button>
                  )}

                  <button
                    className="gravity-button gravity-button--reset"
                    onClick={resetCurrent}
                  >
                    ↻ Reset
                  </button>
                </div>
              </div>
            </section>

            <aside className="gravity-controls-panel">
              <div className="gravity-controls-heading">
                <div>
                  <h2>Experiment Controls</h2>
                  <p>Change the collision conditions.</p>
                </div>
                <span>⚙</span>
              </div>

              <div className="gravity-control-group">
                <label className="gravity-control-label">Choose a planet</label>

                <div className="gravity-planet-grid">
                  {Object.entries(PLANETS).map(([key, item]) => (
                    <button
                      key={key}
                      className={`gravity-planet-button ${planetKey === key ? "is-selected" : ""}`}
                      onClick={() => selectPlanet(key)}
                      disabled={runState === "running"}
                    >
                      <span>{item.symbol}</span>
                      <strong>{item.name}</strong>
                      <small>{item.gravity} m/s²</small>
                    </button>
                  ))}
                </div>
              </div>

              <div className="gravity-control-group">
                <div className="gravity-range-heading">
                  <label htmlFor="gravity-value">Gravitational acceleration</label>
                  <strong>{format(gravity)} m/s²</strong>
                </div>

                <input
                  id="gravity-value"
                  type="range"
                  min="0.5"
                  max="30"
                  step="0.01"
                  value={gravity}
                  disabled={runState === "running"}
                  onChange={(event) => changeGravity(event.target.value)}
                />
              </div>

              <div className="gravity-control-group">
                <div className="gravity-range-heading">
                  <label htmlFor="gravity-mass">Object mass</label>
                  <strong>{format(mass, 1)} kg</strong>
                </div>

                <input
                  id="gravity-mass"
                  type="range"
                  min="0.1"
                  max="20"
                  step="0.1"
                  value={mass}
                  disabled={runState === "running"}
                  onChange={(event) => setMass(Number(event.target.value))}
                />

                <div className="gravity-range-limits">
                  <span>0.1 kg</span><span>20 kg</span>
                </div>
              </div>

              <div className="gravity-control-group">
                <div className="gravity-range-heading">
                  <label htmlFor="gravity-height">Drop height</label>
                  <strong>{dropHeight} m</strong>
                </div>

                <input
                  id="gravity-height"
                  type="range"
                  min="2"
                  max="100"
                  step="1"
                  value={dropHeight}
                  disabled={runState === "running"}
                  onChange={(event) => setDropHeight(Number(event.target.value))}
                />
              </div>

              <div className="gravity-control-group">
                <label className="gravity-control-label">Ball material</label>

                <div className="gravity-material-list">
                  {Object.entries(BALLS).map(([key, item]) => (
                    <button
                      key={key}
                      className={`gravity-material-button ${ballMaterial === key ? "is-selected" : ""}`}
                      onClick={() => setBallMaterial(key)}
                      disabled={runState === "running"}
                    >
                      <span
                        className="gravity-material-dot"
                        style={{ background: item.color }}
                      />
                      <span><strong>{item.name}</strong></span>
                      <b>{item.restitution.toFixed(2)}</b>
                    </button>
                  ))}
                </div>
              </div>

              <div className="gravity-control-group">
                <label className="gravity-control-label">Ground material</label>

                <div className="gravity-material-list">
                  {Object.entries(GROUNDS).map(([key, item]) => (
                    <button
                      key={key}
                      className={`gravity-material-button ${groundMaterial === key ? "is-selected" : ""}`}
                      onClick={() => setGroundMaterial(key)}
                      disabled={runState === "running"}
                    >
                      <span
                        className="gravity-material-dot"
                        style={{ background: "#94a3b8" }}
                      />
                      <span><strong>{item.name}</strong></span>
                      <b>{item.restitution.toFixed(2)}</b>
                    </button>
                  ))}
                </div>
              </div>

              <div className="gravity-air-toggle">
                <div>
                  <strong>Air resistance</strong>
                  <p>Include simplified atmospheric drag.</p>
                </div>

                <label className="gravity-switch">
                  <input
                    type="checkbox"
                    checked={airResistance}
                    disabled={runState === "running"}
                    onChange={(event) => setAirResistance(event.target.checked)}
                  />
                  <span />
                </label>
              </div>

              <p className="gravity-control-note">
                Collision response depends on ball mass, ball stiffness,
                ground stiffness and material damping.
              </p>
            </aside>
          </div>

          <section className="gravity-metrics">
            <article className="gravity-metric">
              <span>GRAVITY</span>
              <strong>{format(gravity)} <small>m/s²</small></strong>
              <p>{planet.name}</p>
            </article>

            <article className="gravity-metric">
              <span>OBJECT WEIGHT</span>
              <strong>{format(weight)} <small>N</small></strong>
              <p>Mass × gravity</p>
            </article>

            <article className="gravity-metric">
              <span>VELOCITY</span>
              <strong>{format(fallMetrics.velocity)} <small>m/s</small></strong>
              <p>Downward is positive</p>
            </article>

            <article className="gravity-metric">
              <span>BOUNCE COUNT</span>
              <strong>{fallMetrics.bounceCount}</strong>
              <p>{ball.name} ball</p>
            </article>
          </section>

          <section className="gravity-analysis">
            <div className="gravity-analysis__heading">
              <div>
                <p className="gravity-sim__eyebrow">COLLISION ANALYSIS</p>
                <h2>Live Physics Readings</h2>
              </div>
              <span>Calculated from your selected materials</span>
            </div>

            <div className="gravity-reading-grid">
              <article>
                <span>IDEAL FALL TIME</span>
                <strong>{format(idealFallTime)} s</strong>
                <p>First fall without air resistance.</p>
              </article>

              <article>
                <span>IDEAL IMPACT SPEED</span>
                <strong>{format(idealImpactSpeed)} m/s</strong>
                <p>Expected speed before the first impact.</p>
              </article>

              <article>
                <span>EFFECTIVE RESTITUTION</span>
                <strong>{format(collisionPreview.restitution, 3)}</strong>
                <p>Estimated coefficient for the selected mass and materials.</p>
              </article>

              <article>
                <span>LAST IMPACT SPEED</span>
                <strong>{format(fallMetrics.lastImpactSpeed)} m/s</strong>
                <p>Measured speed immediately before collision.</p>
              </article>

              <article>
                <span>LAST REBOUND SPEED</span>
                <strong>{format(fallMetrics.lastReboundSpeed)} m/s</strong>
                <p>Speed immediately after collision.</p>
              </article>

              <article>
                <span>OBJECT WEIGHT</span>
                <strong>{format(weight)} N</strong>
                <p>Gravitational force acting on the ball.</p>
              </article>
            </div>
          </section>

          <section className="gravity-learning">
            <div className="gravity-learning__icon">🧠</div>

            <div>
              <h3>Why does mass affect the collision?</h3>

              <p>
                This experiment uses a simplified Kelvin-Voigt contact model.
                Ball and ground stiffness determine how much they deform,
                while contact damping represents energy lost during impact.
                For this model, changing mass changes the damping ratio and
                therefore the effective coefficient of restitution. Real
                material behaviour can be more complicated.
              </p>

              <div className="gravity-formula">
                <span>Weight</span><strong>W = mg</strong>
                <span>Rebound speed</span><strong>vᵣ = e × vᵢ</strong>
                <span>Collision stiffness</span><strong>1/k = 1/k₁ + 1/k₂</strong>
              </div>
            </div>
          </section>
        </>
      ) : (
        <>
          <div className="gravity-sim__layout">
            <section className="gravity-visual-panel">
              <div className="gravity-panel-heading">
                <div>
                  <h2>Pendulum Experiment</h2>
                  <p>Observe how the pendulum swings under gravity.</p>
                </div>
                <span className="gravity-live-tag"><i /> LIVE VIEW</span>
              </div>

              <div className="gravity-canvas-wrap">
                <canvas ref={canvasRef} className="gravity-canvas" />
              </div>

              <div className="gravity-playback">
                <div className="gravity-playback__time">
                  <span>ELAPSED TIME</span>
                  <strong>{format(pendulumMetrics.time)} s</strong>
                </div>

                <div className="gravity-playback__buttons">
                  {runState === "running" ? (
                    <button
                      className="gravity-button gravity-button--secondary"
                      onClick={() => setRunState("paused")}
                    >
                      Ⅱ Pause
                    </button>
                  ) : (
                    <button
                      className="gravity-button gravity-button--primary"
                      onClick={startCurrent}
                    >
                      ▶ {runState === "paused"
                        ? "Resume"
                        : runState === "landed"
                          ? "Run Again"
                          : "Release Pendulum"}
                    </button>
                  )}

                  <button
                    className="gravity-button gravity-button--reset"
                    onClick={resetCurrent}
                  >
                    ↻ Reset
                  </button>
                </div>
              </div>
            </section>

            <aside className="gravity-controls-panel">
              <div className="gravity-controls-heading">
                <div>
                  <h2>Pendulum Controls</h2>
                  <p>Adjust the swing conditions.</p>
                </div>
                <span>⚙</span>
              </div>

              <div className="gravity-control-group">
                <label className="gravity-control-label">Choose a planet</label>

                <div className="gravity-planet-grid">
                  {Object.entries(PLANETS).map(([key, item]) => (
                    <button
                      key={key}
                      className={`gravity-planet-button ${planetKey === key ? "is-selected" : ""}`}
                      onClick={() => selectPlanet(key)}
                      disabled={runState === "running"}
                    >
                      <span>{item.symbol}</span>
                      <strong>{item.name}</strong>
                      <small>{item.gravity} m/s²</small>
                    </button>
                  ))}
                </div>
              </div>

              <div className="gravity-control-group">
                <div className="gravity-range-heading">
                  <label htmlFor="pendulum-gravity">Gravitational acceleration</label>
                  <strong>{format(gravity)} m/s²</strong>
                </div>

                <input
                  id="pendulum-gravity"
                  type="range"
                  min="0.5"
                  max="30"
                  step="0.01"
                  value={gravity}
                  disabled={runState === "running"}
                  onChange={(event) => changeGravity(event.target.value)}
                />
              </div>

              <div className="gravity-control-group">
                <div className="gravity-range-heading">
                  <label htmlFor="pendulum-length">String length</label>
                  <strong>{format(pendulumLength)} m</strong>
                </div>

                <input
                  id="pendulum-length"
                  type="range"
                  min="0.3"
                  max="3"
                  step="0.05"
                  value={pendulumLength}
                  disabled={runState === "running"}
                  onChange={(event) => setPendulumLength(Number(event.target.value))}
                />
              </div>

              <div className="gravity-control-group">
                <div className="gravity-range-heading">
                  <label htmlFor="pendulum-angle">Starting angle</label>
                  <strong>{startingAngle}°</strong>
                </div>

                <input
                  id="pendulum-angle"
                  type="range"
                  min="5"
                  max="70"
                  step="1"
                  value={startingAngle}
                  disabled={runState === "running"}
                  onChange={(event) => setStartingAngle(Number(event.target.value))}
                />
              </div>

              <div className="gravity-control-group">
                <div className="gravity-range-heading">
                  <label htmlFor="pendulum-damping">Damping</label>
                  <strong>{format(damping, 2)}</strong>
                </div>

                <input
                  id="pendulum-damping"
                  type="range"
                  min="0"
                  max="0.5"
                  step="0.01"
                  value={damping}
                  disabled={runState === "running"}
                  onChange={(event) => setDamping(Number(event.target.value))}
                />
              </div>

              <p className="gravity-control-note">
                Higher damping makes the pendulum settle sooner.
              </p>
            </aside>
          </div>

          <section className="gravity-metrics">
            <article className="gravity-metric">
              <span>GRAVITY</span>
              <strong>{format(gravity)} <small>m/s²</small></strong>
              <p>{planet.name}</p>
            </article>

            <article className="gravity-metric">
              <span>STRING LENGTH</span>
              <strong>{format(pendulumLength)} <small>m</small></strong>
              <p>Pivot to bob centre</p>
            </article>

            <article className="gravity-metric">
              <span>CURRENT ANGLE</span>
              <strong>{format(pendulumMetrics.angle)}°</strong>
              <p>From vertical</p>
            </article>

            <article className="gravity-metric">
              <span>PERIOD</span>
              <strong>{format(idealPeriod)} <small>s</small></strong>
              <p>Small-angle theoretical period</p>
            </article>
          </section>

          <section className="gravity-analysis">
            <div className="gravity-analysis__heading">
              <div>
                <p className="gravity-sim__eyebrow">EXPERIMENT ANALYSIS</p>
                <h2>Pendulum Readings</h2>
              </div>
              <span>Simple pendulum model</span>
            </div>

            <div className="gravity-reading-grid">
              <article>
                <span>THEORETICAL PERIOD</span>
                <strong>{format(idealPeriod)} s</strong>
                <p>Small-angle theoretical period.</p>
              </article>

              <article>
                <span>ANGULAR VELOCITY</span>
                <strong>{format(pendulumMetrics.velocity / pendulumLength)} rad/s</strong>
                <p>Current angular speed.</p>
              </article>

              <article>
                <span>BOB SPEED</span>
                <strong>{format(Math.abs(pendulumMetrics.velocity))} m/s</strong>
                <p>Linear speed along its arc.</p>
              </article>

              <article>
                <span>MECHANICAL ENERGY</span>
                <strong>{format(pendulumMetrics.energy)} J</strong>
                <p>Kinetic plus potential energy.</p>
              </article>
            </div>
          </section>

          <section className="gravity-learning">
            <div className="gravity-learning__icon">🧠</div>

            <div>
              <h3>How does a pendulum work?</h3>

              <p>
                Gravity pulls the bob toward its lowest position. This creates
                a restoring torque that makes the pendulum swing back and
                forth. A longer string increases the period, while stronger
                gravity decreases it. Damping gradually removes mechanical
                energy.
              </p>

              <div className="gravity-formula">
                <span>Period</span><strong>T = 2π√(L/g)</strong>
                <span>Angular acceleration</span><strong>α = −(g/L) sin θ</strong>
              </div>
            </div>
          </section>
        </>
      )}

      <p className="gravity-footnote">
        Educational approximation: the collision model uses linear
        spring-damper contact and simplified air resistance. Real collisions
        also depend on shape, temperature, deformation and surface conditions.
        Jupiter uses a cloud-top reference level.
      </p>
    </div>
  );
}

export default GravitySimulation;