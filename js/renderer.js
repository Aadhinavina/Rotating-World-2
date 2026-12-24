/**
 * Handles HTML5 Canvas sizing, DPI scaling, and frame rendering.
 */
class Renderer {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.config = config;

    this.logicalWidth = config.CANVAS.WIDTH;
    this.logicalHeight = config.CANVAS.HEIGHT;
    this.dpr = 1;

    this.resize();
  }

  /**
   * Scales the canvas backing store for sharp rendering on high-DPI screens
   * while maintaining the logical aspect ratio inside the viewport.
   */
  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.logicalWidth * this.dpr);
    this.canvas.height = Math.round(this.logicalHeight * this.dpr);

    // Compute CSS display size preserving aspect ratio with container padding
    const padding = 32;
    const availableWidth = Math.max(320, window.innerWidth - padding);
    const availableHeight = Math.max(180, window.innerHeight - padding);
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
   * Clears the canvas and fills the base background.
   */
  clear() {
    const { ctx, logicalWidth, logicalHeight, config } = this;
    ctx.fillStyle = config.COLORS.BACKGROUND;
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);
  }

  /**
   * Draws a subtle reference grid useful during development.
   */
  drawGrid(spacing = 48) {
    const { ctx, logicalWidth, logicalHeight, config } = this;
    ctx.save();
    ctx.strokeStyle = config.COLORS.GRID_LINE;
    ctx.lineWidth = 1;

    ctx.beginPath();
    for (let x = 0; x <= logicalWidth; x += spacing) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, logicalHeight);
    }
    for (let y = 0; y <= logicalHeight; y += spacing) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(logicalWidth, y + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Executes a draw callback inside a centered, rotated world transform.
   */
  withWorldTransform(angleRad, drawCallback) {
    const { ctx, logicalWidth, logicalHeight } = this;
    ctx.save();
    ctx.translate(logicalWidth / 2, logicalHeight / 2);
    ctx.rotate(angleRad);
    drawCallback(ctx);
    ctx.restore();
  }

  /**
   * Renders the full frame based on current game state.
   */
  renderFrame(state) {
    this.clear();

    if (this.config.DEBUG.SHOW_GRID) {
      this.drawGrid();
    }

    // Centered rotating reference ring (verifies transform & loop)
    this.withWorldTransform(state.worldAngle, (ctx) => {
      ctx.strokeStyle = this.config.COLORS.ACCENT_SOFT;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 110, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = this.config.COLORS.ACCENT;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 110, -Math.PI / 4, Math.PI / 4);
      ctx.stroke();

      ctx.fillStyle = this.config.COLORS.ACCENT;
      ctx.beginPath();
      ctx.arc(110, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Center title readout
    const { ctx, logicalWidth, logicalHeight, config } = this;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = config.COLORS.TEXT_PRIMARY;
    ctx.font = "700 28px system-ui, -apple-system, sans-serif";
    ctx.fillText(config.TITLE, logicalWidth / 2, logicalHeight / 2 - 10);

    ctx.fillStyle = config.COLORS.TEXT_MUTED;
    ctx.font = "400 14px system-ui, -apple-system, sans-serif";
    ctx.fillText("Phase 1 Initialized — Rendering System Active", logicalWidth / 2, logicalHeight / 2 + 22);
    ctx.restore();

    if (this.config.DEBUG.SHOW_FPS) {
      this.drawDebugHud(state);
    }
  }

  /**
   * Draws lightweight debug telemetry in the top-left corner.
   */
  drawDebugHud(state) {
    const { ctx, config } = this;
    ctx.save();
    ctx.fillStyle = config.COLORS.TEXT_MUTED;
    ctx.font = "12px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(`FPS: ${state.fps}`, 14, 12);
    ctx.fillText(`STATE: ${state.mode.toUpperCase()}`, 14, 28);
    ctx.restore();
  }
}
