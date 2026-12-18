import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Phaser from "phaser";
import "./MathChallenge.css";

const SAVE_KEY = "edugenius_lost_kingdom_ch1_v1";
const WORLD_WIDTH = 960;
const WORLD_HEIGHT = 540;

const DEFAULT_PROGRESS = {
  heroName: "Ari",
  room: "dungeon",
  convergenceSolved: false,
  archiveSolved: false,
  bossCleared: false,
  ending: "",
  trust: 0,
  xp: 0,
  coins: 0,
};

function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    return saved ? { ...DEFAULT_PROGRESS, ...saved } : DEFAULT_PROGRESS;
  } catch {
    return DEFAULT_PROGRESS;
  }
}

class KingdomScene extends Phaser.Scene {
  constructor() {
    super("KingdomScene");
    this.roomId = "dungeon";
    this.worldLayer = null;
    this.player = null;
    this.points = [];
    this.blockers = [];
    this.nearestId = null;
    this.virtual = { up: false, down: false, left: false, right: false };
    this.controlsLocked = true;
    this.sceneReady = false;
  }

  create() {
    this.cameras.main.setBackgroundColor("#0b1020");
    // Do not capture WASD: the React answer/name fields must still accept text input.
    this.keys = this.input.keyboard.addKeys("W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE", false);
    this.input.keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
    ]);
    this.player = this.createPlayer(150, 390);
    this.sceneReady = true;
    this.setRoom(this.roomId || "dungeon");
    this.game.events.emit("lost-kingdom:ready");
  }

  createPlayer(x, y) {
    const player = this.add.container(x, y);
    player.setDepth(20);

    // A small, readable adventurer silhouette with a little colour and detail.
    const shadow = this.add.ellipse(0, 14, 31, 10, 0x090d18, 0.42);
    const cape = this.add.rectangle(0, 4, 24, 27, 0x78649a).setStrokeStyle(2, 0x493d62);
    const capeFold = this.add.triangle(-7, 16, 0, 0, 12, 0, 4, 10, 0x5b4c7a);
    const boots = this.add.rectangle(0, 12, 16, 7, 0x473c45).setStrokeStyle(1, 0x2b2632);
    const tunic = this.add.rectangle(0, 1, 18, 21, 0x6c9b9a).setStrokeStyle(2, 0x3d666b);
    const belt = this.add.rectangle(0, 7, 19, 4, 0xc69a66);
    const buckle = this.add.rectangle(0, 7, 4, 4, 0xf2d49a);
    const head = this.add.circle(0, -15, 9, 0xe9c6a8).setStrokeStyle(2, 0x9c7667);
    const hair = this.add.rectangle(-1, -22, 16, 7, 0x3a3545).setStrokeStyle(1, 0x242331);
    const fringe = this.add.triangle(-5, -17, 0, 0, 8, 0, 4, 7, 0x3a3545);
    const scarf = this.add.rectangle(1, -5, 19, 4, 0xd9a875);
    const charm = this.add.circle(8, 0, 3, 0xa9e2d6).setStrokeStyle(1, 0xe0fff4);
    player.add([shadow, cape, capeFold, boots, tunic, belt, buckle, head, hair, fringe, scarf, charm]);
    player.setData("facing", 1);
    return player;
  }

  addWorld(object) {
    this.worldLayer.add(object);
    return object;
  }

  setRoom(roomId) {
    this.roomId = roomId;
    if (!this.sceneReady) return;
    this.nearestId = null;
    this.points = [];
    this.blockers = [];
    if (this.worldLayer) this.worldLayer.destroy(true);
    this.worldLayer = this.add.container(0, 0);
    this.drawFloor(roomId);

    if (roomId === "dungeon") {
      this.player.setPosition(145, 390);
      this.drawPillars([[95, 145], [95, 405], [490, 115], [490, 420], [840, 145]], 0x282845);
      this.addTorch(72, 88); this.addTorch(888, 88); this.addTorch(72, 452); this.addTorch(888, 452);
      this.addChest(360, 410);
      this.addNPC(205, 218, "ELARA", 0xb57bf2, 0x352143);
      this.addPoint("elara", 205, 218, "Talk to Elara", "✦", 0xc69bff);
      this.addMachine(710, 240);
      this.addPoint("convergence", 710, 240, "Inspect the Convergence Lock", "⌘", 0x65d9d0);
      this.addDoor(868, 430, 0x8f6bca, "ARCHIVE");
      this.addPoint("archiveDoor", 868, 430, "Enter the Archive", "⇧", 0xe6bd74);
      this.addWorld(this.add.text(430, 62, "THE FORGOTTEN DUNGEON", { fontFamily: "monospace", fontSize: "15px", color: "#bda9ed", letterSpacing: 3 }).setOrigin(0.5));
    } else if (roomId === "archive") {
      this.player.setPosition(145, 390);
      this.drawPillars([[100, 130], [100, 420], [340, 105], [340, 435], [650, 105], [650, 435], [860, 130]], 0x253b4a);
      this.addBookshelf(475, 112); this.addBookshelf(475, 432); this.addChest(130, 275);
      this.addTorch(72, 88); this.addTorch(888, 88);
      this.addNPC(205, 218, "CAEL", 0xe0a365, 0x503124);
      this.addPoint("cael", 205, 218, "Speak with Cael", "!", 0xffc27d);
      this.addMachine(710, 240, true);
      this.addPoint("archivePanel", 710, 240, "Study the Archive Cipher", "▦", 0x71d7ee);
      this.addDoor(868, 430, 0x4a91a4, "WARDEN");
      this.addPoint("bossGate", 868, 430, "Approach the Warden's Gate", "◇", 0xe6bd74);
      this.addWorld(this.add.text(480, 62, "THE ARCHIVE OF UNMADE THINGS", { fontFamily: "monospace", fontSize: "14px", color: "#8cd5e8", letterSpacing: 2 }).setOrigin(0.5));
    } else {
      this.player.setPosition(145, 390);
      const arena = this.add.circle(650, 270, 165, 0x2a163d, 0.28).setStrokeStyle(4, 0x8d65b5, 0.45);
      this.addWorld(arena);
      const inner = this.add.circle(650, 270, 112, 0x15182d, 0.6).setStrokeStyle(2, 0x66d6d0, 0.4);
      this.addWorld(inner);
      this.drawPillars([[100, 120], [100, 435], [860, 120], [860, 435]], 0x342342);
      this.addTorch(145, 92); this.addTorch(815, 92);
      this.addMachine(480, 270, true);
      this.addNPC(720, 265, "THE WARDEN", 0x9c83ce, 0x201c39, true);
      this.addPoint("warden", 720, 265, "Face the Warden", "✧", 0xe2c1ff);
      this.addWorld(this.add.text(480, 62, "THE CHAMBER OF LAST LIGHT", { fontFamily: "monospace", fontSize: "14px", color: "#d2b0ff", letterSpacing: 2 }).setOrigin(0.5));
    }

    this.addExitGlow(roomId);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  drawFloor(roomId) {
    const palettes = {
      dungeon: { floor: 0x1d2531, tileA: 0x222c39, tileB: 0x202a36, line: 0x394858, accent: 0x9b88bd, glow: 0x8676a8 },
      archive: { floor: 0x1a2a30, tileA: 0x20343a, tileB: 0x1d3037, line: 0x39545a, accent: 0x89c7c1, glow: 0x68aaa7 },
      boss: { floor: 0x252431, tileA: 0x302b3b, tileB: 0x292637, line: 0x51465e, accent: 0xb39ad0, glow: 0x9277b1 },
    }[roomId];
    const g = this.add.graphics();
    g.fillStyle(palettes.floor, 1).fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Quiet stone pattern: low contrast so the characters and markers stay clear.
    for (let y = 22; y < WORLD_HEIGHT - 22; y += 48) {
      for (let x = 22; x < WORLD_WIDTH - 22; x += 48) {
        const alternate = ((x / 48 + y / 48) % 2) === 0;
        g.fillStyle(alternate ? palettes.tileA : palettes.tileB, 0.92).fillRoundedRect(x, y, 44, 44, 5);
        g.lineStyle(1, palettes.line, 0.24).strokeRoundedRect(x, y, 44, 44, 5);
        g.fillStyle(palettes.line, 0.12).fillCircle(x + 5, y + 5, 1.3);
      }
    }

    // A faint central seal makes each room feel intentional without cluttering it.
    g.fillStyle(palettes.glow, 0.055).fillCircle(480, 270, 132);
    g.lineStyle(2, palettes.accent, 0.13).strokeCircle(480, 270, 112);
    g.lineStyle(1, palettes.accent, 0.10).strokeCircle(480, 270, 92);
    g.lineStyle(7, palettes.accent, 0.28).strokeRoundedRect(18, 18, WORLD_WIDTH - 36, WORLD_HEIGHT - 36, 18);
    g.lineStyle(1, palettes.line, 0.75).strokeRoundedRect(28, 28, WORLD_WIDTH - 56, WORLD_HEIGHT - 56, 14);
    this.addWorld(g);

    for (let i = 0; i < 18; i += 1) {
      const x = 58 + ((i * 137) % 840);
      const y = 72 + ((i * 83) % 390);
      const size = i % 4 === 0 ? 2.5 : 1.4;
      const spark = this.add.circle(x, y, size, palettes.accent, i % 4 === 0 ? 0.42 : 0.25);
      this.addWorld(spark);
      if (i % 6 === 0) {
        this.tweens.add({ targets: spark, alpha: 0.08, duration: 1500 + i * 55, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      }
    }
  }

  drawPillars(positions, color) {
    positions.forEach(([x, y]) => {
      const pillar = this.add.rectangle(x, y, 46, 58, color, 1).setStrokeStyle(3, 0x64577e, 0.8);
      const cap = this.add.rectangle(x, y - 23, 56, 9, 0x83739d, 0.85);
      const foot = this.add.rectangle(x, y + 25, 56, 9, 0x504566, 0.9);
      this.addWorld(pillar); this.addWorld(cap); this.addWorld(foot);
      this.blockers.push({ x: x - 28, y: y - 31, width: 56, height: 62 });
    });
  }

  addNPC(x, y, name, robeColor, trimColor, large = false) {
    const scale = large ? 1.65 : 1;
    const npc = this.add.container(x, y).setDepth(12);
    const shadow = this.add.ellipse(0, 17 * scale, 43 * scale, 13 * scale, 0x090d18, 0.38);
    const robe = this.add.triangle(0, 3 * scale, -18 * scale, -12 * scale, 18 * scale, -12 * scale, 22 * scale, 28 * scale, robeColor).setStrokeStyle(2, trimColor);
    const robePanel = this.add.triangle(0, 6 * scale, -6 * scale, -8 * scale, 6 * scale, -8 * scale, 0, 26 * scale, trimColor, 0.75);
    const leftSleeve = this.add.ellipse(-17 * scale, -1 * scale, 10 * scale, 18 * scale, robeColor).setStrokeStyle(2, trimColor);
    const rightSleeve = this.add.ellipse(17 * scale, -1 * scale, 10 * scale, 18 * scale, robeColor).setStrokeStyle(2, trimColor);
    const face = this.add.circle(0, -23 * scale, 12 * scale, 0xe5c3a7).setStrokeStyle(2, trimColor);
    const hair = this.add.arc(0, -27 * scale, 13 * scale, 190, 350, false, 0x393344, 1).setStrokeStyle(5, trimColor);
    const belt = this.add.rectangle(0, 2 * scale, 29 * scale, 4 * scale, 0xd4b780);
    const charm = this.add.circle(0, 8 * scale, 3 * scale, 0xa8d7c7).setStrokeStyle(1, 0xe5fff3);
    const eyes = this.add.graphics();
    eyes.fillStyle(0x342c32, 1);
    eyes.fillCircle(-4 * scale, -23 * scale, 1.5 * scale);
    eyes.fillCircle(4 * scale, -23 * scale, 1.5 * scale);
    const hairDetail = name === "ELARA"
      ? this.add.rectangle(10 * scale, -26 * scale, 6 * scale, 18 * scale, 0x8062a0).setAngle(-24)
      : name === "CAEL"
        ? this.add.triangle(-2 * scale, -34 * scale, 0, 0, 12 * scale, 0, 4 * scale, 12 * scale, 0x493a32)
        : this.add.rectangle(0, -38 * scale, 22 * scale, 8 * scale, 0x4c4568).setStrokeStyle(2, 0xb7a1dd);
    const collar = this.add.triangle(0, -8 * scale, -9 * scale, 0, 9 * scale, 0, 0, 12 * scale, 0xe0c58f);
    npc.add([shadow, robe, robePanel, leftSleeve, rightSleeve, face, hair, hairDetail, eyes, collar, belt, charm]);
    this.addWorld(npc);
    const label = this.add.text(x, y + 40 * scale, name, {
      fontFamily: "monospace", fontSize: large ? "11px" : "10px", color: "#f1eadf",
      backgroundColor: "#172129dd", padding: { x: 8, y: 4 },
    }).setOrigin(0.5);
    this.addWorld(label);
  }

  addPoint(id, x, y, title, glyph, color) {
    const ring = this.add.circle(x, y, 26, color, 0.08).setStrokeStyle(2, color, 0.65);
    const orb = this.add.circle(x, y, 12, color, 0.92).setStrokeStyle(2, 0xf4efe7, 0.8);
    const icon = this.add.text(x, y, glyph, { fontFamily: "Georgia, serif", fontSize: "15px", color: "#23313a", fontStyle: "bold" }).setOrigin(0.5);
    const label = this.add.text(x, y + 38, title.toUpperCase(), {
      fontFamily: "monospace", fontSize: "8px", color: "#e5e0d5", backgroundColor: "#172129dd",
      padding: { x: 7, y: 4 }, align: "center",
    }).setOrigin(0.5);
    this.tweens.add({ targets: ring, scale: 1.18, alpha: 0.35, duration: 1250, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.addWorld(ring); this.addWorld(orb); this.addWorld(icon); this.addWorld(label);
    this.points.push({ id, x, y, title });
  }

  addDoor(x, y, color, label) {
    const door = this.add.rectangle(x, y, 58, 78, 0x151526).setStrokeStyle(4, color, 1);
    const inner = this.add.rectangle(x, y, 42, 62, color, 0.16).setStrokeStyle(2, color, 0.8);
    const glyph = this.add.text(x, y - 4, "◇", { fontSize: "29px", color: "#f0d9ff" }).setOrigin(0.5);
    const text = this.add.text(x, y + 51, label, { fontFamily: "monospace", fontSize: "9px", color: "#e3d3ff" }).setOrigin(0.5);
    this.addWorld(door); this.addWorld(inner); this.addWorld(glyph); this.addWorld(text);
  }

  addTorch(x, y) {
    const holder = this.add.container(x, y);
    holder.add([
      this.add.rectangle(0, 12, 9, 28, 0x72543d).setStrokeStyle(2, 0x382b27),
      this.add.rectangle(0, -5, 5, 10, 0xe4a96c),
      this.add.triangle(0, -15, -6, 0, 6, 0, 0, -17, 0xffd58a),
      this.add.circle(0, -13, 15, 0xf2b96d, 0.10),
    ]);
    this.addWorld(holder);
    this.tweens.add({ targets: holder.list[3], alpha: 0.04, scale: 1.35, duration: 700, yoyo: true, repeat: -1 });
  }

  addChest(x, y) {
    const chest = this.add.container(x, y);
    chest.add([
      this.add.ellipse(0, 23, 78, 15, 0x080d13, 0.35),
      this.add.rectangle(0, 5, 58, 34, 0x795238).setStrokeStyle(3, 0x3e2c2a),
      this.add.rectangle(0, -9, 60, 15, 0xa8754c).setStrokeStyle(3, 0x4c342b),
      this.add.rectangle(0, 4, 8, 24, 0xd8b56f).setStrokeStyle(1, 0x75552f),
      this.add.circle(0, 3, 4, 0xf4d58e),
    ]);
    this.addWorld(chest);
  }

  addBookshelf(x, y) {
    const shelf = this.add.container(x, y);
    shelf.add(this.add.rectangle(0, 0, 118, 62, 0x493b35).setStrokeStyle(3, 0x241f25));
    for (let row = 0; row < 2; row += 1) {
      for (let i = 0; i < 8; i += 1) {
        const colors = [0x8d5d63, 0x6e8790, 0xb18a59, 0x667c68, 0x77678e];
        shelf.add(this.add.rectangle(-49 + i * 14, -18 + row * 27, 10, 22, colors[(i + row * 2) % colors.length]).setStrokeStyle(1, 0x302a30));
      }
    }
    shelf.add(this.add.rectangle(0, 0, 118, 5, 0x9a7754));
    this.addWorld(shelf);
  }

  addMachine(x, y, archive = false) {
    const color = archive ? 0x79c9d0 : 0x78d9c8;
    const machine = this.add.container(x, y);
    machine.add([
      this.add.ellipse(0, 35, 110, 20, 0x080d13, 0.35),
      this.add.rectangle(0, 8, 92, 52, 0x34444a).setStrokeStyle(4, 0x8a9a91),
      this.add.rectangle(0, -2, 70, 36, 0x182a32).setStrokeStyle(3, color),
      this.add.circle(0, -2, 17, color, 0.18).setStrokeStyle(3, color),
      this.add.circle(0, -2, 7, 0xd7fff0).setStrokeStyle(2, color),
      this.add.rectangle(-31, 8, 5, 22, 0xd4b36e),
      this.add.rectangle(31, 8, 5, 22, 0xd4b36e),
    ]);
    this.addWorld(machine);
    this.tweens.add({ targets: machine.list[4], alpha: 0.45, scale: 1.28, duration: 1100, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  addExitGlow(roomId) {
    const accent = roomId === "archive" ? 0x69d7dc : 0xb18cff;
    const g = this.add.graphics();
    g.lineStyle(2, accent, 0.22);
    for (let i = 0; i < 3; i += 1) g.strokeRoundedRect(40 + i * 6, 40 + i * 6, 880 - i * 12, 460 - i * 12, 18);
    this.addWorld(g);
  }

  setControlsLocked(locked) { this.controlsLocked = locked; }
  setVirtualDirection(direction, pressed) { this.virtual[direction] = pressed; }

  update(_time, delta) {
    if (!this.player || !this.keys) return;
    const focusedElement = typeof document !== "undefined" ? document.activeElement : null;
    const editingText = focusedElement?.matches?.("input, textarea, select, [contenteditable='true']");
    if (editingText) return;
    if (this.controlsLocked) {
      this.virtual = { up: false, down: false, left: false, right: false };
      return;
    }

    const left = this.keys.A.isDown || this.keys.LEFT.isDown || this.virtual.left;
    const right = this.keys.D.isDown || this.keys.RIGHT.isDown || this.virtual.right;
    const up = this.keys.W.isDown || this.keys.UP.isDown || this.virtual.up;
    const down = this.keys.S.isDown || this.keys.DOWN.isDown || this.virtual.down;

    let vx = Number(right) - Number(left);
    let vy = Number(down) - Number(up);
    if (vx !== 0 && vy !== 0) {
      vx *= Math.SQRT1_2;
      vy *= Math.SQRT1_2;
    }

    // Speed is pixels per second (not pixels per frame). Capping frame time
    // prevents a big jump after a tab switch or a momentary browser stall.
    const deltaSeconds = Math.min(Math.max(delta || 0, 0), 33) / 1000;
    const distance = 138 * deltaSeconds;
    const nextX = Phaser.Math.Clamp(this.player.x + vx * distance, 52, WORLD_WIDTH - 52);
    const nextY = Phaser.Math.Clamp(this.player.y + vy * distance, 65, WORLD_HEIGHT - 55);

    if (!this.isBlocked(nextX, this.player.y)) this.player.x = nextX;
    if (!this.isBlocked(this.player.x, nextY)) this.player.y = nextY;
    if (vx !== 0) this.player.scaleX = vx < 0 ? -1 : 1;

    const nearest = this.points.find((point) => Phaser.Math.Distance.Between(this.player.x, this.player.y, point.x, point.y) < 66) || null;
    if ((nearest?.id || null) !== this.nearestId) {
      this.nearestId = nearest?.id || null;
      this.game.events.emit("lost-kingdom:nearby", nearest ? { id: nearest.id, title: nearest.title } : null);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.E) || Phaser.Input.Keyboard.JustDown(this.keys.SPACE)) {
      if (nearest) this.game.events.emit("lost-kingdom:interact", nearest.id);
    }
  }

  isBlocked(x, y) {
    return this.blockers.some((rect) => x + 10 > rect.x && x - 10 < rect.x + rect.width && y + 10 > rect.y && y - 10 < rect.y + rect.height);
  }
}

const PUZZLES = {
  convergence: {
    eyebrow: "ROOM I · THE CONVERGENCE ENGINE",
    title: "Three unknowns. One stable lattice.",
    story: "The engine is not asking for a password. It is asking whether you can reconstruct the only configuration that satisfies every constraint.",
    prompt: "Solve the system, then evaluate xz − y². Enter only the final value.",
    equations: ["x + y + z = 12", "2x − y + z = 8", "x + 2y − z = 1"],
    answer: "5",
    hints: ["Subtract the first equation from the second to eliminate z: x − 2y = −4.", "Add the first and third equations: 2x + 3y = 13. Solve for y, then recover x and z."],
    explanation: "The system gives x = 2, y = 3 and z = 7. Therefore xz − y² = (2 × 7) − 3² = 14 − 9 = 5.",
  },
  archive: {
    eyebrow: "ROOM II · THE ARCHIVE OF UNMADE THINGS",
    title: "Count the codes that survive every rule.",
    story: "The archive accepts no brute-force guesses. A code is a sequence of four distinct glyphs chosen from A, B, C, D, E and F.",
    prompt: "How many valid four-glyph codes exist if both C and B must appear with C before B, A cannot be first, and D and E may not be adjacent? Enter the total number.",
    equations: ["4 distinct glyphs from {A, B, C, D, E, F}", "C appears somewhere before B", "A is not in position 1", "D and E are not adjacent"],
    answer: "57",
    hints: ["Start with all ordered 4-permutations that contain both C and B. By symmetry, exactly half place C before B.", "Then remove sequences beginning with A and sequences where D/E are adjacent. Check their overlap before subtracting; here the two excluded groups do not overlap."],
    explanation: "Among the 4-permutations containing both C and B, exactly 72 place C before B. Of those, 9 begin with A and 6 have D and E adjacent; these two excluded groups do not overlap. So 72 − 9 − 6 = 57 valid codes.",
  },
};

const BOSS_PHASES = [
  {
    title: "Phase I · The Warden's Memory",
    story: "The Warden unfolds a sequence from the Codex. It is not a pattern to guess: the recurrence is written into the stone.",
    prompt: "Let a₀ = 1, a₁ = 4, and aₙ = 3aₙ₋₁ − 2aₙ₋₂ for n ≥ 2. What is a₄?",
    equations: ["a₀ = 1", "a₁ = 4", "aₙ = 3aₙ₋₁ − 2aₙ₋₂"],
    answer: "46",
    hint: "Compute in order: a₂ = 3(4) − 2(1). Use that result to find a₃, then a₄.",
    explanation: "The terms are 1, 4, 10, 22, 46. So a₄ = 46.",
  },
  {
    title: "Phase II · The Price of Certainty",
    story: "The chamber presents seven memory-stones: four silver and three obsidian. Two are drawn at random without replacement.",
    prompt: "Given that at least one of the two stones is silver, what is the probability that both are silver? Enter a reduced fraction, such as 2/7.",
    equations: ["4 silver · 3 obsidian", "2 draws · without replacement", "Condition: at least one silver"],
    answer: "1/3",
    hint: "Use conditional probability: P(two silver | at least one silver) = P(two silver) / P(at least one silver). Count unordered pairs.",
    explanation: "There are C(7,2) = 21 pairs. Six are two silver; three are two obsidian, so 18 contain at least one silver. The conditional probability is 6/18 = 1/3.",
  },
  {
    title: "Phase III · The Burden of Balance",
    story: "The Warden's final shield is a constrained energy field. The Codex will only release its core when the burden is distributed at minimum cost.",
    prompt: "Minimize C(x,y) = x² + y² − 6x − 8y + 50, subject to x + y = 10. Enter the minimizing values as x,y (in that order).",
    equations: ["C(x,y) = x² + y² − 6x − 8y + 50", "Constraint: x + y = 10", "x and y may be real numbers"],
    answer: "4.5,5.5",
    hint: "Substitute y = 10 − x. You get a single-variable quadratic. Its minimum is at the vertex x = −b/(2a).",
    explanation: "Substituting y = 10 − x gives C(x) = 2x² − 18x + 70. The vertex is x = 4.5, so y = 5.5. The minimum cost is 29.5.",
  },
];

function normalizeAnswer(value) {
  return value.trim().toLowerCase().replace(/\s+/g, "").replace(/−/g, "-");
}

function isCorrectAnswer(puzzleId, phase, value) {
  const answer = normalizeAnswer(value);
  if (puzzleId === "boss" && phase === 2) {
    const parts = answer.split(/[;,]/).map(Number);
    return parts.length === 2 && Math.abs(parts[0] - 4.5) < 0.001 && Math.abs(parts[1] - 5.5) < 0.001;
  }
  if (puzzleId === "boss" && phase === 1) return answer === "1/3" || answer === "0.3333" || answer === "0.333";
  return answer === (puzzleId === "boss" ? BOSS_PHASES[phase].answer : PUZZLES[puzzleId].answer);
}

function MathChallenge({ onBack }) {
  const mountRef = useRef(null);
  const gameRef = useRef(null);
  const eventHandlerRef = useRef(null);
  const [progress, setProgress] = useState(readProgress);
  const [nearby, setNearby] = useState(null);
  const [modal, setModal] = useState({ type: "intro" });
  const [answer, setAnswer] = useState("");
  const [hintLevel, setHintLevel] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [bossPhase, setBossPhase] = useState(0);
  const [bossHearts, setBossHearts] = useState(3);

  const roomLabel = useMemo(() => ({ dungeon: "The Forgotten Dungeon", archive: "The Archive of Unmade Things", boss: "The Chamber of Last Light" }[progress.room]), [progress.room]);
  const objective = progress.bossCleared
    ? "Chapter complete — the Codex remembers your choice."
    : !progress.convergenceSolved
      ? "Find Elara and reactivate the Convergence Engine."
      : !progress.archiveSolved
        ? "Cross the archive threshold and decode its four-glyph cipher."
        : "Enter the final chamber and face the Warden.";

  useEffect(() => {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* Storage may be unavailable in private browsing. */ }
  }, [progress]);

  const emitRoom = useCallback((room) => {
    const scene = gameRef.current?.scene.getScene("KingdomScene");
    if (scene?.setRoom) scene.setRoom(room);
    setProgress((current) => ({ ...current, room }));
    setNearby(null);
  }, []);

  const openPuzzle = useCallback((id) => {
    setAnswer(""); setHintLevel(0); setFeedback(null);
    setModal({ type: "puzzle", puzzleId: id });
  }, []);

  const handleWorldEvent = useCallback((event) => {
    if (!event) return;
    if (event.type === "nearby") { setNearby(event.target); return; }
    if (event.type !== "interact") return;
    const id = event.targetId;
    if (id === "elara") {
      setModal({ type: "dialogue", speaker: "ELARA VEY · ARCHIVIST", title: "A machine built from memory", body: `${progress.heroName}, the Codex was never a weapon. It held the city's shared memories in a lattice so no one would have to carry grief alone. I designed the stabilizer. When it failed, I sealed this chamber. I told myself it was the only way to save what remained.`, choices: [
        { label: "A hard choice is still yours to explain. Tell me what happened.", trust: 1 },
        { label: "You chose for everyone. That is not the same as saving them.", trust: -1 },
      ] });
    } else if (id === "convergence") {
      if (!progress.convergenceSolved) openPuzzle("convergence");
      else setModal({ type: "notice", title: "The engine is stable", body: "The three conduits remain aligned. The archive door is open; the truth is waiting beyond it." });
    } else if (id === "archiveDoor") {
      if (progress.convergenceSolved) emitRoom("archive");
      else setModal({ type: "notice", title: "The archive seal is dormant", body: "The door has no handle. Its lock is connected to the Convergence Engine. Restore the three conduits first." });
    } else if (id === "cael") {
      setModal({ type: "dialogue", speaker: "CAEL · FORMER APPRENTICE", title: "An argument kept alive", body: "Elara says the lattice saved us. My sister vanished the night she sealed it. I found her name in the archive margins yesterday. The Warden is not the fracture's source. It is the lock on something Elara refuses to name.", choices: [
        { label: "Help me read the margins. We can argue after we know the truth.", trust: 1 },
        { label: "I work better alone. Stay out of my way.", trust: -1 },
      ] });
    } else if (id === "archivePanel") {
      if (!progress.archiveSolved) openPuzzle("archive");
      else setModal({ type: "notice", title: "The cipher has yielded", body: "The archive recognizes your count. The final gate is unlocked." });
    } else if (id === "bossGate") {
      if (progress.archiveSolved) emitRoom("boss");
      else setModal({ type: "notice", title: "The Warden's gate is sealed", body: "The archive cipher still holds. Solve it before crossing into the last chamber." });
    } else if (id === "warden") {
      if (progress.bossCleared) setModal({ type: "notice", title: "The Warden is silent", body: "The guardian lowers its head. The choice you made is now part of the Codex." });
      else setModal({ type: "wardenIntro" });
    }
  }, [emitRoom, openPuzzle, progress, setModal]);

  useEffect(() => { eventHandlerRef.current = handleWorldEvent; }, [handleWorldEvent]);

  useEffect(() => {
    if (!mountRef.current || gameRef.current) return undefined;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: mountRef.current,
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT,
      backgroundColor: "#0b1020",
      pixelArt: true,
      render: { antialias: false, pixelArt: true, roundPixels: true },
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: WORLD_WIDTH, height: WORLD_HEIGHT },
      input: { keyboard: true },
      scene: [KingdomScene],
    });
    gameRef.current = game;
    const nearbyHandler = (target) => eventHandlerRef.current?.({ type: "nearby", target });
    const interactHandler = (targetId) => eventHandlerRef.current?.({ type: "interact", targetId });
    game.events.on("lost-kingdom:nearby", nearbyHandler);
    game.events.on("lost-kingdom:interact", interactHandler);
    return () => {
      game.events.off("lost-kingdom:nearby", nearbyHandler);
      game.events.off("lost-kingdom:interact", interactHandler);
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    const scene = gameRef.current?.scene.getScene("KingdomScene");
    if (scene?.setControlsLocked) scene.setControlsLocked(Boolean(modal));
  }, [modal]);

  useEffect(() => {
    if (progress.room) {
      const scene = gameRef.current?.scene.getScene("KingdomScene");
      if (scene?.roomId && scene.roomId !== progress.room && scene.setRoom) scene.setRoom(progress.room);
    }
  }, [progress.room]);

  const setDirection = (direction, pressed, pointerEvent) => {
    if (pressed && pointerEvent?.pointerId != null) {
      pointerEvent.currentTarget?.setPointerCapture?.(pointerEvent.pointerId);
    }
    const scene = gameRef.current?.scene.getScene("KingdomScene");
    scene?.setVirtualDirection?.(direction, pressed);
  };

  const award = (xp, coins) => setProgress((current) => ({ ...current, xp: current.xp + xp, coins: current.coins + coins }));

  const submitAnswer = (event) => {
    event.preventDefault();
    const puzzleId = modal.puzzleId;
    const phase = bossPhase;
    if (!isCorrectAnswer(puzzleId, phase, answer)) {
      if (puzzleId === "boss" && bossHearts <= 1) {
        setFeedback({ kind: "recovery", message: "The Warden's pulse knocks you back, then pauses. One memory-fragment returns your strength. Read the clue again and try once more." });
        setBossHearts(3);
      } else {
        setFeedback({ kind: "error", message: puzzleId === "boss" ? "The Warden's shield holds. Recheck the constraints and try again." : "That configuration does not satisfy every condition. Rework the steps; the chamber is still listening." });
        if (puzzleId === "boss") setBossHearts((hearts) => hearts - 1);
      }
      return;
    }
    setFeedback({ kind: "success", message: puzzleId === "boss" ? BOSS_PHASES[phase].explanation : PUZZLES[puzzleId].explanation });
    setAnswer("");
    if (puzzleId === "convergence") {
      if (!progress.convergenceSolved) award(180, 35);
      setProgress((current) => ({ ...current, convergenceSolved: true }));
    } else if (puzzleId === "archive") {
      if (!progress.archiveSolved) award(240, 50);
      setProgress((current) => ({ ...current, archiveSolved: true }));
    } else {
      award(100, 20);
      setBossHearts((hearts) => Math.min(3, hearts + 1));
    }
  };

  const continueAfterSuccess = () => {
    if (modal.puzzleId === "boss") {
      if (bossPhase < BOSS_PHASES.length - 1) {
        setBossPhase((phase) => phase + 1);
        setAnswer(""); setHintLevel(0); setFeedback(null); setBossHearts(3);
      } else {
        setFeedback(null);
        setModal({ type: "ending" });
      }
    } else {
      setModal(null); setFeedback(null);
    }
  };

  const chooseDialogue = (trust) => {
    const isElara = modal?.speaker?.startsWith("ELARA");
    const response = isElara
      ? (trust > 0
        ? { title: "Elara lowers her guard", body: "She studies you for a long moment, then removes a brass key from the chain at her neck.\n\n“Then hear the part I left out. The stabilizer did not fail by itself. I changed its final sequence after the council ordered me to erase the names of the missing. I thought I could protect them by sealing the archive. I was wrong.”\n\nShe places the key in your palm. The Convergence Engine flickers awake. You have not forgiven her—but she has finally told you the truth.", effect: "ELARA TRUST +1 · A hidden truth revealed" }
        : { title: "Elara turns away", body: "Her fingers tighten around the key at her neck.\n\n“You are right. I made the choice alone, and I have been calling it protection because I cannot bear to call it fear.”\n\nShe steps aside, leaving the engine's maintenance notes exposed. You gain the information you need, but she will not volunteer anything else unless you earn it.", effect: "ELARA TRUST −1 · The maintenance notes are exposed" })
      : (trust > 0
        ? { title: "Cael agrees to stand with you", body: "Cael exhales, the anger in his shoulders easing by a fraction.\n\n“Fine. We read the margins together. If my sister's name is there, I want to know why.”\n\nHe hands you a folded archive rubbing. A small sequence of marks on its edge matches the cipher panel. He will help you interpret what comes next.", effect: "CAEL TRUST +1 · Archive clue shared" }
        : { title: "Cael keeps his distance", body: "Cael's expression closes.\n\n“Then don't mistake my silence for surrender. I'll find my sister with or without you.”\n\nHe leaves the rubbing on a nearby shelf before walking away. You can still continue, but the clue comes without his help—and the space between you remains.", effect: "CAEL TRUST −1 · Clue left behind" });
    setProgress((current) => ({ ...current, trust: current.trust + trust }));
    setModal({ type: "dialogueResult", title: response.title, body: response.body, effect: response.effect });
  };

  const chooseEnding = (ending) => {
    setProgress((current) => ({ ...current, ending, bossCleared: true, xp: current.xp + 300, coins: current.coins + 100 }));
    setModal({ type: "epilogue", ending });
  };

  const startBoss = () => {
    setBossPhase(0); setBossHearts(3); setAnswer(""); setHintLevel(0); setFeedback(null);
    setModal({ type: "puzzle", puzzleId: "boss" });
  };

  const resetChapter = () => {
    const clean = { ...DEFAULT_PROGRESS, heroName: progress.heroName || "Ari" };
    setProgress(clean); setBossPhase(0); setBossHearts(3); setAnswer(""); setFeedback(null); setModal({ type: "intro" });
    const scene = gameRef.current?.scene.getScene("KingdomScene");
    scene?.setRoom?.("dungeon");
  };

  const puzzle = modal?.puzzleId === "boss" ? BOSS_PHASES[bossPhase] : modal?.puzzleId ? PUZZLES[modal.puzzleId] : null;

  return (
    <div className="lk-shell">
      <header className="lk-topbar">
        <div className="lk-brand"><span className="lk-brand-mark">LK</span><div><strong>THE LOST KINGDOM</strong><small>AN EDUGENIUS ADVENTURE</small></div></div>
        <div className="lk-top-actions">
          <div className="lk-resource"><span>✦</span><b>{progress.xp} XP</b></div>
          <div className="lk-resource"><span>◈</span><b>{progress.coins} KC</b></div>
          <button className="lk-back-button" onClick={onBack}>← Back to Games</button>
        </div>
      </header>

      <section className="lk-chapter-heading">
        <div><span className="lk-kicker">CHAPTER I · THE FORGOTTEN DUNGEON</span><h1>The Lost Kingdom <em>— Echoes Below</em></h1><p>A story about memory, consequence, and the mathematics holding a kingdom together.</p></div>
        <div className="lk-chapter-seal">✧<small>CH. 01</small></div>
      </section>

      <div className="lk-layout">
        <main className="lk-game-column">
          <div className="lk-world-frame">
            <div className="lk-world-bar"><span><i className="lk-live-dot" /> {roomLabel}</span><span>{progress.bossCleared ? "CHAPTER COMPLETE" : "EXPLORATION MODE"}</span></div>
            <div className="lk-canvas-wrap"><div className="lk-canvas" ref={mountRef} />
              {nearby && !modal && <button className="lk-interact-prompt" onClick={() => eventHandlerRef.current?.({ type: "interact", targetId: nearby.id })}><kbd>E</kbd> {nearby.title}</button>}
            </div>
            <div className="lk-world-footer"><span>Move <b>W A S D</b> or <b>↑ ↓ ← →</b> · release to stop</span><span>Interact <b>E</b> / <b>SPACE</b></span><span>Explore the glowing markers</span></div>
          </div>
          <div className="lk-mobile-controls" aria-label="Touch movement controls">
            <button onPointerDown={(event) => setDirection("up", true, event)} onPointerUp={() => setDirection("up", false)} onPointerCancel={() => setDirection("up", false)} onLostPointerCapture={() => setDirection("up", false)}>▲</button>
            <div><button onPointerDown={(event) => setDirection("left", true, event)} onPointerUp={() => setDirection("left", false)} onPointerCancel={() => setDirection("left", false)} onLostPointerCapture={() => setDirection("left", false)}>◀</button><button onPointerDown={(event) => setDirection("down", true, event)} onPointerUp={() => setDirection("down", false)} onPointerCancel={() => setDirection("down", false)} onLostPointerCapture={() => setDirection("down", false)}>▼</button><button onPointerDown={(event) => setDirection("right", true, event)} onPointerUp={() => setDirection("right", false)} onPointerCancel={() => setDirection("right", false)} onLostPointerCapture={() => setDirection("right", false)}>▶</button></div>
          </div>
        </main>

        <aside className="lk-side-panel">
          <section className="lk-side-card lk-objective-card"><span className="lk-kicker">CURRENT OBJECTIVE</span><h3>{progress.bossCleared ? "The first shard is yours" : "Follow the fracture"}</h3><p>{objective}</p><div className="lk-progress-track"><span style={{ width: `${(Number(progress.convergenceSolved) + Number(progress.archiveSolved) + Number(progress.bossCleared)) / 3 * 100}%` }} /></div><small>{Number(progress.convergenceSolved) + Number(progress.archiveSolved) + Number(progress.bossCleared)} / 3 milestones restored</small></section>
          <section className="lk-side-card"><span className="lk-kicker">YOUR COMPANIONS</span><div className="lk-character"><span className="lk-avatar avatar-elara">E</span><div><b>Elara Vey</b><small>Archivist · {progress.trust > 0 ? "beginning to trust you" : progress.trust < 0 ? "hurt by your words" : "guarded"}</small></div><span className="lk-character-status">✦</span></div><div className="lk-character"><span className="lk-avatar avatar-cael">C</span><div><b>Cael</b><small>Former apprentice · {progress.trust > 0 ? "willing to cooperate" : progress.trust < 0 ? "keeping his distance" : "wary"}</small></div><span className="lk-character-status">◇</span></div><p className="lk-side-note">Trust is earned through choices, not collected like treasure.</p></section>
          <section className="lk-side-card lk-journal-card"><span className="lk-kicker">FIELD JOURNAL</span><p>“The Codex does not calculate the future. It remembers every possible one.”</p><small>— Inscription found beneath the first seal</small></section>
          <section className="lk-side-card lk-chapter-checklist"><span className="lk-kicker">CHAPTER MILESTONES</span><div className={progress.convergenceSolved ? "lk-check done" : "lk-check"}><i>{progress.convergenceSolved ? "✓" : "1"}</i><span>Restore the Convergence Engine</span></div><div className={progress.archiveSolved ? "lk-check done" : "lk-check"}><i>{progress.archiveSolved ? "✓" : "2"}</i><span>Decode the Archive Cipher</span></div><div className={progress.bossCleared ? "lk-check done" : "lk-check"}><i>{progress.bossCleared ? "✓" : "3"}</i><span>Confront the Warden</span></div></section>
        </aside>
      </div>

      {modal && <div className="lk-modal-backdrop"><section className={`lk-modal ${modal.type === "puzzle" ? "lk-puzzle-modal" : ""}`} role="dialog" aria-modal="true">
        {modal.type === "intro" && <>
          <span className="lk-modal-kicker">A NEW CHAPTER BEGINS</span><div className="lk-modal-symbol">♜</div><h2>The Forgotten Dungeon</h2><p className="lk-lead">The night the stars went out, the kingdom forgot the names of its dead.</p><p>Below the ruined capital, an old machine continues to count. It counts memories, losses, and possibilities—waiting for someone who can understand its language.</p><label className="lk-name-label">What should the kingdom call you?<input value={progress.heroName} maxLength={18} onChange={(event) => setProgress((current) => ({ ...current, heroName: event.target.value || "Ari" }))} /></label><button className="lk-primary-button" onClick={() => setModal(null)}>Enter the dungeon <span>→</span></button><small className="lk-modal-footnote">Progress saves in this browser on this device.</small>
        </>}

        {modal.type === "dialogue" && <>
          <span className="lk-modal-kicker">CHARACTER ENCOUNTER</span><h2>{modal.title}</h2><div className="lk-speaker">{modal.speaker}</div><p className="lk-dialogue-text">{modal.body}</p><div className="lk-choice-list">{modal.choices.map((choice) => <button key={choice.label} onClick={() => chooseDialogue(choice.trust)}>{choice.label}<span>→</span></button>)}</div>
        </>}

        {modal.type === "dialogueResult" && <>
          <span className="lk-modal-kicker">YOUR CHOICE HAS CONSEQUENCES</span>
          <div className="lk-modal-symbol">✧</div>
          <h2>{modal.title}</h2>
          {modal.body.split("\n\n").map((paragraph, index) => <p className="lk-dialogue-text" key={index}>{paragraph}</p>)}
          <div className="lk-choice-consequence">{modal.effect}</div>
          <button className="lk-primary-button" onClick={() => setModal(null)}>Continue exploring <span>→</span></button>
        </>}

        {modal.type === "notice" && <><span className="lk-modal-kicker">FIELD NOTE</span><div className="lk-modal-symbol">◇</div><h2>{modal.title}</h2><p>{modal.body}</p><button className="lk-primary-button" onClick={() => setModal(null)}>Understood</button></>}

        {modal.type === "wardenIntro" && <><span className="lk-modal-kicker">THE LAST GUARDIAN</span><div className="lk-modal-symbol warden-symbol">◈</div><h2>It remembers your name.</h2><p className="lk-dialogue-text">“I was ordered to keep the memories safe. Not the people. Every time this seal opens, a name disappears. If I let you pass, you may erase the only proof that they ever lived.”</p><p>For the first time, the guardian sounds afraid.</p><button className="lk-primary-button" onClick={startBoss}>Face the Warden <span>→</span></button></>}

        {modal.type === "puzzle" && puzzle && <>
          <span className="lk-modal-kicker">{puzzle.eyebrow || puzzle.title}</span><h2>{puzzle.title}</h2><p className="lk-puzzle-story">{puzzle.story}</p>
          {modal.puzzleId === "boss" && <div className="lk-boss-health"><span>WARDEN'S RESOLVE</span><div>{[0, 1, 2].map((heart) => <i key={heart} className={heart < bossHearts ? "heart-full" : "heart-empty"}>◆</i>)}</div></div>}
          <div className="lk-equation-panel">{(puzzle.equations || []).map((equation) => <code key={equation}>{equation}</code>)}</div>
          <p className="lk-puzzle-prompt">{puzzle.prompt}</p>
          <form onSubmit={submitAnswer} className="lk-answer-form"><input autoFocus value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder={modal.puzzleId === "boss" && bossPhase === 2 ? "e.g. 4.5,5.5" : "Enter your answer"} disabled={Boolean(feedback?.kind === "success")} /><button className="lk-primary-button" type="submit" disabled={!answer.trim() || Boolean(feedback?.kind === "success")}>Submit solution</button></form>
          {feedback && <div className={`lk-feedback ${feedback.kind}`}><b>{feedback.kind === "success" ? "LATTICE RESTORED" : feedback.kind === "recovery" ? "THE WARDEN RELENTS" : "NOT QUITE"}</b><p>{feedback.message}</p>{feedback.kind === "success" && <button onClick={continueAfterSuccess}>Continue <span>→</span></button>}</div>}
          {!feedback?.success && !feedback?.kind?.includes("success") && <div className="lk-hint-area"><button className="lk-hint-button" onClick={() => setHintLevel((level) => Math.min(level + 1, modal.puzzleId === "boss" ? 1 : 2))}>◌ {hintLevel ? "Next hint" : "Request a hint"}</button>{hintLevel > 0 && <p>{modal.puzzleId === "boss" ? puzzle.hint : puzzle.hints[hintLevel - 1]}</p>}</div>}
          <div className="lk-puzzle-bottom"><span>Take your time. Accuracy matters more than speed.</span><button onClick={() => { setModal(null); setFeedback(null); }}>Leave puzzle</button></div>
        </>}

        {modal.type === "ending" && <>
          <span className="lk-modal-kicker">THE WARDEN'S LAST QUESTION</span><h2>What deserves to be remembered?</h2><p className="lk-dialogue-text">The guardian lowers its blade. Behind it, thousands of names turn slowly in the light. Elara looks away. Cael steps forward. This choice will shape what the kingdom becomes.</p><div className="lk-ending-choices"><button onClick={() => chooseEnding("rebind")}><b>Rebind the Codex</b><span>Restore the old lattice. Stability first; power remains centralized.</span></button><button onClick={() => chooseEnding("release")}><b>Release the memories</b><span>Return every memory to the people, even if the future becomes uncertain.</span></button><button onClick={() => chooseEnding("share")}><b>Share the burden</b><span>Build a new lattice across the districts. No single guardian holds every life.</span></button></div>
        </>}

        {modal.type === "epilogue" && <>
          <span className="lk-modal-kicker">CHAPTER I · EPILOGUE</span><div className="lk-modal-symbol">✧</div><h2>The first shard remembers</h2><p className="lk-dialogue-text">{modal.ending === "rebind" ? "The Codex settles into its old rhythm. The city lights return, but the names remain held in one place. Elara calls it a beginning. Cael calls it a postponement." : modal.ending === "release" ? "The archive opens. Memories rush through the streets like rain after a long drought. Some people rejoice; others discover grief they never knew was theirs. The kingdom is free to remember—and to choose what comes next." : "The Codex divides into three living circuits. For the first time, the districts must maintain the lattice together. Elara gives Cael the first key. He does not forgive her, but he accepts it."}</p><p>{progress.trust > 0 ? "Elara meets your eyes. She has not been absolved, but she has stopped hiding." : progress.trust < 0 ? "Cael walks ahead without waiting. You have earned the truth, not their trust." : "Neither companion knows what to say. The work ahead will decide what words cannot."}</p><div className="lk-epilogue-stats"><span>+300 XP</span><span>+100 Knowledge Coins</span><span>Chapter 1 complete</span></div><button className="lk-primary-button" onClick={() => setModal(null)}>Return to the kingdom <span>→</span></button><button className="lk-reset-button" onClick={resetChapter}>Replay Chapter 1</button>
        </>}
      </section></div>}
    </div>
  );
}

export default MathChallenge;
