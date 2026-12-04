// Markers checked against the supplied clips: raised hands for the spell,
// overhead release for the pitch. Times follow the action playback speed.
export const SPECIAL_ENEMIES = Object.freeze({
  demon: { seconds: 2.666667, release: 1.78, range: 52, cooldown: 6.5, scale: 1.45 },
  spaceReptile: { seconds: 2.4, release: .92, range: 48, cooldown: 5.2, scale: 1.3 },
});
export const isSpecialEnemy = kind => Boolean(SPECIAL_ENEMIES[kind]);
export function newSpecialAttack(kind, index = 0) {
  return { phase: 'patrol', elapsed: 0, released: false, cooldown: 1.5 + index * .35 };
}
export function advanceSpecialAttack(state, kind, dt, distance, ready = true) {
  const config = SPECIAL_ENEMIES[kind];
  if (!config || !ready || dt <= 0 || state.phase === 'down') return null;
  if (state.phase === 'patrol') {
    state.cooldown = Math.max(0, state.cooldown - dt);
    if (!state.cooldown && distance > 4 && distance < config.range) {
      state.phase = 'cast'; state.elapsed = 0; state.released = false; return 'windup';
    }
    return null;
  }
  state.elapsed += dt;
  if (!state.released && state.elapsed + 1e-8 >= config.release) {
    state.released = true; return 'release';
  }
  if (state.elapsed >= config.seconds) {
    state.phase = 'patrol'; state.cooldown = config.cooldown; return 'recover';
  }
  return null;
}

export const LAVA_SPELL_SECONDS = 2.8;
export const LAVA_SPELL_RADIUS = 3.15;
export function lavaSpellPose(age) {
  const rise = Math.min(1, Math.max(0, age) / .18);
  const fade = Math.min(1, Math.max(0, (LAVA_SPELL_SECONDS - age) / .45));
  return { height: rise * fade, active: age >= 0 && age < LAVA_SPELL_SECONDS - .15, gone: age >= LAVA_SPELL_SECONDS };
}
