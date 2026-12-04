import { footWeaponDamage } from './kartFootWeapons.js';
export const FBI_RAM_THRESHOLD = 5;
export const FBI_MAX_HEALTH = 6;
export const FBI_BULLET_SPEED = 86;
export const FBI_FIRE_SECONDS = 1.35;
// Markers in the supplied clip, sampled on the same clock as the mixer.
export const FBI_SHOT_MARKERS = [.12, .28, .48];

export function newFbiState() {
  return { phase: 'idle', health: 0, rams: 0, victims: new Set(), hits: new Set(), cooldown: 0 };
}

export function recordFbiRam(state, actor, byPlayer, weapon) {
  if (!byPlayer || weapon || ['snowman', 'police', 'fbi', 'vendeajo'].includes(actor.kind) || state.victims.has(actor)) return false;
  state.victims.add(actor); state.rams++;
  return true;
}

export function activateFbi(state, ready = true) {
  if (!ready || state.phase !== 'idle' || state.cooldown > 0 || state.rams < FBI_RAM_THRESHOLD) return false;
  state.phase = 'advance'; state.health = FBI_MAX_HEALTH; state.rams = 0; state.hits.clear();
  return true;
}

export function damageFbi(state, weapon, token) {
  if (state.phase === 'idle' || state.phase === 'down' || state.health <= 0 || state.hits.has(token)) return false;
  state.hits.add(token);
  state.health = Math.max(0, state.health - (weapon === 'orb' ? 6 : weapon === 'bazooka' ? 3 : weapon === 'mine' ? 2 : footWeaponDamage(weapon)));
  if (!state.health) state.phase = 'down';
  return true;
}

export function fbiShotMarkers(previous, current, duration) {
  if (!(duration > 0) || current <= previous) return [];
  return FBI_SHOT_MARKERS.filter(marker => previous + 1e-8 < marker * duration && current + 1e-8 >= marker * duration);
}

export function fbiAim(from, player, velocity) {
  // Ballistic lead, never a homing projectile. Late steering/jumping still evades it.
  const travel = Math.min(.55, Math.hypot(player.x - from.x, player.z - from.z) / FBI_BULLET_SPEED);
  return { x: player.x + velocity.x * travel * .92, y: player.y + 1, z: player.z + velocity.z * travel * .92 };
}
