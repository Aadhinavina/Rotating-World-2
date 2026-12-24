/**
 * Entry point for Rotating World 2.
 */
window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) {
    console.error("Failed to initialize: #gameCanvas element not found.");
    return;
  }

  const game = new Game(canvas, GAME_CONFIG);

  window.addEventListener("resize", () => {
    game.handleResize();
  });

  // Expose instance for quick inspection during development
  window.rotatingWorldGame = game;

  game.start();
});
