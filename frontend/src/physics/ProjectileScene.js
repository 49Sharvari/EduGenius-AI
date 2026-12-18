
import Phaser from "phaser";

class ProjectileScene extends Phaser.Scene {
  constructor() {
    super("ProjectileScene");

    this.settings = {
      angle: 35,
      velocity: 20,
      gravity: 9.8,
      power: 100
    };

    this.elapsed = 0;
    this.isLaunched = false;
    this.isPaused = false;
    this.targetHit = false;

    this.pixelsPerMeter = 8;
    this.groundY = 330;
    this.targetX = 790;
    this.targetY = 282;
    this.targetRadius = 25;
    this.origin = { x: 145, y: 290 };
  }

  create() {
    const { width, height } = this.scale;

    // Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(
      0x101b3d, 0x101b3d,
      0x080d20, 0x080d20, 1
    );
    bg.fillRect(0, 0, width, height);

    // Stars
    const stars = this.add.graphics();
    for (let i = 0; i < 55; i++) {
      stars.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.25, 0.8));
      stars.fillCircle(
        Phaser.Math.Between(10, width - 10),
        Phaser.Math.Between(15, 235),
        Phaser.Math.FloatBetween(0.7, 1.8)
      );
    }

    // Distant mountains
    const mountains = this.add.graphics();
    mountains.fillStyle(0x172b50, 1);
    mountains.fillTriangle(0, 330, 180, 160, 360, 330);
    mountains.fillTriangle(250, 330, 510, 125, 760, 330);
    mountains.fillTriangle(620, 330, 790, 175, 980, 330);

    // Ground
    const ground = this.add.graphics();
    ground.fillStyle(0x111a35, 1);
    ground.fillRect(0, 330, width, 140);

    ground.fillStyle(0x1d3454, 1);
    ground.fillRect(0, 330, width, 5);

    ground.lineStyle(1, 0x365c8b, 0.55);
    for (let x = 20; x < width; x += 45) {
      ground.lineBetween(x, 330, x, 345);
    }

    // Ground details
    ground.fillStyle(0x263d5d, 0.8);
    for (let x = 15; x < width; x += 90) {
      ground.fillRoundedRect(x, 355, 45, 3, 2);
    }

    this.add.text(20, 20, "PROJECTILE TEST RANGE", {
      fontFamily: "Arial",
      fontSize: "14px",
      color: "#8b9fff",
      fontStyle: "bold"
    });

    this.add.text(20, 42, "LIVE PHYSICS EXPERIMENT", {
      fontFamily: "Arial",
      fontSize: "9px",
      color: "#7185ad"
    });

    // Cannon glow
    this.cannonGlow = this.add.circle(
      145, 290, 65, 0x18dfff, 0.07
    );

    this.tweens.add({
      targets: this.cannonGlow,
      alpha: { from: 0.04, to: 0.15 },
      scale: { from: 0.9, to: 1.12 },
      duration: 1200,
      yoyo: true,
      repeat: -1
    });

    // Cannon assembly
    this.createCannon();

    // Target assembly
    this.createTarget();

    // Projectile
    this.projectileGlow = this.add.circle(
      145, 290, 17, 0x24dfff, 0.2
    );

    this.projectile = this.add.circle(
      145, 290, 9, 0x6beaff
    );

    this.projectile.setStrokeStyle(2, 0xffffff, 0.9);
    this.projectileGlow.setVisible(false);
    this.projectile.setVisible(false);

    // Projectile highlight
    this.projectileHighlight = this.add.circle(
      142, 287, 2.5, 0xffffff
    );
    this.projectileHighlight.setVisible(false);

    // Hit particles
    this.hitParticles = this.add.particles(0, 0, "__WHITE", {
      emitting: false,
      speed: { min: 80, max: 220 },
      scale: { start: 0.8, end: 0 },
      lifespan: 650,
      tint: [0x45eaff, 0x8b69ff, 0xffffff],
      quantity: 25
    });

    this.targetMessage = this.add.text(450, 65, "", {
      fontFamily: "Arial",
      fontSize: "24px",
      color: "#76e9bb",
      fontStyle: "bold"
    }).setOrigin(0.5).setDepth(20);

    this.add.text(85, 365, "ENERGY CANNON", {
      fontSize: "13px",
      color: "#6be8ff",
      fontStyle: "bold"
    });

    this.add.text(85, 385, "LAUNCH SYSTEM READY", {
      fontSize: "10px",
      color: "#9baed0"
    });

    this.add.text(755, 365, "TARGET ZONE", {
      fontSize: "12px",
      color: "#ffc45c",
      fontStyle: "bold"
    });

    this.updateCannonAngle();
  }

  createCannon() {
    this.cannon = this.add.container(145, 320);

    // Shadow
    const shadow = this.add.ellipse(
      0, 4, 150, 20, 0x000000, 0.35
    );

    // Main carriage
    const carriage = this.add.graphics();

    carriage.fillStyle(0x101b32, 1);
    carriage.fillRoundedRect(-66, -24, 132, 24, 8);

    carriage.fillStyle(0x334d72, 1);
    carriage.fillRoundedRect(-62, -28, 124, 22, 7);

    carriage.lineStyle(2, 0x6a91bd, 1);
    carriage.strokeRoundedRect(-62, -28, 124, 22, 7);

    // Metallic front trim
    carriage.fillStyle(0x65dff4, 1);
    carriage.fillRoundedRect(-55, -28, 110, 4, 2);

    // Wheels
    const wheels = this.add.graphics();

    [-43, 43].forEach(x => {
      wheels.fillStyle(0x050b18, 1);
      wheels.fillCircle(x, -5, 18);

      wheels.fillStyle(0x253e60, 1);
      wheels.fillCircle(x, -5, 14);

      wheels.lineStyle(3, 0x6c91b9, 1);
      wheels.strokeCircle(x, -5, 13);

      wheels.fillStyle(0x8bdff0, 1);
      wheels.fillCircle(x, -5, 5);

      wheels.lineStyle(2, 0x9cb7d6, 0.9);
      wheels.lineBetween(x - 9, -5, x + 9, -5);
      wheels.lineBetween(x, -14, x, 4);
    });

    // Barrel pivot
    const pivot = this.add.graphics();
    pivot.fillStyle(0x101a2e, 1);
    pivot.fillCircle(0, -30, 19);
    pivot.fillStyle(0x8b69ff, 1);
    pivot.fillCircle(0, -30, 13);
    pivot.lineStyle(2, 0xffffff, 0.9);
    pivot.strokeCircle(0, -30, 13);
    pivot.fillStyle(0xd7faff, 1);
    pivot.fillCircle(0, -30, 4);

    // Barrel container
    this.cannonBarrel = this.add.container(0, -30);

    const barrel = this.add.graphics();

    // Rear barrel housing
    barrel.fillStyle(0x17253f, 1);
    barrel.fillRoundedRect(-12, -17, 105, 34, 8);

    // Outer metal barrel
    barrel.fillStyle(0x526f98, 1);
    barrel.fillRoundedRect(0, -14, 105, 28, 7);

    barrel.lineStyle(2, 0x9bc9e7, 1);
    barrel.strokeRoundedRect(0, -14, 105, 28, 7);

    // Inner dark opening
    barrel.fillStyle(0x0a1326, 1);
    barrel.fillRoundedRect(12, -9, 85, 18, 5);

    // Metal rings
    barrel.fillStyle(0x9cb9d8, 1);
    barrel.fillRoundedRect(5, -16, 7, 32, 2);
    barrel.fillRoundedRect(91, -16, 8, 32, 2);

    // Barrel energy core
    barrel.fillStyle(0x22dfff, 0.95);
    barrel.fillCircle(24, 0, 5);

    barrel.fillStyle(0xffffff, 1);
    barrel.fillCircle(24, 0, 2);

    // Muzzle rim
    barrel.lineStyle(3, 0x65eaff, 1);
    barrel.strokeCircle(104, 0, 11);

    barrel.fillStyle(0x071326, 1);
    barrel.fillCircle(104, 0, 8);

    barrel.lineStyle(2, 0x38dfff, 0.9);
    barrel.strokeCircle(104, 0, 8);

    this.cannonBarrel.add(barrel);

    this.cannon.add([
      shadow,
      carriage,
      wheels,
      pivot,
      this.cannonBarrel
    ]);

    this.cannon.setDepth(5);
  }

  createTarget() {
    this.target = this.add.container(this.targetX, this.targetY);

    const targetGraphics = this.add.graphics();

    // Target shadow
    targetGraphics.fillStyle(0x000000, 0.3);
    targetGraphics.fillEllipse(0, 58, 100, 13);

    // Stand legs
    targetGraphics.fillStyle(0x52647e, 1);
    targetGraphics.fillRoundedRect(-28, 8, 9, 49, 3);
    targetGraphics.fillRoundedRect(19, 8, 9, 49, 3);

    targetGraphics.fillStyle(0x91a6c3, 1);
    targetGraphics.fillRect(-27, 12, 3, 39);
    targetGraphics.fillRect(20, 12, 3, 39);

    // Cross support
    targetGraphics.fillStyle(0x344b6a, 1);
    targetGraphics.fillRoundedRect(-38, 37, 76, 8, 3);

    // Outer target board
    targetGraphics.fillStyle(0x202c44, 1);
    targetGraphics.fillRoundedRect(-47, -48, 94, 94, 12);

    targetGraphics.lineStyle(3, 0xffc45c, 1);
    targetGraphics.strokeRoundedRect(-47, -48, 94, 94, 12);

    // Bullseye rings
    const rings = [
      { radius: 36, color: 0xffffff },
      { radius: 29, color: 0x45a7ff },
      { radius: 22, color: 0xff4545 },
      { radius: 15, color: 0xffdf55 },
      { radius: 7, color: 0xff6b35 }
    ];

    rings.forEach(ring => {
      targetGraphics.fillStyle(ring.color, 1);
      targetGraphics.fillCircle(0, -1, ring.radius);

      targetGraphics.lineStyle(1, 0x17233a, 0.7);
      targetGraphics.strokeCircle(0, -1, ring.radius);
    });

    // Centre
    targetGraphics.fillStyle(0xffffff, 1);
    targetGraphics.fillCircle(0, -1, 2);

    // Small flag
    targetGraphics.fillStyle(0xffc45c, 1);
    targetGraphics.fillTriangle(
      36, -39, 57, -31, 36, -23
    );

    targetGraphics.fillStyle(0xe5edf8, 1);
    targetGraphics.fillRect(34, -43, 3, 22);

    this.target.add(targetGraphics);
    this.target.setDepth(4);

    // Platform
    const platform = this.add.graphics();
    platform.fillStyle(0x273d62, 1);
    platform.fillRoundedRect(735, 310, 110, 20, 6);
    platform.lineStyle(2, 0xffc45c, 1);
    platform.strokeRoundedRect(735, 310, 110, 20, 6);
  }

  getLaunchData() {
    const { angle, velocity, gravity, power } = this.settings;

    const speed = velocity * power / 100;
    const radians = Phaser.Math.DegToRad(angle);

    const vx = speed * Math.cos(radians);
    const vy = speed * Math.sin(radians);

    const muzzleX = this.origin.x + 105 * Math.cos(radians);
    const muzzleY = this.origin.y - 105 * Math.sin(radians);

    const heightMeters =
      (this.groundY - muzzleY) / this.pixelsPerMeter;

    const flightTime =
      (vy + Math.sqrt(vy * vy + 2 * gravity * heightMeters)) /
      gravity;

    return {
      vx,
      vy,
      gravity,
      flightTime,
      muzzleX,
      muzzleY
    };
  }

  getPositionAtTime(t) {
    const data = this.getLaunchData();

    return {
      x: data.muzzleX +
        data.vx * t * this.pixelsPerMeter,

      y: data.muzzleY -
        (
          data.vy * t -
          0.5 * data.gravity * t * t
        ) * this.pixelsPerMeter
    };
  }

  updateCannonAngle() {
    this.cannonBarrel.setRotation(
      -Phaser.Math.DegToRad(this.settings.angle)
    );
  }

  updateSettings(settings) {
    this.settings = {
      ...settings,
      gravity: Math.max(0.1, settings.gravity)
    };

    this.updateCannonAngle();
    this.resetProjectile();
  }

  launch() {
    this.elapsed = 0;
    this.isLaunched = true;
    this.isPaused = false;
    this.targetHit = false;

    this.targetMessage.setText("");

    const data = this.getLaunchData();

    this.projectile.setPosition(data.muzzleX, data.muzzleY);
    this.projectileGlow.setPosition(data.muzzleX, data.muzzleY);
    this.projectileHighlight.setPosition(
      data.muzzleX - 3,
      data.muzzleY - 3
    );

    this.projectile.setVisible(true);
    this.projectileGlow.setVisible(true);
    this.projectileHighlight.setVisible(true);

    // Small muzzle flash
    const flash = this.add.circle(
      data.muzzleX,
      data.muzzleY,
      13,
      0x65eaff,
      0.9
    );

    this.tweens.add({
      targets: flash,
      scale: 2.5,
      alpha: 0,
      duration: 180,
      onComplete: () => flash.destroy()
    });
  }

  pause() {
    this.isPaused = true;
  }

  resume() {
    if (this.isLaunched) {
      this.isPaused = false;
    }
  }

  resetProjectile() {
    this.elapsed = 0;
    this.isLaunched = false;
    this.isPaused = false;
    this.targetHit = false;

    this.projectile.setVisible(false);
    this.projectileGlow.setVisible(false);
    this.projectileHighlight.setVisible(false);

    this.targetMessage.setText("");
  }

  handleTargetHit(x, y) {
    this.isLaunched = false;
    this.targetHit = true;

    this.targetMessage
      .setText("TARGET HIT!")
      .setColor("#76e9bb");

    this.hitParticles.explode(25, x, y);

    const ring = this.add.circle(x, y, 10, 0x45eaff, 0);
    ring.setStrokeStyle(3, 0x45eaff, 1);

    this.tweens.add({
      targets: ring,
      scale: 4,
      alpha: 0,
      duration: 650,
      onComplete: () => ring.destroy()
    });
  }

  handleMiss() {
    this.isLaunched = false;

    this.targetMessage
      .setText("TARGET MISSED! TRY AGAIN")
      .setColor("#ff9c9c");
  }

  update(_time, delta) {
    if (!this.isLaunched || this.isPaused) return;

    const data = this.getLaunchData();

    this.elapsed += delta / 1000;

    const t = Math.min(this.elapsed, data.flightTime);
    const point = this.getPositionAtTime(t);

    this.projectile.setPosition(point.x, point.y);
    this.projectileGlow.setPosition(point.x, point.y);
    this.projectileHighlight.setPosition(
      point.x - 3,
      point.y - 3
    );

    // No trajectory line and no projectile trail.
    const distance = Phaser.Math.Distance.Between(
      point.x,
      point.y,
      this.targetX,
      this.targetY
    );

    if (distance <= this.targetRadius + 9) {
      this.handleTargetHit(point.x, point.y);
      return;
    }

    if (this.elapsed >= data.flightTime) {
      this.handleMiss();
    }
  }
}

export default ProjectileScene;
