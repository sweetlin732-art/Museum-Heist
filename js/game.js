(function () {
  window.MuseumHeist = window.MuseumHeist || {};

  const {
    dist,
    normalizeAngle,
    circleIntersectsRect,
    circleIntersectsSegment,
    resolveCircleWalls,
    raycastToWalls,
    canSeeTarget,
  } = window.MuseumHeist.Collision;

  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;

  class Game {
    constructor(canvas, ui, audio) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.ui = ui;
      this.audio = audio;

      this.levels = window.MuseumHeist.LEVELS;
      this.levelIndex = 0;
      this.state = "menu";

      this.score = 0;
      this.levelStartScore = 0;
      this.levelTime = 0;
      this.totalTime = 0;
      this.alertMeter = 0;
      this.elapsed = 0;

      this.input = {
        up: false,
        down: false,
        left: false,
        right: false,
        sprint: false,
        sneak: false,
        interact: false,
      };

      this.player = new window.MuseumHeist.Player(100, 600);
      this.walls = [];
      this.carpets = [];
      this.exit = null;
      this.exitUnlocked = false;
      this.loot = [];
      this.consoles = [];
      this.lasers = [];
      this.disabledGroups = new Set();
      this.cameras = [];
      this.guards = [];
      this.particles = [];
      this.toast = { text: "", timer: 0 };

      this.rafId = null;
      this.lastTimestamp = 0;
      this.floorPattern = this._createFloorPattern();

      this.loadLevel(0, false);
      this.ui.setState("menu");
    }

    _createFloorPattern() {
      const off = document.createElement("canvas");
      off.width = 64;
      off.height = 64;
      const octx = off.getContext("2d");

      octx.fillStyle = "#161b26";
      octx.fillRect(0, 0, 64, 64);

      octx.fillStyle = "#1b2130";
      octx.fillRect(0, 0, 32, 32);
      octx.fillRect(32, 32, 32, 32);

      octx.strokeStyle = "rgba(255, 255, 255, 0.035)";
      octx.lineWidth = 1;
      octx.strokeRect(0.5, 0.5, 31, 31);
      octx.strokeRect(32.5, 0.5, 31, 31);
      octx.strokeRect(0.5, 32.5, 31, 31);
      octx.strokeRect(32.5, 32.5, 31, 31);

      return this.ctx.createPattern(off, "repeat");
    }

    start() {
      this.lastTimestamp = performance.now();
      const loop = (ts) => {
        const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTimestamp) / 1000));
        this.lastTimestamp = ts;
        this.update(dt);
        this.render();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    startNewGame() {
      this.audio.unlock();
      this.score = 0;
      this.totalTime = 0;
      this.levelIndex = 0;
      this.loadLevel(0, true);
      this.state = "playing";
      this.ui.setState("playing");
      this._showToast("Collect all artifacts & reach the exit");
    }

    restartLevel() {
      this.audio.unlock();
      this.score = this.levelStartScore;
      this.loadLevel(this.levelIndex, true);
      this.state = "playing";
      this.ui.setState("playing");
      this._showToast("Floor reset");
    }

    nextLevel() {
      this.audio.unlock();
      if (this.levelIndex + 1 < this.levels.length) {
        this.levelIndex += 1;
        this.loadLevel(this.levelIndex, true);
        this.state = "playing";
        this.ui.setState("playing");
        this._showToast(this.levels[this.levelIndex].name);
      } else {
        this.state = "victory";
        this.ui.setVictory(this.score, this.totalTime);
        this.ui.setState("victory");
      }
    }

    goToMenu() {
      this.state = "menu";
      this.ui.setState("menu");
    }

    togglePause() {
      if (this.state === "playing") {
        this.state = "paused";
        this.ui.setState("paused");
      } else if (this.state === "paused") {
        this.state = "playing";
        this.ui.setState("playing");
      }
    }

    loadLevel(index, resetScoreCheckpoint) {
      const def = this.levels[index];
      if (resetScoreCheckpoint) {
        this.levelStartScore = this.score;
      }

      this.walls = def.walls.map((w) => ({ ...w }));
      this.carpets = def.carpets.map((c) => ({ ...c }));
      this.exit = { ...def.exit };
      this.exitUnlocked = false;

      this.loot = def.loot.map((l) => ({ ...l, collected: false }));
      this.consoles = def.consoles.map((c) => ({ ...c, used: false }));
      this.lasers = def.lasers.map((l) => ({ ...l, active: true }));
      this.disabledGroups = new Set();

      this.cameras = def.cameras.map((cam) => ({
        ...cam,
        angle: cam.baseAngle,
        suspicion: 0,
      }));

      this.guards = def.guards.map((g) => ({
        x: g.x,
        y: g.y,
        angle: g.angle,
        speed: g.speed,
        viewRange: g.viewRange,
        fov: g.fov,
        radius: 16,
        waypoints: g.waypoints.map((p) => ({ ...p })),
        wpIndex: 0,
        state: "patrol", // patrol | suspicious | alert
        waitTimer: 0,
        alertTimer: 0,
        lastSeenX: g.x,
        lastSeenY: g.y,
      }));

      this.player.reset(def.playerStart.x, def.playerStart.y);
      this.alertMeter = 0;
      this.levelTime = 0;
      this.particles = [];
    }

    _showToast(text, duration = 2.6) {
      this.toast.text = text;
      this.toast.timer = duration;
    }

    _spawnParticles(x, y, color, count = 14) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 45 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          size: 2 + Math.random() * 3.5,
          color,
        });
      }
    }

    _triggerCaught(reason) {
      if (this.state !== "playing") return;
      this.state = "caught";
      this.audio.playCaught();
      this._spawnParticles(this.player.x, this.player.y, "#ef4444", 24);
      this.ui.setCaughtReason(reason);
      this.ui.setState("caught");
    }

    update(dt) {
      this.elapsed += dt;

      // Update particles even on caught screen for visual polish
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      if (this.toast.timer > 0) {
        this.toast.timer = Math.max(0, this.toast.timer - dt);
      }

      if (this.state !== "playing") {
        // Gentle idle sweep on menu background
        if (this.state === "menu") {
          this._updateLasers(dt);
          this._updateCameras(dt, false);
        }
        return;
      }

      this.levelTime += dt;
      this.totalTime += dt;

      this.player.update(dt, this.input, this.walls, this.audio);

      // Interact with nearby console
      if (this.input.interact) {
        this.input.interact = false;
        this._tryUseConsole();
      }

      // Collect loot
      let collectedCount = 0;
      for (let i = 0; i < this.loot.length; i++) {
        const item = this.loot[i];
        if (item.collected) {
          collectedCount += 1;
          continue;
        }
        if (dist(this.player.x, this.player.y, item.x, item.y) <= this.player.radius + 18) {
          item.collected = true;
          collectedCount += 1;
          this.score += item.value;
          this.audio.playLoot();
          this._spawnParticles(item.x, item.y, item.color, 18);
          this._showToast(`Acquired: ${item.name} (+${item.value})`);
        }
      }

      // Unlock exit when all loot collected
      if (!this.exitUnlocked && collectedCount === this.loot.length) {
        this.exitUnlocked = true;
        this.audio.playDoorUnlock();
        this._spawnParticles(
          this.exit.x + this.exit.w / 2,
          this.exit.y + this.exit.h / 2,
          "#34d399",
          20
        );
        this._showToast("Exit vault unlocked! Make your escape!");
      }

      // Check exit reached
      if (
        this.exitUnlocked &&
        circleIntersectsRect(this.player.x, this.player.y, this.player.radius, this.exit)
      ) {
        const bonus = Math.max(200, Math.round(1200 - this.levelTime * 15));
        this.score += bonus;
        this.audio.playLevelComplete();
        if (this.levelIndex + 1 >= this.levels.length) {
          this.state = "victory";
          this.ui.setVictory(this.score, this.totalTime);
          this.ui.setState("victory");
        } else {
          this.state = "levelComplete";
          this.ui.setLevelComplete(this.levels[this.levelIndex].name, bonus, this.score);
          this.ui.setState("levelComplete");
        }
        return;
      }

      this._updateLasers(dt);
      const anyCameraSaw = this._updateCameras(dt, true);
      const anyGuardSaw = this._updateGuards(dt);

      // Update global alert meter
      if (anyGuardSaw || anyCameraSaw) {
        const rate = this.player.isSneaking ? 38 : 64;
        this.alertMeter = Math.min(100, this.alertMeter + rate * dt);
      } else {
        this.alertMeter = Math.max(0, this.alertMeter - 26 * dt);
      }

      if (this.alertMeter >= 100) {
        this._triggerCaught(
          anyCameraSaw
            ? "A security camera locked onto your position and sounded the alarm."
            : "A patrolling guard spotted you and locked down the gallery."
        );
        return;
      }

      this.ui.updateHUD({
        levelIndex: this.levelIndex,
        totalLevels: this.levels.length,
        floorName: this.levels[this.levelIndex].name,
        collected: collectedCount,
        totalLoot: this.loot.length,
        score: this.score,
        alert: this.alertMeter,
        stamina: this.player.stamina,
      });
    }

    _tryUseConsole() {
      for (let i = 0; i < this.consoles.length; i++) {
        const con = this.consoles[i];
        if (con.used) continue;
        if (dist(this.player.x, this.player.y, con.x, con.y) <= 46) {
          con.used = true;
          this.disabledGroups.add(con.targetGroup);
          this.score += 250;
          this.audio.playConsole();
          this._spawnParticles(con.x, con.y, "#38bdf8", 16);
          this._showToast("Laser grid disabled! (+250)");
          return;
        }
      }
    }

    _updateLasers() {
      for (let i = 0; i < this.lasers.length; i++) {
        const laser = this.lasers[i];
        if (this.disabledGroups.has(laser.group)) {
          laser.active = false;
          continue;
        }
        const cycle = ((this.elapsed + laser.phase) % laser.period) / laser.period;
        laser.active = cycle < laser.activeRatio;

        if (
          this.state === "playing" &&
          laser.active &&
          circleIntersectsSegment(
            this.player.x,
            this.player.y,
            this.player.radius - 3,
            laser.x1,
            laser.y1,
            laser.x2,
            laser.y2
          )
        ) {
          this._triggerCaught("You tripped a security laser beam and triggered the vault alarm.");
          return;
        }
      }
    }

    _updateCameras(dt, checkPlayer) {
      let spotted = false;
      for (let i = 0; i < this.cameras.length; i++) {
        const cam = this.cameras[i];
        cam.angle = cam.baseAngle + Math.sin(this.elapsed * cam.speed) * cam.sweep;
        if (checkPlayer && canSeeTarget(cam, this.player, this.walls)) {
          cam.suspicion = Math.min(1, cam.suspicion + dt * 2.5);
          spotted = true;
        } else {
          cam.suspicion = Math.max(0, cam.suspicion - dt * 1.2);
        }
      }
      return spotted;
    }

    _updateGuards(dt) {
      let anySaw = false;

      for (let i = 0; i < this.guards.length; i++) {
        const g = this.guards[i];
        const seesPlayer = canSeeTarget(g, this.player, this.walls);
        const hearsPlayer =
          this.player.noiseRadius > 60 &&
          dist(g.x, g.y, this.player.x, this.player.y) < this.player.noiseRadius * 0.9;

        if (seesPlayer) {
          anySaw = true;
          if (g.state !== "alert") {
            this.audio.playAlert();
          }
          g.state = "alert";
          g.lastSeenX = this.player.x;
          g.lastSeenY = this.player.y;
          g.alertTimer = 2.6;
        } else if (hearsPlayer && g.state === "patrol") {
          g.state = "suspicious";
          g.lastSeenX = this.player.x;
          g.lastSeenY = this.player.y;
          g.alertTimer = 1.8;
        }

        // Physical capture
        if (dist(g.x, g.y, this.player.x, this.player.y) <= g.radius + this.player.radius - 2) {
          this._triggerCaught("You bumped right into a museum guard.");
          return true;
        }

        let targetX = g.x;
        let targetY = g.y;
        let moveSpeed = g.speed;

        if (g.state === "alert") {
          targetX = g.lastSeenX;
          targetY = g.lastSeenY;
          moveSpeed = g.speed * 1.38;
          g.alertTimer -= dt;
          if (dist(g.x, g.y, targetX, targetY) < 12 || g.alertTimer <= 0) {
            g.state = "patrol";
          }
        } else if (g.state === "suspicious") {
          targetX = g.lastSeenX;
          targetY = g.lastSeenY;
          moveSpeed = g.speed * 0.95;
          g.alertTimer -= dt;
          if (dist(g.x, g.y, targetX, targetY) < 16 || g.alertTimer <= 0) {
            g.state = "patrol";
          }
        } else {
          const wp = g.waypoints[g.wpIndex];
          targetX = wp.x;
          targetY = wp.y;
          if (dist(g.x, g.y, wp.x, wp.y) < 10) {
            g.waitTimer += dt;
            if (g.waitTimer >= 0.45) {
              g.waitTimer = 0;
              g.wpIndex = (g.wpIndex + 1) % g.waypoints.length;
            }
            continue;
          }
        }

        const desiredAngle = Math.atan2(targetY - g.y, targetX - g.x);
        const diff = normalizeAngle(desiredAngle - g.angle);
        const turnRate = g.state === "alert" ? 7.5 : 4.2;
        g.angle += Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));

        g.x += Math.cos(desiredAngle) * moveSpeed * dt;
        g.y += Math.sin(desiredAngle) * moveSpeed * dt;
        resolveCircleWalls(g, this.walls);
      }

      return anySaw;
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Floor
      ctx.fillStyle = this.floorPattern || "#161b26";
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Carpets
      for (let i = 0; i < this.carpets.length; i++) {
        const c = this.carpets[i];
        ctx.fillStyle = c.color;
        ctx.fillRect(c.x, c.y, c.w, c.h);
        ctx.strokeStyle = "rgba(240, 200, 80, 0.35)";
        ctx.lineWidth = 3;
        ctx.strokeRect(c.x + 6, c.y + 6, c.w - 12, c.h - 12);
      }

      // Exit vault zone
      this._drawExit(ctx);

      // Vision cones (drawn underneath walls/characters for crisp look)
      for (let i = 0; i < this.cameras.length; i++) {
        const cam = this.cameras[i];
        const color =
          cam.suspicion > 0.1
            ? "rgba(239, 68, 68, 0.28)"
            : "rgba(56, 189, 248, 0.16)";
        this._drawVisionCone(ctx, cam, color);
      }

      for (let i = 0; i < this.guards.length; i++) {
        const g = this.guards[i];
        const color =
          g.state === "alert"
            ? "rgba(239, 68, 68, 0.3)"
            : g.state === "suspicious"
              ? "rgba(245, 158, 11, 0.24)"
              : "rgba(250, 204, 21, 0.15)";
        this._drawVisionCone(ctx, g, color);
      }

      // Lasers
      this._drawLasers(ctx);

      // Consoles
      this._drawConsoles(ctx);

      // Loot artifacts
      this._drawLoot(ctx);

      // Walls with soft shadow & gold trim
      this._drawWalls(ctx);

      // Guards & cameras
      this._drawGuards(ctx);
      this._drawCameras(ctx);

      // Player
      this.player.draw(ctx);

      // Particles
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // In-canvas toast message
      if (this.state === "playing" && this.toast.timer > 0) {
        const alpha = Math.min(1, this.toast.timer);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = "600 14px 'Segoe UI', system-ui, sans-serif";
        const textWidth = ctx.measureText(this.toast.text).width;
        const bx = (LOGICAL_WIDTH - textWidth) / 2 - 18;
        const by = 84;
        ctx.fillStyle = "rgba(10, 14, 22, 0.85)";
        ctx.strokeStyle = "rgba(240, 200, 80, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, textWidth + 36, 32, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(this.toast.text, LOGICAL_WIDTH / 2, by + 16);
        ctx.restore();
      }
    }

    _drawVisionCone(ctx, entity, fillStyle) {
      const rays = 26;
      const start = entity.angle - entity.fov * 0.5;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(entity.x, entity.y);
      for (let i = 0; i <= rays; i++) {
        const a = start + (entity.fov * i) / rays;
        const hit = raycastToWalls(entity.x, entity.y, a, entity.viewRange, this.walls);
        ctx.lineTo(hit.x, hit.y);
      }
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
      ctx.restore();
    }

    _drawWalls(ctx) {
      for (let i = 0; i < this.walls.length; i++) {
        const w = this.walls[i];
        ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
        ctx.fillRect(w.x + 4, w.y + 6, w.w, w.h);

        ctx.fillStyle = "#262f40";
        ctx.fillRect(w.x, w.y, w.w, w.h);

        ctx.strokeStyle = "#3f4c63";
        ctx.lineWidth = 2;
        ctx.strokeRect(w.x + 1, w.y + 1, w.w - 2, w.h - 2);
      }
    }

    _drawExit(ctx) {
      const e = this.exit;
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 4);
      ctx.save();
      ctx.fillStyle = this.exitUnlocked
        ? `rgba(52, 211, 153, ${0.18 + pulse * 0.14})`
        : "rgba(100, 116, 139, 0.14)";
      ctx.fillRect(e.x, e.y, e.w, e.h);
      ctx.strokeStyle = this.exitUnlocked ? "#34d399" : "#64748b";
      ctx.lineWidth = 2.5;
      ctx.setLineDash(this.exitUnlocked ? [] : [6, 5]);
      ctx.strokeRect(e.x, e.y, e.w, e.h);

      ctx.setLineDash([]);
      ctx.font = "800 11px 'Segoe UI', system-ui, sans-serif";
      ctx.fillStyle = this.exitUnlocked ? "#6ee7b7" : "#94a3b8";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.exitUnlocked ? "EXIT OPEN" : "LOCKED", e.x + e.w / 2, e.y + e.h / 2);
      ctx.restore();
    }

    _drawLoot(ctx) {
      for (let i = 0; i < this.loot.length; i++) {
        const item = this.loot[i];
        if (item.collected) continue;

        const bob = Math.sin(this.elapsed * 3.5 + i) * 3;
        ctx.save();
        ctx.translate(item.x, item.y);

        // Pedestal
        ctx.fillStyle = "#334155";
        ctx.fillRect(-18, -18, 36, 36);
        ctx.strokeStyle = "rgba(240, 200, 80, 0.5)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-18, -18, 36, 36);

        // Glow
        ctx.beginPath();
        ctx.arc(0, bob, 16, 0, Math.PI * 2);
        ctx.fillStyle = `${item.color}33`;
        ctx.fill();

        // Diamond gem shape
        ctx.translate(0, bob);
        ctx.beginPath();
        ctx.moveTo(0, -11);
        ctx.lineTo(10, 0);
        ctx.lineTo(0, 11);
        ctx.lineTo(-10, 0);
        ctx.closePath();
        ctx.fillStyle = item.color;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.restore();
      }
    }

    _drawConsoles(ctx) {
      for (let i = 0; i < this.consoles.length; i++) {
        const con = this.consoles[i];
        ctx.save();
        ctx.translate(con.x, con.y);
        ctx.fillStyle = con.used ? "#1e293b" : "#0f172a";
        ctx.strokeStyle = con.used ? "#475569" : "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-16, -12, 32, 24, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = con.used ? "#64748b" : "#38bdf8";
        ctx.fillRect(-10, -6, 20, 8);

        if (!con.used && dist(this.player.x, this.player.y, con.x, con.y) <= 58) {
          ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
          ctx.fillStyle = "#e0f2fe";
          ctx.textAlign = "center";
          ctx.fillText("[E] " + con.label, 0, -20);
        }
        ctx.restore();
      }
    }

    _drawLasers(ctx) {
      for (let i = 0; i < this.lasers.length; i++) {
        const l = this.lasers[i];
        ctx.save();
        // Emitters
        ctx.fillStyle = "#475569";
        ctx.beginPath();
        ctx.arc(l.x1, l.y1, 5, 0, Math.PI * 2);
        ctx.arc(l.x2, l.y2, 5, 0, Math.PI * 2);
        ctx.fill();

        if (l.active) {
          ctx.strokeStyle = "rgba(239, 68, 68, 0.35)";
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();

          ctx.strokeStyle = "#ff4d4f";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(l.x1, l.y1);
          ctx.lineTo(l.x2, l.y2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawCameras(ctx) {
      for (let i = 0; i < this.cameras.length; i++) {
        const cam = this.cameras[i];
        ctx.save();
        ctx.translate(cam.x, cam.y);
        ctx.rotate(cam.angle);
        ctx.fillStyle = "#334155";
        ctx.strokeStyle = cam.suspicion > 0.1 ? "#ef4444" : "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-8, -7, 18, 14, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = cam.suspicion > 0.1 ? "#ef4444" : "#38bdf8";
        ctx.beginPath();
        ctx.arc(8, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawGuards(ctx) {
      for (let i = 0; i < this.guards.length; i++) {
        const g = this.guards[i];
        ctx.save();
        ctx.translate(g.x, g.y);

        // Shadow
        ctx.beginPath();
        ctx.ellipse(0, 6, g.radius, g.radius * 0.72, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
        ctx.fill();

        ctx.rotate(g.angle);

        // Torso
        ctx.fillStyle = g.state === "alert" ? "#991b1b" : "#374151";
        ctx.strokeStyle = g.state === "alert" ? "#fca5a5" : "#f59e0b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Cap / head
        ctx.fillStyle = "#111827";
        ctx.beginPath();
        ctx.arc(2, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();

        // Flashlight
        ctx.fillStyle = "#e5e7eb";
        ctx.fillRect(10, 6, 9, 4);

        ctx.restore();

        // Alert icon above guard
        if (g.state === "alert" || g.state === "suspicious") {
          ctx.save();
          ctx.font = "900 18px 'Segoe UI', system-ui, sans-serif";
          ctx.fillStyle = g.state === "alert" ? "#ef4444" : "#fbbf24";
          ctx.textAlign = "center";
          ctx.fillText(g.state === "alert" ? "!" : "?", g.x, g.y - 24);
          ctx.restore();
        }
      }
    }
  }

  window.MuseumHeist.Game = Game;
})();
