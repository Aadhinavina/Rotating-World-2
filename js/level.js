/**
 * Defines the single-screen level layout for Rotating World 2.
 * All geometry is authored in world space centered at (0, 0) so the entire
 * arena can rotate cleanly inside the 960x540 viewport without clipping.
 */
class Level {
  constructor() {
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

    // Internal platforms arranged symmetrically for rotating traversal
    this.platforms = [
      { id: "plat-lower-left", x: -h, y: 88, w: 120, h: 16 },
      { id: "plat-lower-right", x: 64, y: 52, w: 116, h: 16 },
      { id: "plat-center", x: -58, y: -8, w: 116, h: 16 },
      { id: "plat-upper-left", x: -h, y: -84, w: 108, h: 16 },
      { id: "plat-upper-right", x: 84, y: -102, w: 96, h: 16 },
    ];

    // Obstacles (spike strips oriented relative to the surface they sit on)
    this.obstacles = [
      // Floor spikes near the center-right
      { id: "obs-floor-1", x: 8, y: h - 14, w: 68, h: 14, direction: "up" },
      // Spikes under the upper-left platform
      { id: "obs-plat-1", x: -136, y: -84 + 16, w: 48, h: 12, direction: "down" },
      // Spikes on the inner right wall
      { id: "obs-wall-1", x: h - 14, y: -56, w: 14, h: 52, direction: "left" },
      // Spikes on the left side of the lower-left platform edge
      { id: "obs-floor-2", x: -h + 18, y: 88 - 12, w: 36, h: 12, direction: "up" },
    ];

    // Initial player spawn position (bottom-left safe zone)
    this.spawn = { x: -132, y: h - 20 };

    // Goal portal position (upper-right platform)
    this.goal = { x: 134, y: -128, radius: 18 };
  }

  /**
   * Returns all solid collision rectangles in the level.
   */
  getSolids() {
    return [this.ground, ...this.walls, ...this.platforms];
  }
}
