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

    // Strategic platform layout with gaps, a safe outer route, and a risky center shortcut
    this.platforms = [
      // Safe lower-left stepping ledge
      { id: "plat-lower-left", x: -h, y: 92, w: 92, h: 16 },
      // Gap between lower-left and lower-right creates a fall/rotation challenge
      { id: "plat-lower-right", x: 76, y: 84, w: 104, h: 16 },
      // Center divider / shortcut bridge
      { id: "plat-center", x: -52, y: -4, w: 104, h: 16 },
      // Vertical pillar on the left for wall-landing after rotating +90°
      { id: "plat-pillar-left", x: -102, y: -96, w: 16, h: 96 },
      // Upper-left alcove (part of the safe outer path)
      { id: "plat-upper-left", x: -h, y: -96, w: 60, h: 16 },
      // Goal platform in the upper-right corner
      { id: "plat-upper-right", x: 84, y: -102, w: 96, h: 16 },
    ];

    // Static obstacles (spike strips creating safe vs. dangerous paths)
    this.obstacles = [
      // Dangerous floor gap spikes under the center shortcut
      { id: "obs-floor-1", x: -24, y: h - 14, w: 96, h: 14, direction: "up" },
      // Spikes under the upper-left alcove (punishes reckless ceiling flips)
      { id: "obs-plat-1", x: -168, y: -96 + 16, w: 40, h: 12, direction: "down" },
      // Spikes on the inner right wall guarding the direct climb
      { id: "obs-wall-1", x: h - 14, y: -56, w: 14, h: 64, direction: "left" },
      // Spikes on the top-center ceiling guarding the upside-down shortcut
      { id: "obs-ceil-1", x: -42, y: -h, w: 72, h: 12, direction: "down" },
    ];

    // Moving hazard blocks patrolling key corridors
    this.movingObstacles = [
      {
        id: "mover-mid",
        x: -20,
        y: 36,
        w: 22,
        h: 22,
        startX: -120,
        endX: 110,
        startY: 40,
        endY: 40,
        speed: 1.1,
        phase: 0,
      },
      {
        id: "mover-upper",
        x: 20,
        y: -70,
        w: 20,
        h: 20,
        startX: 28,
        endX: 28,
        startY: -148,
        endY: -28,
        speed: 1.35,
        phase: Math.PI / 2,
      },
    ];

    // Initial player spawn position (bottom-left safe zone)
    this.spawn = { x: -132, y: h - 20 };

    // Goal portal position (upper-right platform)
    this.goal = { x: 134, y: -128, radius: 18 };

    this._elapsed = 0;
  }

  /**
   * Advances moving obstacles smoothly along their patrol paths.
   */
  update(dt) {
    this._elapsed += dt;
    for (const m of this.movingObstacles) {
      const t = (Math.sin(this._elapsed * m.speed + m.phase) + 1) / 2;
      m.x = m.startX + (m.endX - m.startX) * t - m.w / 2;
      m.y = m.startY + (m.endY - m.startY) * t - m.h / 2;
    }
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
