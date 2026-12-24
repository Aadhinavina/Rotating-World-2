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

  // Theme & visual palette
  COLORS: {
    BACKGROUND: "#0f141e",
    GRID_LINE: "rgba(120, 150, 200, 0.08)",
    ACCENT: "#4fd1c5",
    ACCENT_SOFT: "rgba(79, 209, 197, 0.2)",
    TEXT_PRIMARY: "#e6edf3",
    TEXT_MUTED: "#8b949e",
  },

  // Debug overlay toggle
  DEBUG: {
    SHOW_FPS: true,
    SHOW_GRID: true,
  },
});
