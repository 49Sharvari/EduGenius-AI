
const clamp = (value, min, max) =>
  Math.max(min, Math.min(max, value));

const CART_HALF_WIDTH = 42;
const LEFT_LIMIT = 78;
const RIGHT_LIMIT = 822;
const PIXELS_PER_MPS = 35;
const COLLISION_RESTITUTION = 0.55;
const COLLISION_DURATION = 0.12;

export function createNewtonState(law = "first", settings = {}) {
  const direction = settings.direction || "left";

  return {
    law,
    time: 0,

    x:
      law === "third" && direction === "right"
        ? 300
        : law === "third"
          ? 600
          : 300,

    velocity: 0,
    acceleration: 0,
    mass: settings.mass ?? 5,
    force: settings.force ?? 30,
    friction: settings.friction ?? 0.15,

    secondX:
      law === "third" && direction === "right"
        ? 600
        : 300,

    secondVelocity: 0,
    secondMass: settings.secondMass ?? 10,
    secondAcceleration: 0,

    direction,
    running: false,
    hasAppliedForce: false,

    netForce: 0,
    secondNetForce: 0,

    forceDuration: 1.5,
    collisionOccurred: false,
    collisionTimer: 0,
    collisionForce: 0,
    collisionImpulse: 0,
    collisionRestitution: COLLISION_RESTITUTION,
    message: "Ready to start the experiment."
  };
}

export function resetNewtonState(law, settings = {}) {
  return createNewtonState(law, settings);
}

export function syncNewtonSettings(state, settings) {
  return {
    ...state,
    mass: settings.mass,
    force: settings.force,
    friction: settings.friction,
    secondMass: settings.secondMass,
    direction: settings.direction
  };
}

export function pushNewtonCart(state) {
  const next = { ...state };

  if (next.law === "first") {
    if (next.force <= 0) return next;

    // A short impulse starts the cart moving.
    next.velocity = (next.force / next.mass) * 0.25;
    next.hasAppliedForce = true;
    next.message = "The cart has received a short push. Observe its inertia.";
  }

  if (next.law === "third") {
    // Cart A and Cart B approach each other.
    // Direction controls which way Cart A approaches.
    const approachVelocity = 4;

    if (next.direction === "right") {
      next.x = 300;
      next.secondX = 600;

      next.velocity = approachVelocity;
      next.secondVelocity = -approachVelocity;
    } else {
      next.x = 600;
      next.secondX = 300;

      next.velocity = -approachVelocity;
      next.secondVelocity = approachVelocity;
    }

    next.collisionOccurred = false;
    next.collisionTimer = 0;
    next.collisionForce = 0;
    next.collisionImpulse = 0;
    next.hasAppliedForce = true;

    next.message =
      "Both carts are approaching each other. Watch for the collision.";
  }

  return next;
}

function applyFriction(velocity, friction, dt) {
  const deceleration = Math.max(0, friction) * 9.8;

  if (deceleration === 0 || velocity === 0) return velocity;

  const reduction = deceleration * dt;

  if (Math.abs(velocity) <= reduction) return 0;

  return velocity - Math.sign(velocity) * reduction;
}

function stopAtTrackEdge(state, key, velocityKey, accelerationKey) {
  if (state[key] <= LEFT_LIMIT) {
    state[key] = LEFT_LIMIT;

    if (state[velocityKey] < 0) {
      state[velocityKey] = 0;
    }

    state[accelerationKey] = 0;
  }

  if (state[key] >= RIGHT_LIMIT) {
    state[key] = RIGHT_LIMIT;

    if (state[velocityKey] > 0) {
      state[velocityKey] = 0;
    }

    state[accelerationKey] = 0;
  }
}

function updateFirstLaw(state, step) {
  const oldVelocity = state.velocity;

  // After the initial push, no additional force is applied.
  state.velocity = applyFriction(
    state.velocity,
    state.friction,
    step
  );

  state.acceleration =
    (state.velocity - oldVelocity) / Math.max(step, 0.000001);

  state.netForce = state.mass * state.acceleration;

  state.x += state.velocity * step * PIXELS_PER_MPS;

  stopAtTrackEdge(state, "x", "velocity", "acceleration");

  if (state.velocity === 0) {
    state.acceleration = 0;
    state.netForce = 0;
  }

  state.message =
    state.friction === 0
      ? "With no friction, the cart keeps moving due to inertia."
      : state.velocity === 0
        ? "Friction has slowed the cart to a stop."
        : "The cart continues moving while friction gradually slows it.";
}

