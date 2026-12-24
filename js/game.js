/**
 * Core Game controller managing the main loop, timing, and state.
 */
class Game {
  constructor(canvas, config) {
    this.config = config;
    this.renderer = new Renderer(canvas, config);
    this.audio = new SoundManager();
    this.input = new InputHandler();
    this.levelIndex = 0;
    this.level = new Level(this.levelIndex);
    this.player = new Player(this.level.spawn, config);

    this.state = {
      mode: "playing", // 'playing' | 'dead' | 'gameover' | 'won' | 'all_won'
      levelNumber: this.level.number,
      levelName: this.level.name,
      worldAngle: 0,
      targetAngle: 0,
      isRotating: false,
      rotateCooldown: 0,
      deathTimer: 0,
      deaths: 0,
      lives: 3,
      maxLives: 3,
      rotations: 0,
      rotationsRemaining: this.level.maxRotations,
      maxRotations: this.level.maxRotations,
      score: 0,
      runTime: 0,
      pivot: {
        x: this.player.x + this.player.w / 2,
        y: this.player.y + this.player.h / 2,
      },
      elapsedTime: 0,
      fps: 0,
    };

    this._running = false;
    this._rafId = null;
    this._lastTimestamp = 0;
    this._fpsFrames = 0;
    this._fpsTimer = 0;

    this._boundLoop = this._loop.bind(this);
  }

  /**
   * Starts the main requestAnimationFrame game loop.
   */
  start() {
    if (this._running) return;
    this._running = true;
    this._lastTimestamp = performance.now();
    this._rafId = requestAnimationFrame(this._boundLoop);
  }

  /**
   * Stops the game loop cleanly.
   */
  stop() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  /**
   * Handles viewport resize events.
   */
  handleResize() {
    this.renderer.resize();
  }

