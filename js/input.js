/**
 * Manages keyboard input state for player movement and jumping.
 */
class InputHandler {
  constructor() {
    this.keys = new Set();
    this.jumpBuffered = false;

    this._onKeyDown = (e) => {
      const code = e.code;
      if (
        code === "ArrowLeft" ||
        code === "ArrowRight" ||
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "Space"
      ) {
        e.preventDefault();
      }

      if ((code === "Space" || code === "ArrowUp" || code === "KeyW") && !this.keys.has(code)) {
        this.jumpBuffered = true;
      }
      this.keys.add(code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onBlur = () => {
      this.keys.clear();
      this.jumpBuffered = false;
    };

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
  }

  get moveX() {
    let dir = 0;
    if (this.keys.has("ArrowLeft") || this.keys.has("KeyA")) dir -= 1;
    if (this.keys.has("ArrowRight") || this.keys.has("KeyD")) dir += 1;
    return dir;
  }

  get jumpHeld() {
    return this.keys.has("Space") || this.keys.has("ArrowUp") || this.keys.has("KeyW");
  }

  consumeJump() {
    if (this.jumpBuffered) {
      this.jumpBuffered = false;
      return true;
    }
    return false;
  }
}