function updateSecondLaw(state, step) {
  const oldVelocity = state.velocity;
  const forceIsActive = state.time <= state.forceDuration;

  if (forceIsActive) {
    const frictionForce =
      state.velocity === 0
        ? Math.min(state.force, state.friction * state.mass * 9.8)
        : state.friction * state.mass * 9.8;

    const directionOfMotion =
      state.velocity === 0 ? 1 : Math.sign(state.velocity);

    const netForce =
      state.force - directionOfMotion * frictionForce;

    state.netForce = netForce;
    state.acceleration = netForce / state.mass;

    state.velocity += state.acceleration * step;
  } else {
    // The applied force is released after a short interval.
    // Only friction acts on the moving cart now.
    state.velocity = applyFriction(
      state.velocity,
      state.friction,
      step
    );

    state.acceleration =
      (state.velocity - oldVelocity) / Math.max(step, 0.000001);

    state.netForce = state.mass * state.acceleration;
  }

  state.x += state.velocity * step * PIXELS_PER_MPS;

  stopAtTrackEdge(state, "x", "velocity", "acceleration");

  if (state.velocity === 0 && !forceIsActive) {
    state.acceleration = 0;
    state.netForce = 0;
  }

  state.message = forceIsActive
    ? "The applied force is accelerating the cart. The force will soon be released."
    : state.velocity === 0
      ? "The force has been released and the cart has stopped."
      : "The applied force has been released. Friction is slowing the cart.";
}

function resolveCartCollision(state) {
  const massA = Math.max(state.mass, 0.1);
  const massB = Math.max(state.secondMass, 0.1);

  const velocityA = state.velocity;
  const velocityB = state.secondVelocity;

  const relativeVelocity = velocityA - velocityB;

  // Collision impulse for a one-dimensional collision.
  const impulseMagnitude =
    ((1 + COLLISION_RESTITUTION) *
      Math.abs(relativeVelocity)) /
    (1 / massA + 1 / massB);

  const directionOfA = Math.sign(velocityA) || 1;

  const impulseOnA = -directionOfA * impulseMagnitude;
  const impulseOnB = -impulseOnA;

  state.velocity = velocityA + impulseOnA / massA;
  state.secondVelocity = velocityB + impulseOnB / massB;

  state.collisionImpulse = impulseMagnitude;
  state.collisionForce =
    impulseMagnitude / COLLISION_DURATION;

  state.collisionOccurred = true;
  state.collisionTimer = 0.8;

  state.acceleration =
    impulseOnA / massA / COLLISION_DURATION;

  state.secondAcceleration =
    impulseOnB / massB / COLLISION_DURATION;

  state.netForce = impulseOnA / COLLISION_DURATION;
  state.secondNetForce = impulseOnB / COLLISION_DURATION;

  state.message =
    "Collision! Both carts exert equal and opposite contact forces on each other.";
}

function updateThirdLaw(state, step) {
  if (!state.collisionOccurred) {
    const oldDistance = Math.abs(state.secondX - state.x);

    state.x += state.velocity * step * PIXELS_PER_MPS;
    state.secondX +=
      state.secondVelocity * step * PIXELS_PER_MPS;

    const newDistance = Math.abs(state.secondX - state.x);

    // Detect when the cart edges meet.
    if (
      oldDistance > CART_HALF_WIDTH * 2 &&
      newDistance <= CART_HALF_WIDTH * 2
    ) {
      const midpoint = (state.x + state.secondX) / 2;
      const separationDirection =
        Math.sign(state.secondX - state.x) || 1;

      state.x =
        midpoint - separationDirection * CART_HALF_WIDTH;

      state.secondX =
        midpoint + separationDirection * CART_HALF_WIDTH;

      resolveCartCollision(state);
    }
  } else {
    state.collisionTimer = Math.max(
      0,
      state.collisionTimer - step
    );

    state.x += state.velocity * step * PIXELS_PER_MPS;
    state.secondX +=
      state.secondVelocity * step * PIXELS_PER_MPS;

    if (state.collisionTimer === 0) {
      state.acceleration = 0;
      state.secondAcceleration = 0;
      state.netForce = 0;
      state.secondNetForce = 0;
    }
  }

  stopAtTrackEdge(state, "x", "velocity", "acceleration");

  stopAtTrackEdge(
    state,
    "secondX",
    "secondVelocity",
    "secondAcceleration"
  );

  if (
    state.collisionOccurred &&
    state.collisionTimer === 0 &&
    state.velocity === 0 &&
    state.secondVelocity === 0
  ) {
    state.message =
      "The collision is complete. The forces were equal in magnitude and opposite in direction.";
  } else if (state.collisionOccurred) {
    state.message =
      "Collision detected! Equal and opposite forces acted on the two carts.";
  }
}

