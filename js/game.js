/**
 * Core Game controller managing the main loop, timing, and state.
 */
class Game {
  constructor(canvas, config) {
    this.config = config;
    this.renderer = new Renderer(canvas, config);
    this.input = new InputHandler();
    this.level = new Level();
    this.player = new Player(this.level.spawn, config);

    this.state = {
      mode: "playing", // 'ready' | 'playing' | 'paused'
      worldAngle: 0,
      targetAngle: 0,
      isRotating: false,
      rotateCooldown: 0,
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
    if (this.state.mode !== "playing") return;

    // Tick rotation cooldown
    this.state.rotateCooldown = Math.max(0, this.state.rotateCooldown - dt);

    // Handle 90-degree world rotation input (Q/Z anticlockwise, E/C clockwise)
    const rotLeft = this.input.consumeRotateLeft();
    const rotRight = this.input.consumeRotateRight();
    if (!this.state.isRotating && this.state.rotateCooldown === 0) {
      if (rotLeft && !rotRight) {
        this.state.targetAngle -= Math.PI / 2;
        this.state.isRotating = true;
        this.input.clearRotationBuffer();
      } else if (rotRight && !rotLeft) {
        this.state.targetAngle += Math.PI / 2;
        this.state.isRotating = true;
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

    // Check static and moving hazard collisions and respawn cleanly on hit
    const hitObstacle = CollisionSystem.checkObstacles(this.player, this.level.getHazards());
    if (hitObstacle) {
      this._respawnPlayer();
    }

    // Keep the rotation pivot smoothly centered near the player
    const targetPivotX = this.player.x + this.player.w / 2;
    const targetPivotY = this.player.y + this.player.h / 2;
    const pivotEase = 1 - Math.exp(-8 * dt);
    this.state.pivot.x += (targetPivotX - this.state.pivot.x) * pivotEase;
    this.state.pivot.y += (targetPivotY - this.state.pivot.y) * pivotEase;
  }

  /**
   * Resets player and world orientation cleanly back to spawn.
   */
  _respawnPlayer() {
    this.player.reset(this.level.spawn);
    this.state.worldAngle = 0;
    this.state.targetAngle = 0;
    this.state.isRotating = false;
    this.state.rotateCooldown = 0.1;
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
