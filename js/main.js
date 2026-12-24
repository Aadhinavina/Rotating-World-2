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

  // Unlock Web Audio on first user interaction
  const unlockAudio = () => game.audio.unlock();
  window.addEventListener("keydown", unlockAudio, { once: true });
  window.addEventListener("pointerdown", unlockAudio, { once: true });

  // Wire up navigation & restart buttons
  const btnRestart = document.getElementById("btn-restart");
  const btnLevel1 = document.getElementById("btn-level-1");
  const btnLevel2 = document.getElementById("btn-level-2");
  const btnNext = document.getElementById("btn-next");
  const btnSound = document.getElementById("btn-sound");

  if (btnSound) {
    btnSound.addEventListener("click", () => {
      const enabled = game.audio.toggle();
      btnSound.textContent = enabled ? "🔊 Sound" : "🔇 Muted";
      btnSound.blur();
    });
  }

  if (btnRestart) {
    btnRestart.addEventListener("click", () => {
      game.restartCurrentLevel();
      btnRestart.blur();
    });
  }
  if (btnLevel1) {
    btnLevel1.addEventListener("click", () => {
      game.selectLevel(0);
      btnLevel1.blur();
    });
  }
  if (btnLevel2) {
    btnLevel2.addEventListener("click", () => {
      game.selectLevel(1);
      btnLevel2.blur();
    });
  }
  if (btnNext) {
    btnNext.addEventListener("click", () => {
      game.nextLevel();
      btnNext.blur();
    });
  }

  // Expose instance for quick inspection during development
  window.rotatingWorldGame = game;

  game.start();
});
