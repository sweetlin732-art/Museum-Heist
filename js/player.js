(function () {
  window.MuseumHeist = window.MuseumHeist || {};
  const { resolveCircleWalls, clamp } = window.MuseumHeist.Collision;

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = 15;
      this.angle = 0;

      this.walkSpeed = 190;
      this.sprintSpeed = 295;
      this.sneakSpeed = 112;

      this.stamina = 100;
      this.maxStamina = 100;
      this.isMoving = false;
      this.isSprinting = false;
      this.isSneaking = false;
      this.noiseRadius = 0;
      this.bobPhase = 0;
    }

    reset(x, y) {
      this.x = x;
      this.y = y;
      this.angle = 0;
      this.stamina = this.maxStamina;
      this.isMoving = false;
      this.isSprinting = false;
      this.isSneaking = false;
      this.noiseRadius = 0;
      this.bobPhase = 0;
    }

    update(dt, input, walls, audio) {
      let ix = 0;
      let iy = 0;
      if (input.left) ix -= 1;
      if (input.right) ix += 1;
      if (input.up) iy -= 1;
      if (input.down) iy += 1;

      const moving = ix !== 0 || iy !== 0;
      this.isMoving = moving;

      if (moving) {
        const len = Math.hypot(ix, iy);
        ix /= len;
        iy /= len;
        this.angle = Math.atan2(iy, ix);
      }

      this.isSneaking = Boolean(input.sneak);
      const wantsSprint = Boolean(input.sprint) && moving && !this.isSneaking;

      if (wantsSprint && this.stamina > 2) {
        this.isSprinting = true;
        this.stamina = clamp(this.stamina - 34 * dt, 0, this.maxStamina);
      } else {
        this.isSprinting = false;
        const regen = moving ? 16 : 28;
        this.stamina = clamp(this.stamina + regen * dt, 0, this.maxStamina);
      }

      let speed = this.walkSpeed;
      let targetNoise = 0;
      if (moving) {
        if (this.isSprinting) {
          speed = this.sprintSpeed;
          targetNoise = 170;
        } else if (this.isSneaking) {
          speed = this.sneakSpeed;
          targetNoise = 28;
        } else {
          speed = this.walkSpeed;
          targetNoise = 75;
        }
        this.bobPhase += dt * (this.isSprinting ? 14 : this.isSneaking ? 6 : 9);
        if (!this.isSneaking && audio) {
          audio.playStep(this.isSprinting);
        }
      } else {
        targetNoise = 0;
      }

      this.noiseRadius += (targetNoise - this.noiseRadius) * Math.min(1, dt * 8);

      this.x += ix * speed * dt;
      this.y += iy * speed * dt;

      resolveCircleWalls(this, walls);
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);

      // Noise ring when moving noticeably
      if (this.noiseRadius > 32) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, this.noiseRadius, 0, Math.PI * 2);
        ctx.strokeStyle = this.isSprinting
          ? "rgba(251, 191, 36, 0.28)"
          : "rgba(148, 163, 184, 0.14)";
        ctx.lineWidth = this.isSprinting ? 2 : 1;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.restore();
      }

      // Drop shadow
      ctx.beginPath();
      ctx.ellipse(0, 6, this.radius * 0.95, this.radius * 0.7, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
      ctx.fill();

      // Rotate toward facing direction
      ctx.rotate(this.angle);

      const scale = this.isSneaking ? 0.9 : 1.0;
      ctx.scale(scale, scale);

      // Subtle shoulder bob
      const swing = this.isMoving ? Math.sin(this.bobPhase) * 3 : 0;

      // Arms / hands
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(4 + swing, -12, 5, 0, Math.PI * 2);
      ctx.arc(4 - swing, 12, 5, 0, Math.PI * 2);
      ctx.fill();

      // Cloak / torso
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 15, 0, 0, Math.PI * 2);
      ctx.fillStyle = this.isSneaking ? "#0f766e" : "#1e3a8a";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = this.isSneaking ? "#5eead4" : "#93c5fd";
      ctx.stroke();

      // Thief hood / head
      ctx.beginPath();
      ctx.arc(2, 0, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = "#0f172a";
      ctx.fill();
      ctx.strokeStyle = "#f0c850";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Subtle goggles glint facing forward
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(8.5, -3.2, 2.2, 0, Math.PI * 2);
      ctx.arc(8.5, 3.2, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  window.MuseumHeist.Player = Player;
})();
