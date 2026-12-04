import { segmentSphereHit } from './kartItemRules.js';

// Grace before the deployer can trigger their own mine; enemies trigger immediately.
export const MINE_ARM_SECONDS = .8;
export const MINE_LIFE_SECONDS = 90;
export const MINE_LIMIT = 12;
export const MINE_TRIGGER_RADIUS = 1.35;
export const MINE_BLAST_RADIUS = 3.4;

// Sweep only the armed, low-enough part of the movement. A turbo kart cannot
// skip over a mine between frames; a kart jumping above it can clear it.
export function mineTriggerTime(mine, from, to, dt, actorRadius = 0, armSeconds = MINE_ARM_SECONDS) {
  if (dt <= 0) return null;
  let enter = Math.max(0, (armSeconds - mine.age) / dt), leave = 1;
  if (enter > 1 || mine.age >= MINE_LIFE_SECONDS) return null;
  leave = Math.min(leave, (MINE_LIFE_SECONDS - mine.age) / dt);
  const dy = to.y - from.y, clearance = .65;
  if (Math.abs(dy) < 1e-8) { if (from.y > clearance) return null; }
  else if (dy > 0) leave = Math.min(leave, (clearance - from.y) / dy);
  else enter = Math.max(enter, (clearance - from.y) / dy);
  if (enter > leave || leave < 0) return null;
  const point = t => ({ x: from.x + (to.x - from.x) * t, y: 0, z: from.z + (to.z - from.z) * t });
  const target = { x: mine.position.x, y: 0, z: mine.position.z };
  const hit = segmentSphereHit(point(enter), point(leave), target, MINE_TRIGGER_RADIUS + Math.max(0, actorRadius));
  return hit === null ? null : enter + hit * (leave - enter);
}

export function mineBlastHits(position, actor, at) {
  const x = actor.from.x + (actor.to.x - actor.from.x) * at;
  const y = actor.from.y + (actor.to.y - actor.from.y) * at;
  const z = actor.from.z + (actor.to.z - actor.from.z) * at;
  return y < 1.25 && Math.hypot(x - position.x, z - position.z) <= MINE_BLAST_RADIUS + Math.max(0, actor.radius ?? 0);
}
