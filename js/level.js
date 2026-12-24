/**
 * Defines Level 1 ("First Turn") — a guided starter level with simple
 * rotation-based puzzles, mixed platform orientations, and a clear goal area.
 */
class Level {
  constructor() {
    this.number = 1;
    this.name = "First Turn";

    this.halfSize = 180; // 360x360 inner playable area
    this.wallThickness = 18;

    const h = this.halfSize;
    const t = this.wallThickness;

    // Outer boundary walls (top, left, right)
    this.walls = [
      { id: "wall-top", x: -h - t, y: -h - t, w: (h + t) * 2, h: t, kind: "wall" },
      { id: "wall-left", x: -h - t, y: -h, w: t, h: h * 2, kind: "wall" },
      { id: "wall-right", x: h, y: -h, w: t, h: h * 2, kind: "wall" },
    ];

    // Primary ground floor at the bottom of the arena
    this.ground = {
      id: "ground-bottom",
      x: -h - t,
      y: h,
      w: (h + t) * 2,
      h: t,
      kind: "ground",
    };

    // Mixed horizontal & vertical platforms encouraging 90° and 180° rotations
    this.platforms = [
      // Starter horizontal ledge
      { id: "plat-step-1", x: -h, y: 98, w: 112, h: 16 },
      // Vertical divider pillar (becomes a horizontal bridge when rotated 90°)
      { id: "plat-pillar-1", x: -16, y: 8, w: 16, h: 108 },
      // Mid-level horizontal bridge
      { id: "plat-step-2", x: -16, y: 8, w: 118, h: 16 },
      // Vertical wall ledge on the left (becomes a landing pad on +90° rotation)
      { id: "plat-wall-ledge", x: -96, y: -96, w: 16, h: 84 },
      // Upper-right goal platform
      { id: "plat-goal", x: 52, y: -88, w: 128, h: 16 },
    ];

    // Introductory spike obstacles rewarding smart rotation choices
    this.obstacles = [
      // Floor spikes under the right side of the puzzle
      { id: "obs-intro-1", x: 24, y: h - 14, w: 88, h: 14, direction: "up" },
      // Guard spikes on the inner right wall below the goal
      { id: "obs-intro-2", x: h - 14, y: 20, w: 14, h: 52, direction: "left" },
    ];

    // No moving hazards yet in Level 1
    this.movingObstacles = [];

    // Diegetic in-world tutorial hints
    this.hints = [
      { x: -116, y: h - 54, text: "A/D · MOVE" },
      { x: -116, y: h - 38, text: "SPACE · JUMP" },
      { x: 42, y: -22, text: "E (↻) / Q (↺) · ROTATE" },
      { x: -64, y: -112, text: "TRY 90°" },
      { x: 116, y: -158, text: "GOAL" },
    ];

    // Initial player spawn position (bottom-left safe zone)
    this.spawn = { x: -132, y: h - 20 };

    // Goal portal position (upper-right platform)
    this.goal = { x: 116, y: -116, radius: 18 };

    this._elapsed = 0;
  }

  /**
   * Advances any animated level elements (ready for future levels).
   */
  update(dt) {
    this._elapsed += dt;
  }

  /**
   * Returns all solid collision rectangles in the level.
   */
  getSolids() {
    return [this.ground, ...this.walls, ...this.platforms];
  }

  /**
   * Returns all static and moving hazard rectangles.
   */
  getHazards() {
    return [...this.obstacles, ...this.movingObstacles];
  }
}
