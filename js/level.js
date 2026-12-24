/**
 * Defines Level 1 ("First Turn") — a guided starter level that introduces
 * movement, jumping, and 90-degree world rotation with simple obstacles.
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

    // Simple, generous platforms guiding the player upward toward the goal
    this.platforms = [
      // Wide starter ledge
      { id: "plat-step-1", x: -h, y: 98, w: 128, h: 16 },
      // Mid-level bridge
      { id: "plat-step-2", x: -36, y: 20, w: 132, h: 16 },
      // High goal platform (easily reached by rotating +90° or jumping across)
      { id: "plat-goal", x: 52, y: -88, w: 128, h: 16 },
    ];

    // Simple introductory spike obstacle teaching players to look before jumping
    this.obstacles = [
      { id: "obs-intro-1", x: 34, y: h - 14, w: 72, h: 14, direction: "up" },
    ];

    // No moving hazards in the guided starter level
    this.movingObstacles = [];

    // Diegetic in-world tutorial hints
    this.hints = [
      { x: -108, y: h - 56, text: "A / D · MOVE" },
      { x: -108, y: h - 40, text: "SPACE · JUMP" },
      { x: 30, y: -14, text: "E (↻) / Q (↺) · ROTATE" },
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