export function updateNewtonState(state, dt, settings) {
  const next = {
    ...state,
    mass: settings.mass,
    force: settings.force,
    friction: settings.friction,
    secondMass: settings.secondMass,
    direction: settings.direction
  };

  if (!next.running) return next;

  const step =
    Math.min(Math.max(dt, 0), 0.04) * settings.speed;

  next.time += step;

  if (next.law === "first") {
    updateFirstLaw(next, step);
  }

  if (next.law === "second") {
    updateSecondLaw(next, step);
  }

  if (next.law === "third") {
    updateThirdLaw(next, step);
  }

  // A cart reaching the end of the track ends the demonstration.
  if (next.law !== "third") {
    const reachedEdge =
      next.x <= LEFT_LIMIT || next.x >= RIGHT_LIMIT;

    const firstLawFinished =
      next.law === "first" &&
      next.velocity === 0;

    const secondLawFinished =
      next.law === "second" &&
      next.time > next.forceDuration &&
      next.velocity === 0;

    if (reachedEdge || firstLawFinished || secondLawFinished) {
      next.running = false;
    }
  } else {
    const bothStopped =
      next.collisionOccurred &&
      next.collisionTimer === 0 &&
      next.velocity === 0 &&
      next.secondVelocity === 0;

    const reachedEdge =
      next.x <= LEFT_LIMIT ||
      next.x >= RIGHT_LIMIT ||
      next.secondX <= LEFT_LIMIT ||
      next.secondX >= RIGHT_LIMIT;

    if (bothStopped || reachedEdge) {
      next.running = false;
    }
  }

  return next;
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function drawCart(ctx, x, y, color, label, mass) {
  ctx.save();

  ctx.shadowColor = color;
  ctx.shadowBlur = 18;

  ctx.fillStyle = color;
  drawRoundedRect(ctx, x - 42, y - 30, 84, 36, 9);

  ctx.shadowBlur = 0;

  ctx.fillStyle = "#14243b";
  drawRoundedRect(ctx, x - 31, y - 23, 62, 19, 5);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 12px Arial";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y - 9);

  for (const wheelX of [x - 26, x + 26]) {
    ctx.beginPath();
    ctx.arc(wheelX, y + 10, 9, 0, Math.PI * 2);

    ctx.fillStyle = "#07111f";
    ctx.fill();

    ctx.strokeStyle = "#91a7c5";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.fillStyle = "#c6dcf5";
  ctx.font = "11px Arial";
  ctx.fillText(`${mass} kg`, x, y + 34);

  ctx.restore();
}

function drawArrow(ctx, x1, y1, x2, y2, color, label) {
  const angle = Math.atan2(y2 - y1, x2 - x1);

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);

  ctx.lineTo(
    x2 - 11 * Math.cos(angle - 0.45),
    y2 - 11 * Math.sin(angle - 0.45)
  );

  ctx.lineTo(
    x2 - 11 * Math.cos(angle + 0.45),
    y2 - 11 * Math.sin(angle + 0.45)
  );

  ctx.closePath();
  ctx.fill();

  ctx.font = "bold 12px Arial";
  ctx.textAlign = "center";
  ctx.fillText(label, x2, y2 - 12);
}

export function drawNewtonScene(canvas, state, settings) {
  if (!canvas || !state) return;

  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;

  const background = ctx.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, "#101e37");
  background.addColorStop(1, "#081321");

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 35; i++) {
    const x = (i * 137 + 29) % width;
    const y = (i * 71 + 19) % 190;

    ctx.fillStyle = "rgba(157,190,255,0.35)";
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.fillStyle = "#263b58";
  ctx.fillRect(35, 335, width - 70, 12);

  ctx.fillStyle = "#536c89";
  ctx.fillRect(35, 335, width - 70, 3);

  for (let x = 45; x < width - 40; x += 32) {
    ctx.fillStyle = "#354d69";
    ctx.fillRect(x, 347, 3, 12);
  }

  ctx.fillStyle = "#a9bdd7";
  ctx.font = "12px Arial";
  ctx.textAlign = "left";
  ctx.fillText("EXPERIMENT TRACK", 40, 380);

  if (state.law === "first") {
    drawCart(ctx, state.x, 300, "#28d7ef", "CART", state.mass);

    if (state.hasAppliedForce && state.time < 0.5) {
      drawArrow(
        ctx,
        state.x + 45,
        280,
        state.x + 105,
        280,
        "#f7b955",
        "Applied push"
      );
    }

    if (Math.abs(state.velocity) > 0.1) {
      drawArrow(
        ctx,
        state.x,
        245,
        state.x + Math.sign(state.velocity) * 65,
        245,
        "#4de1a1",
        "Motion"
      );
    }

    ctx.fillText(
      "Apply a push and observe inertia and friction.",
      40,
      55
    );
  }

  if (state.law === "second") {
    drawCart(ctx, state.x, 300, "#8c78ff", "CART", state.mass);

    if (state.running && state.time <= state.forceDuration) {
      drawArrow(
        ctx,
        state.x + 48,
        280,
        state.x + 48 + settings.force * 1.2,
        280,
        "#f7b955",
        `Force: ${settings.force} N`
      );
    } else if (Math.abs(state.velocity) > 0.1 && settings.friction > 0) {
      drawArrow(
        ctx,
        state.x + 48,
        280,
        state.x - 12,
        280,
        "#fb7185",
        "Friction"
      );
    }

    ctx.fillText(
      state.time <= state.forceDuration
        ? "Change force and mass to explore F = ma."
        : "Force released — observe the effect of friction.",
      40,
      55
    );
  }

  if (state.law === "third") {
    drawCart(
      ctx,
      state.x,
      300,
      "#28d7ef",
      "CART A",
      state.mass
    );

    drawCart(
      ctx,
      state.secondX,
      300,
      "#b17cff",
      "CART B",
      state.secondMass
    );

    if (state.running && !state.collisionOccurred) {
      drawArrow(
        ctx,
        state.x,
        245,
        state.x + Math.sign(state.velocity) * 65,
        245,
        "#f7b955",
        "A approaches"
      );

      drawArrow(
        ctx,
        state.secondX,
        265,
        state.secondX + Math.sign(state.secondVelocity) * 65,
        265,
        "#4de1a1",
        "B approaches"
      );
    }

    if (state.collisionOccurred && state.collisionTimer > 0) {
      const forceDirectionA = -Math.sign(state.velocity || state.direction === "right" ? 1 : -1);
      const forceDirectionB = -forceDirectionA;

      drawArrow(
        ctx,
        state.x,
        245,
        state.x + forceDirectionA * 75,
        245,
        "#f7b955",
        "Force on A"
      );

      drawArrow(
        ctx,
        state.secondX,
        265,
        state.secondX + forceDirectionB * 75,
        265,
        "#4de1a1",
        "Force on B"
      );

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 15px Arial";
      ctx.textAlign = "center";
      ctx.fillText("ACTION = REACTION", width / 2, 75);
    }

    ctx.fillStyle = "#a9bdd7";
    ctx.textAlign = "left";
    ctx.font = "12px Arial";

    ctx.fillText(
      state.collisionOccurred
        ? "Collision detected — equal and opposite forces!"
        : "Both carts approach each other before collision.",
      40,
      55
    );
  }

  ctx.fillStyle = "rgba(9,19,34,0.8)";
  ctx.strokeStyle = "rgba(111,155,210,0.3)";
  ctx.lineWidth = 1;

  drawRoundedRect(ctx, 35, 405, width - 70, 45, 10);

  ctx.fillStyle = "#91a8c8";
  ctx.font = "12px Arial";
  ctx.textAlign = "left";

  ctx.fillText(`TIME: ${state.time.toFixed(1)} s`, 55, 432);

  ctx.fillText(
    state.running ? "SIMULATION RUNNING" : "SIMULATION PAUSED",
    205,
    432
  );

  ctx.fillStyle = "#39d8ee";
  ctx.fillText(
    `FRICTION: ${settings.friction.toFixed(2)}`,
    440,
    432
  );
}
