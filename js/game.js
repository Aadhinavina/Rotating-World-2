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
    if (this.state.mode === "playing") {
      this.player.update(dt, this.input, this.level.getSolids());
    }
  }

  /**
   * Renders the current frame.
   */
  render() {
    this.renderer.renderFrame(this.state, this.level, this.player);
  }
}
