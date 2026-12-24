/**
 * Dedicated AABB collision detection and resolution system.
 * Tracks solid contact types (ground, platform, walls, ceiling), prevents
 * tunneling via swept sub-steps, and reports landing/falling state.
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
   * Moves the player by (vx * dt, vy * dt) using sub-steps to prevent tunneling,
   * resolves all solid overlaps, and updates detailed contact & landing state.
   */
  static resolvePlayer(player, dt, solids) {
    const prevGrounded = player.grounded;
    const prevVy = player.vy;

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

    // Sub-step movement if displacement exceeds half the player's narrowest side
    const maxStep = Math.min(player.w, player.h) * 0.45;
    const totalDx = Math.abs(player.vx * dt);
    const totalDy = Math.abs(player.vy * dt);
    const steps = Math.max(1, Math.ceil(Math.max(totalDx, totalDy) / maxStep));
    const stepDt = dt / steps;

    for (let i = 0; i < steps; i++) {
      // Horizontal move & resolution
      player.x += player.vx * stepDt;
      for (const solid of solids) {
        if (!CollisionSystem.intersects(player, solid)) continue;

        if (player.vx > 0) {
          player.x = solid.x - player.w;
          player.onWallRight = true;
        } else if (player.vx < 0) {
          player.x = solid.x + solid.w;
          player.onWallLeft = true;
        }
        player.vx = 0;
      }

      // Vertical move & resolution
      player.y += player.vy * stepDt;
      for (const solid of solids) {
        if (!CollisionSystem.intersects(player, solid)) continue;

        if (player.vy > 0) {
          player.y = solid.y - player.h;
          player.grounded = true;
          player.groundContact = solid;

          if (solid.kind === "ground") {
            player.onGround = true;
          } else if (solid.kind === "wall") {
            player.onGround = true;
          } else {
            player.onPlatform = true;
          }
        } else if (player.vy < 0) {
          player.y = solid.y + solid.h;
          player.hitCeiling = true;
        }
        player.vy = 0;
      }
    }

    // Track falling & landing transitions
    if (!prevGrounded && player.grounded) {
      player.justLanded = true;
      player.lastLandImpact = Math.max(0, prevVy);
      player.fallDistance = 0;
    } else if (prevGrounded && !player.grounded && player.vy >= 0) {
      player.justStartedFalling = true;
      player.fallStartY = player.y;
    }

    if (!player.grounded && player.vy > 0) {
      if (player.fallStartY === null) {
        player.fallStartY = player.y;
      }
      player.fallDistance = Math.max(0, player.y - player.fallStartY);
    } else if (player.grounded) {
      player.fallStartY = null;
      player.fallDistance = 0;
    }
  }
}
