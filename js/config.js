/**
 * Game configuration constants for Rotating World 2.
 */
const GAME_CONFIG = Object.freeze({
  TITLE: "Rotating World 2",

  // Logical game resolution (16:9)
  CANVAS: {
    WIDTH: 960,
    HEIGHT: 540,
  },

  // Timing constraints
  LOOP: {
    MAX_DELTA_TIME: 0.05, // Clamp dt to 50ms to prevent huge simulation jumps
  },

  // Player physics & dimensions
  PLAYER: {
    WIDTH: 22,
    HEIGHT: 28,
    MAX_SPEED: 195,
    ACCEL: 1400,
    AIR_ACCEL: 950,
    FRICTION: 1200,
    AIR_DRAG: 220,
    JUMP_FORCE: 370,
    GRAVITY: 980,
    MAX_FALL_SPEED: 560,
  },

  // Theme & visual palette
  COLORS: {
    BACKGROUND: "#0b101b",
    BACKGROUND_MID: "#121b2d",
    ARENA_BG: "#111827",
    GRID_LINE: "rgba(120, 150, 200, 0.08)",
    WALL: "#2a3950",
    WALL_BORDER: "#435a7d",
    GROUND: "#243b53",
    GROUND_TOP: "#4fd1c5",
    PLATFORM: "#314663",
    PLATFORM_TOP: "#74b9ff",
    OBSTACLE: "#f56565",
    OBSTACLE_DARK: "#9b2c2c",
    PLAYER_BODY: "#63b3ed",
    PLAYER_OUTLINE: "#e6edf3",
    PLAYER_EYE: "#0b101b",
    SPAWN: "#4fd1c5",
    GOAL: "#f6e05e",
    ACCENT: "#4fd1c5",
    ACCENT_SOFT: "rgba(79, 209, 197, 0.16)",
    TEXT_PRIMARY: "#e6edf3",
    TEXT_MUTED: "#8b949e",
  },

  // Debug overlay toggle
  DEBUG: {
    SHOW_FPS: true,
    SHOW_GRID: true,
  },
});
