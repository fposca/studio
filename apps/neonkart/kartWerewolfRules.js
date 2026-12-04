export const WEREWOLF = Object.freeze({
  health: 3, height: 5.8, length: 6.4, speed: 45, spawnDelay: 18, respawnDelay: 45,
  kickSeconds: 1.25, kickMarker: .55, kickRange: 5, reward: 750,
});

export function damageWerewolf(state, token, damage = 1) {
  if (state.phase === 'idle' || state.phase === 'down' || state.health <= 0 || state.hits.has(token)) return false;
  // A shotgun burst, an explosion or one continuous collision is one impact.
  state.hits.add(token);
  state.health = Math.max(0, state.health - Math.max(1, Math.min(4, Number.isFinite(damage) ? damage : 1)));
  if (!state.health) state.phase = 'down';
  return true;
}

export function werewolfKickMarker(previous, current, duration) {
  if (!(duration > 0) || current <= previous) return null;
  const marker = duration * WEREWOLF.kickMarker;
  return previous + 1e-8 < marker && current + 1e-8 >= marker ? (marker - previous) / (current - previous) : null;
}

export function werewolfKickHits(relative, heading) {
  const distance = Math.hypot(relative.x, relative.z);
  if (relative.y >= 1.45 || distance > WEREWOLF.kickRange) return false;
  const forward = -Math.sin(heading) * relative.x - Math.cos(heading) * relative.z;
  return distance < .5 || forward / distance > .3;
}

export function playerRamsWerewolf(contact, playerFrom, playerTo, enemyFrom, enemyTo, dt) {
  if (!contact || !(dt > 0) || playerTo.y >= 1.3) return false;
  const { nx, nz } = contact;
  const approach = -((playerTo.x - playerFrom.x) * nx + (playerTo.z - playerFrom.z) * nz) / dt;
  const closing = approach + ((enemyTo.x - enemyFrom.x) * nx + (enemyTo.z - enemyFrom.z) * nz) / dt;
  // Being caught from behind by the hunter must not count as ramming it.
  return approach >= 4 && closing >= 3;
}