  /**
   * Main frame loop.
   */
  _loop(timestamp) {
    if (!this._running) return;

    const rawDt = (timestamp - this._lastTimestamp) / 1000;
    this._lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0), this.config.LOOP.MAX_DELTA_TIME);

    this._trackFps(rawDt);
    this.update(dt);
    this.render();

    this._rafId = requestAnimationFrame(this._boundLoop);
  }

  /**
   * Tracks frames per second over 0.5s intervals.
   */
  _trackFps(rawDt) {
    this._fpsFrames += 1;
    this._fpsTimer += rawDt;
    if (this._fpsTimer >= 0.5) {
      this.state.fps = Math.round(this._fpsFrames / this._fpsTimer);
      this._fpsFrames = 0;
      this._fpsTimer = 0;
    }
  }

  /**
   * Updates game simulation state.
   */
  update(dt) {
    this.state.elapsedTime += dt;

    // Allow manual restart or advancing to next level with R / Enter
    if (this.input.consumeRestart()) {
      if (this.state.mode === "won" && this.levelIndex + 1 < Level.count) {
        this._loadLevel(this.levelIndex + 1, false);
      } else if (this.state.mode === "all_won" || this.state.mode === "gameover") {
        this._loadLevel(this.state.mode === "all_won" ? 0 : this.levelIndex, this.state.mode === "all_won");
      } else {
        this._respawnPlayer(false);
      }
      return;
    }

    // Handle brief death recovery before respawning automatically
    if (this.state.mode === "dead") {
      this.state.deathTimer -= dt;
      if (this.state.deathTimer <= 0) {
        this._respawnPlayer(false);
      }
      return;
    }

    if (this.state.mode !== "playing") return;

    this.state.runTime += dt;

    // Tick rotation cooldown
    this.state.rotateCooldown = Math.max(0, this.state.rotateCooldown - dt);

    // Handle 90-degree world rotation input (Q/Z anticlockwise, E/C clockwise)
    const rotLeft = this.input.consumeRotateLeft();
    const rotRight = this.input.consumeRotateRight();
    if (!this.state.isRotating && this.state.rotateCooldown === 0 && this.state.rotationsRemaining > 0) {
      if (rotLeft && !rotRight) {
        this.state.targetAngle -= Math.PI / 2;
        this.state.isRotating = true;
        this.state.rotations += 1;
        this.state.rotationsRemaining -= 1;
        this.audio.playRotate(false);
        this.input.clearRotationBuffer();
      } else if (rotRight && !rotLeft) {
        this.state.targetAngle += Math.PI / 2;
        this.state.isRotating = true;
        this.state.rotations += 1;
        this.state.rotationsRemaining -= 1;
        this.audio.playRotate(true);
        this.input.clearRotationBuffer();
      }
    }

    // Smoothly interpolate visual world angle toward targetAngle
    const angleDiff = this.state.targetAngle - this.state.worldAngle;
    if (this.state.isRotating && Math.abs(angleDiff) < 0.002) {
      this.state.worldAngle = this.state.targetAngle;
      this.state.isRotating = false;
      this.state.rotateCooldown = 0.06; // Brief anti-bounce cooldown
      this.input.clearRotationBuffer();
      // Ensure player is cleanly separated from solids after rotation finishes
      CollisionSystem.depolarize(this.player, this.level.getSolids());
    } else if (Math.abs(angleDiff) >= 0.002) {
      const ease = 1 - Math.exp(-13 * dt);
      this.state.worldAngle += angleDiff * ease;
    }

    // Advance moving obstacles in the level
    this.level.update(dt);

    // Update player physics & collisions relative to current gravity orientation
    this.player.update(dt, this.input, this.level.getSolids(), this.state.targetAngle);
    if (this.player.justLanded) {
      this.audio.playLand(Math.min(1, this.player.lastLandImpact / this.config.PLAYER.MAX_FALL_SPEED));
    }

    // Check environmental switch activation
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    for (const sw of this.level.switches) {
      if (!sw.activated && Math.hypot(px - sw.x, py - sw.y) <= sw.radius + 14) {
        sw.activated = true;
        this.state.score += 100;
        this.audio.playSwitch();
      }
    }

    // Check static and moving hazard collisions
    const hitObstacle = CollisionSystem.checkObstacles(this.player, this.level.getHazards());
    if (hitObstacle) {
      this.state.deaths += 1;
      this.state.lives = Math.max(0, this.state.lives - 1);
      this.state.score = Math.max(0, this.state.score - 50);
      this.audio.playDeath();

      if (this.state.lives <= 0) {
        this.state.mode = "gameover";
      } else {
        this.state.mode = "dead";
        this.state.deathTimer = 0.65;
      }
      return;
    }

    // Check goal portal completion
    const distToGoal = Math.hypot(px - this.level.goal.x, py - this.level.goal.y);
    if (distToGoal <= this.level.goal.radius + 10) {
      const bonus = 500 + this.state.rotationsRemaining * 50;
      this.state.score += bonus;
      this.audio.playWin();
      if (this.levelIndex + 1 < Level.count) {
        this.state.mode = "won";
      } else {
        this.state.mode = "all_won";
      }
      return;
    }

    // Keep the rotation pivot smoothly centered near the player
    const pivotEase = 1 - Math.exp(-8 * dt);
    this.state.pivot.x += (px - this.state.pivot.x) * pivotEase;
    this.state.pivot.y += (py - this.state.pivot.y) * pivotEase;
  }

  /**
   * Public navigation methods for UI controls.
   */
  restartCurrentLevel() {
    this._loadLevel(this.levelIndex, true);
  }

  selectLevel(index) {
    if (index >= 0 && index < Level.count) {
      this._loadLevel(index, true);
    }
  }

  nextLevel() {
    const nextIdx = (this.levelIndex + 1) % Level.count;
    this._loadLevel(nextIdx, nextIdx === 0);
  }

  /**
   * Loads a level by index and resets player & world orientation.
   */
  _loadLevel(index, resetStats = false) {
    this.levelIndex = index;
    this.level = new Level(index);
    this.state.levelNumber = this.level.number;
    this.state.levelName = this.level.name;
    this._respawnPlayer(resetStats);
  }

  /**
   * Resets player and world orientation cleanly back to spawn.
   */
  _respawnPlayer(resetStats = false) {
    this.player.reset(this.level.spawn);
    this.state.mode = "playing";
    this.state.worldAngle = 0;
    this.state.targetAngle = 0;
    this.state.isRotating = false;
    this.state.rotateCooldown = 0.1;
    this.state.deathTimer = 0;
    this.state.maxRotations = this.level.maxRotations;
    this.state.rotationsRemaining = this.level.maxRotations;
    if (resetStats || this.state.lives <= 0) {
      this.state.lives = this.state.maxLives;
    }
    if (resetStats) {
      this.state.deaths = 0;
      this.state.rotations = 0;
      this.state.score = 0;
      this.state.runTime = 0;
    }
    this.state.pivot.x = this.player.x + this.player.w / 2;
    this.state.pivot.y = this.player.y + this.player.h / 2;
    this.input.clearRotationBuffer();
  }

  /**
   * Renders the current frame.
   */
  render() {
    this.renderer.renderFrame(this.state, this.level, this.player);
  }
}
