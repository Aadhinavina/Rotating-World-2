/**
 * Defines all playable levels for Rotating World 2.
 * Each level is authored in world space centered at (0, 0) so the entire
 * 360x360 inner arena can rotate cleanly inside the 960x540 viewport.
 */
const LEVEL_DATA = [
  // Level 1: Guided starter level with introductory rotation puzzles
  {
    number: 1,
    name: "First Turn",
    maxRotations: 8,
    platforms: [
      { id: "l1-step-1", x: -180, y: 98, w: 112, h: 16 },
      { id: "l1-pillar-1", x: -16, y: 8, w: 16, h: 108 },
      { id: "l1-step-2", x: -16, y: 8, w: 118, h: 16 },
      { id: "l1-wall-ledge", x: -96, y: -96, w: 16, h: 84 },
      { id: "l1-goal", x: 52, y: -88, w: 128, h: 16 },
    ],
    obstacles: [
      { id: "l1-obs-1", x: 24, y: 166, w: 88, h: 14, direction: "up" },
      { id: "l1-obs-2", x: 166, y: 20, w: 14, h: 52, direction: "left" },
    ],
    movingObstacles: [],
    switches: [],
    hints: [
      { x: -116, y: 126, text: "A/D · MOVE" },
      { x: -116, y: 142, text: "SPACE · JUMP" },
      { x: 42, y: -22, text: "E (↻) / Q (↺) · ROTATE" },
      { x: -64, y: -112, text: "TRY 90°" },
      { x: 116, y: -158, text: "GOAL" },
    ],
    spawn: { x: -132, y: 160 },
    goal: { x: 116, y: -116, radius: 18 },
  },

  // Level 2: Increased complexity with rotating maze, ceiling/wall hazards & moving block
  {
    number: 2,
    name: "Crossroads",
    maxRotations: 10,
    platforms: [
      { id: "l2-start-ledge", x: -180, y: 108, w: 88, h: 16 },
      { id: "l2-lower-right", x: 56, y: 108, w: 124, h: 16 },
      { id: "l2-right-pillar", x: 64, y: -16, w: 16, h: 108 },
      { id: "l2-center-bar", x: -56, y: -16, w: 120, h: 16 },
      { id: "l2-left-pillar", x: -96, y: -104, w: 16, h: 88 },
      { id: "l2-top-shelf", x: 32, y: -112, w: 96, h: 16 },
      // Switch-activated bridge leading to the goal ledge
      { id: "l2-goal-bridge", x: -96, y: -104, w: 68, h: 16, requiresSwitch: "l2-sw-1" },
      { id: "l2-goal-ledge", x: -180, y: -104, w: 84, h: 16 },
    ],
    obstacles: [
      { id: "l2-obs-floor", x: -48, y: 166, w: 96, h: 14, direction: "up" },
      { id: "l2-obs-right", x: 166, y: -76, w: 14, h: 68, direction: "left" },
      { id: "l2-obs-ceil", x: -32, y: -180, w: 68, h: 12, direction: "down" },
      { id: "l2-obs-left", x: -180, y: -24, w: 12, h: 56, direction: "right" },
    ],
    movingObstacles: [
      {
        id: "l2-mover-1",
        x: 0,
        y: 44,
        w: 22,
        h: 22,
        startX: -120,
        endX: 44,
        startY: 46,
        endY: 46,
        speed: 1.25,
        phase: 0,
      },
    ],
    switches: [
      {
        id: "l2-sw-1",
        x: 80,
        y: -124,
        radius: 12,
        targetId: "l2-goal-bridge",
        activated: false,
      },
    ],
    hints: [
      { x: -136, y: -158, text: "GOAL" },
      { x: 80, y: -146, text: "SWITCH" },
      { x: 10, y: -38, text: "WATCH THE HAZARDS" },
    ],
    spawn: { x: -136, y: 160 },
    goal: { x: -136, y: -132, radius: 18 },
  },
];

class Level {
  constructor(index = 0) {
    this.index = Math.max(0, Math.min(index, LEVEL_DATA.length - 1));
    const data = LEVEL_DATA[this.index];

    this.number = data.number;
    this.name = data.name;
    this.maxRotations = data.maxRotations || 8;
    this.halfSize = 180;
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

    // Deep-copy level elements so resets are always clean
    this.platforms = data.platforms.map((p) => ({ ...p }));
    this.obstacles = data.obstacles.map((o) => ({ ...o }));
    this.movingObstacles = data.movingObstacles.map((m) => ({ ...m }));
    this.switches = (data.switches || []).map((sw) => ({ ...sw }));
    this.hints = data.hints.map((hint) => ({ ...hint }));
    this.spawn = { ...data.spawn };
    this.goal = { ...data.goal };

    this._elapsed = 0;
  }

  static get count() {
    return LEVEL_DATA.length;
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
   * Returns true if a platform is currently solid (either unconditional
   * or unlocked by an activated switch).
   */
  isPlatformActive(plat) {
    if (!plat.requiresSwitch) return true;
    const sw = this.switches.find((s) => s.id === plat.requiresSwitch);
    return Boolean(sw && sw.activated);
  }

  /**
   * Returns all currently solid collision rectangles in the level.
   */
  getSolids() {
    const activePlatforms = this.platforms.filter((p) => this.isPlatformActive(p));
    return [this.ground, ...this.walls, ...activePlatforms];
  }

  /**
   * Returns all static and moving hazard rectangles.
   */
  getHazards() {
    return [...this.obstacles, ...this.movingObstacles];
  }
}
