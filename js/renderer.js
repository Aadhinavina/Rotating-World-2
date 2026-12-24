/**
 * Handles HTML5 Canvas sizing, DPI scaling, background, and level rendering.
 */
class Renderer {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.config = config;

    this.logicalWidth = config.CANVAS.WIDTH;
    this.logicalHeight = config.CANVAS.HEIGHT;
    this.dpr = 1;

    // Pre-generate deterministic background stars for atmosphere
    this.stars = this._createStarfield(90);

    this.resize();
  }

  /**
   * Generates a fixed starfield so the background looks rich without jitter.
   */
  _createStarfield(count) {
    const stars = [];
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      stars.push({
        x: rand() * this.logicalWidth,
        y: rand() * this.logicalHeight,
        radius: 0.7 + rand() * 1.6,
        alpha: 0.25 + rand() * 0.55,
        twinkleSpeed: 0.8 + rand() * 1.8,
        phase: rand() * Math.PI * 2,
      });
    }
    return stars;
  }

  /**
   * Scales the canvas backing store for sharp rendering on high-DPI screens
   * while maintaining the logical aspect ratio inside the viewport.
   */
  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.logicalWidth * this.dpr);
    this.canvas.height = Math.round(this.logicalHeight * this.dpr);

    // Compute CSS display size preserving aspect ratio with container padding & nav bar
    const paddingX = 32;
    const paddingY = 88;
    const availableWidth = Math.max(320, window.innerWidth - paddingX);
    const availableHeight = Math.max(180, window.innerHeight - paddingY);
    const aspect = this.logicalWidth / this.logicalHeight;

    let displayWidth = availableWidth;
    let displayHeight = displayWidth / aspect;

    if (displayHeight > availableHeight) {
      displayHeight = availableHeight;
      displayWidth = displayHeight * aspect;
    }

    this.canvas.style.width = `${Math.floor(displayWidth)}px`;
    this.canvas.style.height = `${Math.floor(displayHeight)}px`;

    // Reset transform to logical coordinate space
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Draws the layered atmospheric background behind the rotating arena.
   */
  drawBackground(elapsedTime) {
    const { ctx, logicalWidth, logicalHeight, config } = this;

    // Deep space / twilight radial gradient
    const grad = ctx.createRadialGradient(
      logicalWidth / 2,
      logicalHeight / 2,
      40,
      logicalWidth / 2,
      logicalHeight / 2,
      logicalWidth * 0.65
    );
    grad.addColorStop(0, config.COLORS.BACKGROUND_MID);
    grad.addColorStop(1, config.COLORS.BACKGROUND);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);

    // Subtle twinkling stars
    ctx.save();
    for (const star of this.stars) {
      const twinkle = 0.7 + 0.3 * Math.sin(elapsedTime * star.twinkleSpeed + star.phase);
      ctx.fillStyle = `rgba(215, 232, 255, ${(star.alpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtle concentric rotation guide ring
    ctx.save();
    ctx.strokeStyle = config.COLORS.ACCENT_SOFT;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(logicalWidth / 2, logicalHeight / 2, 238, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Draws a subtle reference grid inside the arena.
   */
  drawArenaGrid(halfSize, spacing = 36) {
    const { ctx, config } = this;
    ctx.save();
    ctx.strokeStyle = config.COLORS.GRID_LINE;
    ctx.lineWidth = 1;

    ctx.beginPath();
    for (let x = -halfSize; x <= halfSize; x += spacing) {
      ctx.moveTo(x, -halfSize);
      ctx.lineTo(x, halfSize);
    }
    for (let y = -halfSize; y <= halfSize; y += spacing) {
      ctx.moveTo(-halfSize, y);
      ctx.lineTo(halfSize, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Executes a draw callback inside a rotated world transform centered on pivot.
   */
  withWorldTransform(angleRad, pivot, drawCallback) {
    const { ctx, logicalWidth, logicalHeight } = this;
    ctx.save();
    ctx.translate(logicalWidth / 2, logicalHeight / 2);
    ctx.rotate(angleRad);
    if (pivot) {
      ctx.translate(-pivot.x, -pivot.y);
    }
    drawCallback(ctx);
    ctx.restore();
  }

  /**
   * Renders the single-screen level geometry (arena, ground, walls, platforms, obstacles).
   */
  drawLevel(level, elapsedTime) {
    const { ctx, config } = this;
    const h = level.halfSize;

    // Inner arena backdrop
    ctx.fillStyle = config.COLORS.ARENA_BG;
    ctx.fillRect(-h, -h, h * 2, h * 2);

    if (config.DEBUG.SHOW_GRID) {
      this.drawArenaGrid(h);
    }

    // In-world guided hints (for starter levels)
    if (level.hints && level.hints.length > 0) {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillStyle = "rgba(230, 237, 243, 0.55)";
      for (const hint of level.hints) {
        ctx.fillText(hint.text, hint.x, hint.y);
      }
      ctx.restore();
    }

    // Spawn marker pad
    ctx.save();
    ctx.strokeStyle = config.COLORS.SPAWN;
    ctx.lineWidth = 2;
    ctx.fillStyle = "rgba(79, 209, 197, 0.14)";
    ctx.beginPath();
    ctx.roundRect(level.spawn.x - 16, h - 8, 32, 8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Animated goal portal
    const pulse = 1 + 0.08 * Math.sin(elapsedTime * 3.2);
    ctx.save();
    ctx.translate(level.goal.x, level.goal.y);
    ctx.fillStyle = "rgba(246, 224, 94, 0.18)";
    ctx.beginPath();
    ctx.arc(0, 0, level.goal.radius * 1.45 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = config.COLORS.GOAL;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, level.goal.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = config.COLORS.GOAL;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Internal platforms (horizontal, vertical, and switch-linked)
    for (const plat of level.platforms) {
      const active = level.isPlatformActive(plat);

      if (!active) {
        // Ghosted outline for locked switch-activated platform
        ctx.save();
        ctx.strokeStyle = "rgba(79, 209, 197, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 5]);
        ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
        ctx.restore();
        continue;
      }

      // Subtle drop shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
      ctx.fillRect(plat.x + 2, plat.y + 4, plat.w, plat.h);

      // Platform body
      ctx.fillStyle = plat.requiresSwitch ? "#1f5f6b" : config.COLORS.PLATFORM;
      ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

      // Orientation-aware highlight strip
      ctx.fillStyle = plat.requiresSwitch ? config.COLORS.ACCENT : config.COLORS.PLATFORM_TOP;
      if (plat.h > plat.w) {
        ctx.fillRect(plat.x, plat.y, 3, plat.h);
      } else {
        ctx.fillRect(plat.x, plat.y, plat.w, 3);
      }

      // Crisp border
      ctx.strokeStyle = plat.requiresSwitch ? config.COLORS.ACCENT : config.COLORS.WALL_BORDER;
      ctx.lineWidth = 1;
      ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
    }

    // Environmental switches and connecting link lines
    for (const sw of level.switches) {
      const target = level.platforms.find((p) => p.id === sw.targetId);
      if (target) {
        ctx.save();
        ctx.strokeStyle = sw.activated ? "rgba(79, 209, 197, 0.65)" : "rgba(79, 209, 197, 0.22)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y);
        ctx.lineTo(target.x + target.w / 2, target.y + target.h / 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(sw.x, sw.y);
      ctx.fillStyle = sw.activated ? "rgba(79, 209, 197, 0.35)" : "rgba(79, 209, 197, 0.12)";
      ctx.beginPath();
      ctx.arc(0, 0, sw.radius * 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = sw.activated ? config.COLORS.ACCENT : "#90cdf4";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, sw.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = sw.activated ? config.COLORS.ACCENT : "#2a4365";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Obstacles (spike strips)
    for (const obs of level.obstacles) {
      this.drawSpikeStrip(obs);
    }

    // Moving hazard blocks and their patrol tracks
    for (const m of level.movingObstacles) {
      ctx.save();
      ctx.strokeStyle = "rgba(245, 101, 101, 0.25)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(m.startX, m.startY);
      ctx.lineTo(m.endX, m.endY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = config.COLORS.OBSTACLE;
      ctx.strokeStyle = config.COLORS.OBSTACLE_DARK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(m.x, m.y, m.w, m.h, 4);
      ctx.fill();
      ctx.stroke();

      // Inner hazard diamond
      ctx.fillStyle = "#fff5f5";
      ctx.beginPath();
      ctx.arc(m.x + m.w / 2, m.y + m.h / 2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Outer boundary walls
    for (const wall of level.walls) {
      ctx.fillStyle = config.COLORS.WALL;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeStyle = config.COLORS.WALL_BORDER;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
    }

    // Primary ground floor
    const g = level.ground;
    ctx.fillStyle = config.COLORS.GROUND;
    ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.fillStyle = config.COLORS.GROUND_TOP;
    ctx.fillRect(g.x, g.y, g.w, 3);
    ctx.strokeStyle = config.COLORS.WALL_BORDER;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(g.x, g.y, g.w, g.h);
  }

  /**
   * Draws a strip of triangular spikes facing up, down, left, or right.
   */
  drawSpikeStrip(obs) {
    const { ctx, config } = this;
    const isHorizontal = obs.direction === "up" || obs.direction === "down";
    const span = isHorizontal ? obs.w : obs.h;
    const spikeSize = 12;
    const count = Math.max(1, Math.floor(span / spikeSize));
    const step = span / count;

    ctx.save();
    ctx.fillStyle = config.COLORS.OBSTACLE;
    ctx.strokeStyle = config.COLORS.OBSTACLE_DARK;
    ctx.lineWidth = 1;

    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      if (obs.direction === "up") {
        const x = obs.x + i * step;
        ctx.moveTo(x, obs.y + obs.h);
        ctx.lineTo(x + step / 2, obs.y);
        ctx.lineTo(x + step, obs.y + obs.h);
      } else if (obs.direction === "down") {
        const x = obs.x + i * step;
        ctx.moveTo(x, obs.y);
        ctx.lineTo(x + step / 2, obs.y + obs.h);
        ctx.lineTo(x + step, obs.y);
      } else if (obs.direction === "left") {
        const y = obs.y + i * step;
        ctx.moveTo(obs.x + obs.w, y);
        ctx.lineTo(obs.x, y + step / 2);
        ctx.lineTo(obs.x + obs.w, y + step);
      } else {
        const y = obs.y + i * step;
        ctx.moveTo(obs.x, y);
        ctx.lineTo(obs.x + obs.w, y + step / 2);
        ctx.lineTo(obs.x, y + step);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Draws the player character upright relative to current world rotation.
   */
  drawPlayer(player, worldAngle = 0) {
    const { ctx, config } = this;
    const cx = player.x + player.w / 2;
    const cy = player.y + player.h / 2;

    // Idle breathing / run bob
    let bobY = 0;
    let tilt = 0;
    let legSwing = 0;

    if (player.animState === "idle") {
      bobY = Math.sin(player.animTime * 4) * 1.2;
    } else if (player.animState === "run") {
      bobY = Math.abs(Math.sin(player.animTime * 14)) * -2.5;
      tilt = player.facing * 0.08;
      legSwing = Math.sin(player.animTime * 16) * 4;
    } else if (player.animState === "jump") {
      tilt = player.facing * 0.05;
    } else if (player.animState === "fall") {
      tilt = -player.facing * 0.04;
    }

    ctx.save();
    ctx.translate(cx, cy);
    // Keep character visually upright relative to gravity/screen
    ctx.rotate(-worldAngle + tilt);
    ctx.scale(player.scaleX, player.scaleY);
    ctx.translate(0, player.h / 2);

    // Subtle feet/legs
    ctx.fillStyle = config.COLORS.PLAYER_OUTLINE;
    ctx.beginPath();
    ctx.roundRect(-7 + legSwing * 0.5, -5, 5, 5, 2);
    ctx.roundRect(2 - legSwing * 0.5, -5, 5, 5, 2);
    ctx.fill();

    // Main rounded body
    const bodyW = player.w;
    const bodyH = player.h - 4;
    ctx.fillStyle = config.COLORS.PLAYER_BODY;
    ctx.strokeStyle = config.COLORS.PLAYER_OUTLINE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-bodyW / 2, -bodyH - 2 + bobY, bodyW, bodyH, 6);
    ctx.fill();
    ctx.stroke();

    // Expressive eyes facing movement direction
    const eyeOffsetX = player.facing * 3.5;
    const eyeY = -bodyH + 7 + bobY;
    ctx.fillStyle = config.COLORS.PLAYER_EYE;
    ctx.beginPath();
    ctx.arc(eyeOffsetX - 3.5, eyeY, 2.2, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX + 3.5, eyeY, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Renders the full frame based on current game state, level, and player.
   */
  renderFrame(state, level, player) {
    this.drawBackground(state.elapsedTime);

    this.withWorldTransform(state.worldAngle, state.pivot, () => {
      this.drawLevel(level, state.elapsedTime);
      if (player) {
        this.drawPlayer(player, state.worldAngle);
      }
    });

    this.drawHud(state, player);
    this.drawRotationEnergyHud(state);

    if (state.mode === "dead") {
      this.drawOverlay("HAZARD HIT", `Lives left: ${state.lives}  —  Recovering... (-50 pts)`, "rgba(155, 44, 44, 0.42)");
    } else if (state.mode === "gameover") {
      this.drawOverlay(
        "GAME OVER",
        `Score: ${state.score}  |  Time: ${this._formatTime(state.runTime)}  —  Press Enter / R to Retry Level`,
        "rgba(24, 10, 14, 0.82)"
      );
    } else if (state.mode === "won") {
      this.drawOverlay(
        `LEVEL ${state.levelNumber} COMPLETE!`,
        `Score: ${state.score}  |  Time: ${this._formatTime(state.runTime)}  |  Deaths: ${state.deaths}  —  Press Enter / R to Continue`,
        "rgba(15, 23, 42, 0.72)"
      );
    } else if (state.mode === "all_won") {
      this.drawOverlay(
        "ALL LEVELS COMPLETE!",
        `Final Score: ${state.score}  |  Total Time: ${this._formatTime(state.runTime)}  |  Deaths: ${state.deaths}  —  Press Enter / R to Play Again`,
        "rgba(15, 23, 42, 0.78)"
      );
    }
  }

  /**
   * Draws the rotation energy counter and pip bar in the top-right corner.
   */
  drawRotationEnergyHud(state) {
    const { ctx, logicalWidth, config } = this;
    const total = state.maxRotations || 0;
    const remaining = state.rotationsRemaining || 0;
    if (total <= 0) return;

    const pipW = 14;
    const pipH = 10;
    const gap = 4;
    const barW = total * pipW + (total - 1) * gap;
    const startX = logicalWidth - barW - 18;
    const startY = 30;

    ctx.save();
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = remaining > 0 ? config.COLORS.ACCENT : config.COLORS.OBSTACLE;
    ctx.fillText(
      remaining > 0
        ? `ROTATION ENERGY: ${remaining}/${total}`
        : `ENERGY EMPTY — PRESS R`,
      logicalWidth - 18,
      12
    );

    for (let i = 0; i < total; i++) {
      const x = startX + i * (pipW + gap);
      ctx.fillStyle =
        i < remaining ? config.COLORS.ACCENT : "rgba(139, 148, 158, 0.2)";
      ctx.strokeStyle =
        i < remaining ? "#81e6d9" : "rgba(139, 148, 158, 0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(x, startY, pipW, pipH, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Draws a centered status overlay banner for death recovery or victory.
   */
  drawOverlay(title, subtitle, bgColor) {
    const { ctx, logicalWidth, logicalHeight, config } = this;
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = config.COLORS.TEXT_PRIMARY;
    ctx.font = "700 32px system-ui, -apple-system, sans-serif";
    ctx.fillText(title, logicalWidth / 2, logicalHeight / 2 - 14);

    ctx.fillStyle = config.COLORS.TEXT_PRIMARY;
    ctx.font = "400 15px system-ui, -apple-system, sans-serif";
    ctx.fillText(subtitle, logicalWidth / 2, logicalHeight / 2 + 22);
    ctx.restore();
  }

  /**
   * Formats elapsed seconds as MM:SS.d for the HUD timer.
   */
  _formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const tenths = Math.floor((seconds % 1) * 10);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
  }

  /**
   * Draws the main HUD: level, score, timer, and player status.
   */
  drawHud(state, player) {
    const { ctx, logicalWidth, config } = this;

    // Top-left: Level, Score & Player Status
    let status = "ALIVE";
    if (state.mode === "dead") status = "DEAD";
    else if (state.mode === "won" || state.mode === "all_won") status = "CLEAR";
    else if (player && !player.grounded) status = player.vy < 0 ? "AIRBORNE" : "FALLING";

    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    ctx.fillStyle = config.COLORS.TEXT_PRIMARY;
    ctx.font = "700 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(`LEVEL ${state.levelNumber}: ${state.levelName.toUpperCase()}`, 18, 12);

    ctx.fillStyle = config.COLORS.GOAL;
    ctx.font = "600 12px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(`SCORE: ${state.score}`, 18, 32);

    ctx.fillStyle = config.COLORS.TEXT_MUTED;
    ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
    const hearts = "♥".repeat(state.lives) + "♡".repeat(Math.max(0, state.maxLives - state.lives));
    ctx.fillText(`LIVES: ${hearts}  |  ${status}`, 18, 50);

    // Top-center: Prominent Timer
    ctx.textAlign = "center";
    ctx.fillStyle = config.COLORS.TEXT_PRIMARY;
    ctx.font = "700 16px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(this._formatTime(state.runTime), logicalWidth / 2, 14);
    ctx.fillStyle = config.COLORS.TEXT_MUTED;
    ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("TIME", logicalWidth / 2, 34);

    // Subtle bottom control legend
    ctx.fillStyle = "rgba(139, 148, 158, 0.72)";
    ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText("A/D or ←/→ Move  ·  W/↑/Space Jump  ·  Q/Z (↺) E/C (↻) Rotate  ·  R Restart", logicalWidth / 2, this.logicalHeight - 16);

    ctx.restore();
  }
}
