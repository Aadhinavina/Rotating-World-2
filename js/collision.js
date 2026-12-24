/**
 * Dedicated AABB collision detection and resolution system.
 * Supports all 4 cardinal gravity directions (0°, 90°, 180°, 270°),
 * prevents tunneling via swept sub-steps, and tracks contact/landing state.
 */
class CollisionSystem {
  /**
   * Returns true if two axis-aligned rectangles overlap.
   */
  static intersects(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  /**
   * Moves the player by (vx * dt, vy * dt) using sub-steps, resolves solid
   * overlaps, and updates grounded/ceiling/wall contact relative to gravDir.
   */
  static resolvePlayer(player, dt, solids, gravDir = { x: 0, y: 1 }) {
    const prevGrounded = player.grounded;
    const prevGravVel = player.vx * gravDir.x + player.vy * gravDir.y;

    // Reset per-frame contact flags
    player.grounded = false;
    player.onGround = false;
    player.onPlatform = false;
    player.onWallLeft = false;
    player.onWallRight = false;
    player.hitCeiling = false;
    player.groundContact = null;
    player.justLanded = false;
    player.justStartedFalling = false;
    player.lastLandImpact = 0;

    // Sub-step movement to prevent tunneling through thin platforms or walls
    const maxStep = Math.min(player.w, player.h) * 0.45;
    const totalDx = Math.abs(player.vx * dt);
    const totalDy = Math.abs(player.vy * dt);
    const steps = Math.max(1, Math.ceil(Math.max(totalDx, totalDy) / maxStep));
    const stepDt = dt / steps;

    for (let i = 0; i < steps; i++) {
      // X axis move & resolution
      player.x += player.vx * stepDt;
      for (const solid of solids) {
        if (!CollisionSystem.intersects(player, solid)) continue;

        if (player.vx > 0) {
          player.x = solid.x - player.w;
          if (gravDir.x === 1) {
            CollisionSystem._markGrounded(player, solid);
          } else if (gravDir.x === -1) {
            player.hitCeiling = true;
          } else {
            player.onWallRight = true;
          }
        } else if (player.vx < 0) {
          player.x = solid.x + solid.w;
          if (gravDir.x === -1) {
            CollisionSystem._markGrounded(player, solid);
          } else if (gravDir.x === 1) {
            player.hitCeiling = true;
          } else {
            player.onWallLeft = true;
          }
        }
        player.vx = 0;
      }

      // Y axis move & resolution
      player.y += player.vy * stepDt;
      for (const solid of solids) {
        if (!CollisionSystem.intersects(player, solid)) continue;

        if (player.vy > 0) {
          player.y = solid.y - player.h;
          if (gravDir.y === 1) {
            CollisionSystem._markGrounded(player, solid);
          } else if (gravDir.y === -1) {
            player.hitCeiling = true;
          } else {
            player.onWallRight = true;
          }
        } else if (player.vy < 0) {
          player.y = solid.y + solid.h;
          if (gravDir.y === -1) {
            CollisionSystem._markGrounded(player, solid);
          } else if (gravDir.y === 1) {
            player.hitCeiling = true;
          } else {
            player.onWallLeft = true;
          }
        }
        player.vy = 0;
      }
    }

    const gravVel = player.vx * gravDir.x + player.vy * gravDir.y;

    // Track falling & landing transitions
    if (!prevGrounded && player.grounded) {
      player.justLanded = true;
      player.lastLandImpact = Math.max(0, prevGravVel);
      player.fallDistance = 0;
    } else if (prevGrounded && !player.grounded && gravVel >= 0) {
      player.justStartedFalling = true;
    }

    // Safety pass: push player out of any residual overlap after rotation
    CollisionSystem.depolarize(player, solids);
  }

  /**
   * Pushes the player out of any overlapping solid along the minimum
   * penetration axis (MTV) to prevent getting stuck after a rotation.
   */
  static depolarize(player, solids) {
    for (const solid of solids) {
      if (!CollisionSystem.intersects(player, solid)) continue;

      const overlapLeft = player.x + player.w - solid.x;
      const overlapRight = solid.x + solid.w - player.x;
      const overlapTop = player.y + player.h - solid.y;
      const overlapBottom = solid.y + solid.h - player.y;

      const minOverlapX = Math.min(overlapLeft, overlapRight);
      const minOverlapY = Math.min(overlapTop, overlapBottom);

      if (minOverlapX < minOverlapY) {
        if (overlapLeft < overlapRight) {
          player.x = solid.x - player.w;
        } else {
          player.x = solid.x + solid.w;
        }
        player.vx = 0;
      } else {
        if (overlapTop < overlapBottom) {
          player.y = solid.y - player.h;
        } else {
          player.y = solid.y + solid.h;
        }
        player.vy = 0;
      }
    }
  }

  /**
   * Checks if the player touches any obstacle (spikes).
   * Uses a slightly inset hitbox for fair, forgiving collision feel.
   */
  static checkObstacles(player, obstacles, inset = 3) {
    for (const obs of obstacles) {
      const box = {
        x: obs.x + inset,
        y: obs.y + inset,
        w: Math.max(2, obs.w - inset * 2),
        h: Math.max(2, obs.h - inset * 2),
      };
      if (CollisionSystem.intersects(player, box)) {
        return obs;
      }
    }
    return null;
  }

  static _markGrounded(player, solid) {
    player.grounded = true;
    player.groundContact = solid;
    if (solid.kind === "ground" || solid.kind === "wall") {
      player.onGround = true;
    } else {
      player.onPlatform = true;
    }
  }
}
