/**
 * Represents the player character, physics, collision, and procedural animation.
 */
class Player {
  constructor(spawn, config) {
    this.cfg = config.PLAYER;

    this.w = this.cfg.WIDTH;
    this.h = this.cfg.HEIGHT;
    this.x = spawn.x - this.w / 2;
    this.y = spawn.y - this.h / 2;

    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.facing = 1; // 1 = right, -1 = left

    // Animation state
    this.animState = "idle"; // 'idle' | 'run' | 'jump' | 'fall'
    this.animTime = 0;
    this.scaleX = 1;
    this.scaleY = 1;

    // Contact & landing/falling state (managed by CollisionSystem)
    this.onGround = false;
    this.onPlatform = false;
    this.onWallLeft = false;
    this.onWallRight = false;
    this.hitCeiling = false;
    this.groundContact = null;
    this.justLanded = false;
    this.justStartedFalling = false;
    this.lastLandImpact = 0;
    this.fallStartY = null;
    this.fallDistance = 0;

    // Coyote time & jump buffer timers for responsive feel
    this._coyoteTimer = 0;
    this._jumpBufferTimer = 0;
  }

  reset(spawn) {
    this.x = spawn.x - this.w / 2;
    this.y = spawn.y - this.h / 2;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.onGround = false;
    this.onPlatform = false;
    this.onWallLeft = false;
    this.onWallRight = false;
    this.hitCeiling = false;
    this.groundContact = null;
    this.justLanded = false;
    this.justStartedFalling = false;
    this.lastLandImpact = 0;
    this.fallStartY = null;
    this.fallDistance = 0;
    this.facing = 1;
    this.animState = "idle";
    this.scaleX = 1;
    this.scaleY = 1;
    this._coyoteTimer = 0;
    this._jumpBufferTimer = 0;
  }

  update(dt, input, solids, worldAngle = 0) {
    // Compute cardinal screen-relative basis vectors in world space
    const gravDir = {
      x: Math.round(Math.sin(worldAngle)),
      y: Math.round(Math.cos(worldAngle)),
    };
    const rightDir = {
      x: Math.round(Math.cos(worldAngle)),
      y: -Math.round(Math.sin(worldAngle)),
    };

    // Decompose world velocity into screen-local (lateral, vertical-along-gravity)
    let lateralVel = this.vx * rightDir.x + this.vy * rightDir.y;
    let gravVel = this.vx * gravDir.x + this.vy * gravDir.y;

    // Horizontal movement relative to current screen orientation
    const moveDir = input.moveX;
    if (moveDir !== 0) {
      this.facing = moveDir;
      const accel = this.grounded ? this.cfg.ACCEL : this.cfg.AIR_ACCEL;
      lateralVel += moveDir * accel * dt;
      lateralVel = Math.max(-this.cfg.MAX_SPEED, Math.min(this.cfg.MAX_SPEED, lateralVel));
    } else {
      const friction = this.grounded ? this.cfg.FRICTION : this.cfg.AIR_DRAG;
      if (Math.abs(lateralVel) <= friction * dt) {
        lateralVel = 0;
      } else {
        lateralVel -= Math.sign(lateralVel) * friction * dt;
      }
    }

    // Coyote time & jump buffering
    if (this.grounded) {
      this._coyoteTimer = 0.1;
    } else {
      this._coyoteTimer = Math.max(0, this._coyoteTimer - dt);
    }

    if (input.consumeJump()) {
      this._jumpBufferTimer = 0.12;
    } else {
      this._jumpBufferTimer = Math.max(0, this._jumpBufferTimer - dt);
    }

    // Trigger jump opposite to gravity (screen up)
    if (this._jumpBufferTimer > 0 && this._coyoteTimer > 0) {
      gravVel = -this.cfg.JUMP_FORCE;
      this.grounded = false;
      this._coyoteTimer = 0;
      this._jumpBufferTimer = 0;
      // Jump stretch
      this.scaleX = 0.82;
      this.scaleY = 1.22;
    }

    // Variable jump height when releasing jump early
    if (!input.jumpHeld && gravVel < -this.cfg.JUMP_FORCE * 0.45) {
      gravVel += this.cfg.GRAVITY * 1.4 * dt;
    }

    // Apply gravity along gravDir
    gravVel = Math.min(gravVel + this.cfg.GRAVITY * dt, this.cfg.MAX_FALL_SPEED);

    // Recompose world velocity
    this.vx = rightDir.x * lateralVel + gravDir.x * gravVel;
    this.vy = rightDir.y * lateralVel + gravDir.y * gravVel;

    // Move & resolve collisions using the dedicated CollisionSystem
    CollisionSystem.resolvePlayer(this, dt, solids, gravDir);

    // Scale landing squash based on vertical impact speed
    if (this.justLanded) {
      const impact = Math.min(1, this.lastLandImpact / this.cfg.MAX_FALL_SPEED);
      this.scaleX = 1.12 + impact * 0.24;
      this.scaleY = 0.88 - impact * 0.2;
    }

    // Re-read post-collision screen-local velocity for animations
    lateralVel = this.vx * rightDir.x + this.vy * rightDir.y;
    gravVel = this.vx * gravDir.x + this.vy * gravDir.y;

    // Update animation state and spring scale back to normal
    this.animTime += dt;
    const lerpSpeed = Math.min(1, dt * 12);
    this.scaleX += (1 - this.scaleX) * lerpSpeed;
    this.scaleY += (1 - this.scaleY) * lerpSpeed;

    if (!this.grounded) {
      this.animState = gravVel < 0 ? "jump" : "fall";
    } else if (Math.abs(lateralVel) > 12) {
      this.animState = "run";
    } else {
      this.animState = "idle";
    }
  }
}
