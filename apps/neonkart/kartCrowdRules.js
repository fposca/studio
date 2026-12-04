export const SALADINO_CAST_SECONDS = 2.2;
export const SALADINO_RELEASE_SECONDS = .95;
export function newSaladinoAttack(index = 0) {
  return { phase: 'patrol', elapsed: 0, released: false, cooldown: 1 + index * .3 };
}
export function advanceSaladinoAttack(state, dt, distance, active = true, timing = null) {
  if (!active || dt <= 0 || state.phase === 'down') return null;
  if (state.phase === 'patrol') {
    state.cooldown = Math.max(0, state.cooldown - dt);
    if (state.cooldown === 0 && distance > 3.5 && distance < (timing?.range ?? 28)) {
      state.phase = 'cast'; state.elapsed = 0; state.released = false; return 'windup';
    }
    return null;
  }
  state.elapsed += dt;
  if (!state.released && state.elapsed + 1e-8 >= (timing?.release ?? SALADINO_RELEASE_SECONDS)) {
    state.released = true; return 'throw';
  }
  if (state.elapsed >= (timing?.seconds ?? SALADINO_CAST_SECONDS)) {
    state.phase = 'patrol'; state.cooldown = timing?.cooldown ?? 4.8; return 'recover';
  }
  return null;
}
export function crowdPoints(kind) { return kind === 'elderWoman' ? 50 : kind === 'police' ? 300 : kind === 'wheelchair' ? 200 : 100; }
export function wheelchairFlight(t) {
  const duration = 1.6, progress = Math.min(1, Math.max(0, t / duration));
  return { y: Math.max(0, 8 * t - 4 * t * t), yaw: progress * Math.PI * 2,
    pitch: Math.sin(progress * Math.PI) * .55, roll: Math.sin(progress * Math.PI * 2) * .45,
    gone: t >= duration };
}
export function bombFlight(start, target) {
  const duration = Math.max(.65, Math.min(1.4, Math.hypot(target.x - start.x, target.z - start.z) / 18));
  return { duration, vx: (target.x - start.x) / duration,
    vy: (target.y - start.y) / duration + 6 * duration, vz: (target.z - start.z) / duration };
}
