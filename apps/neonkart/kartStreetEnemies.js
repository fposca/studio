export const isStreetEnemy = kind => kind === 'cleaner' || kind === 'linyera';
export function thrownAttackType(kind) {
  if (kind === 'snowman') return 'snow';
  if (kind === 'cleaner' || kind === 'saladino') return 'fire';
  if (kind === 'linyera' || kind === 'zombie') return 'stone';
  return null;
}

// A full airborne tumble, followed by a brief landing before removing the actor.
export function streetEnemyFlight(elapsed) {
  const landing = 9.2 / 4.9, t = Math.min(landing, Math.max(0, elapsed));
  return { y: Math.max(0, 9.2 * t - 4.9 * t * t), yaw: t * 3.8,
    pitch: t / landing * Math.PI * 2.5, roll: Math.sin(t * 3.2) * .65,
    travel: t, gone: elapsed >= landing + .45 };
}
