const CENTER_Z = -25;
const ARENA_RADIUS = 10;
const RESONATOR_Z = -19.4;
const RESONATOR_CLEARANCE = 2.7;
const WALK_SPEED = 1.7;
const STOP_DISTANCE = 3.15;
const RESUME_DISTANCE = 3.85;

function insideArena(player) {
  const distance = Math.hypot(player.x, player.z - CENTER_Z);
  const factor = Math.min(1, ARENA_RADIUS / Math.max(distance, .001));
  return { x: player.x * factor, z: CENTER_Z + (player.z - CENTER_Z) * factor };
}

function crossesResonator(start, end) {
  const dx = end.x - start.x, dz = end.z - start.z;
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared < .001) return false;
  const t = Math.max(0, Math.min(1, -(start.x * dx + (start.z - RESONATOR_Z) * dz) / lengthSquared));
  return Math.hypot(start.x + dx * t, start.z + dz * t - RESONATOR_Z) < RESONATOR_CLEARANCE;
}

// The fixed resonator becomes the shield target later in the fight. Rulo goes
// around its footprint so his model and shield never hide that target.
export function createChapter16BossNavigation() {
  let waypoint = 0, side = 1, direction = 1;
  function getGoal(position, player) {
    const target = insideArena(player);
    if (!waypoint && (position.z - RESONATOR_Z) * (target.z - RESONATOR_Z) < 0
        && Math.abs(target.z - RESONATOR_Z) > .6 && crossesResonator(position, target)) {
      direction = position.z < RESONATOR_Z ? 1 : -1;
      side = Math.abs(position.x) > .2 ? Math.sign(position.x) : target.x < -.15 ? -1 : 1;
      waypoint = 1;
    }
    if (waypoint) {
      const first = { x: side * 3.8, z: direction === 1 ? -21.5 : -17.7 };
      const second = { x: side * 3.8, z: direction === 1 ? -17.7 : -21.5 };
      if (waypoint === 1 && Math.hypot(position.x - first.x, position.z - first.z) < .16) waypoint = 2;
      if (waypoint === 2 && Math.hypot(position.x - second.x, position.z - second.z) < .16) waypoint = 0;
      if (waypoint) return { ...(waypoint === 1 ? first : second), waypoint: true };
    }
    return { ...target, waypoint: false };
  }
  return {
    advance(position, player, dt, alreadyWalking) {
      const goal = getGoal(position, player);
      const dx = goal.x - position.x, dz = goal.z - position.z;
      const distance = Math.hypot(dx, dz);
      const stop = goal.waypoint ? .08 : alreadyWalking ? STOP_DISTANCE : RESUME_DISTANCE;
      if (distance <= stop) return false;
      if (!alreadyWalking) return true;
      const step = Math.min(Math.max(dt, 0), .05) * WALK_SPEED;
      const travel = Math.min(step, distance - stop);
      position.x += dx / distance * travel;
      position.z += dz / distance * travel;
      const radialDistance = Math.hypot(position.x, position.z - CENTER_Z);
      if (radialDistance > ARENA_RADIUS) {
        position.x *= ARENA_RADIUS / radialDistance;
        position.z = CENTER_Z + (position.z - CENTER_Z) * ARENA_RADIUS / radialDistance;
      }
      return true;
    },
  };
}
