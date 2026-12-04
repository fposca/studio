export const ELDER_WOMAN_COUNT = 6;
export const ELDER_WOMAN_FLIGHT_SECONDS = 2.05;
export const ELDER_WOMAN_WALK_RATE = .65;

export function elderWomanSpawns(circuit) {
  if (circuit === 'space' || circuit === 'underwater' || circuit === 'tutorial' || circuit === 'casaRosada') return [];
  return Array.from({ length: ELDER_WOMAN_COUNT }, (_, index) => ({
    kind: 'elderWoman', progress: .155 + index * .158, across: index % 2 ? -1 : 1,
  }));
}

// Slow enough to read and avoid: maximum lateral speed is 0.46 m/s.
export function elderWomanWalk(phase) {
  const wave = phase * .24;
  return { offset: Math.sin(wave) * 1.9, direction: Math.cos(wave) >= 0 ? 1 : -1 };
}

// Translation carries the actor into the air; the supplied GLB animates her roll.
export function elderWomanFlight(elapsed) {
  const t = Math.min(ELDER_WOMAN_FLIGHT_SECONDS, Math.max(0, elapsed));
  const u = t / ELDER_WOMAN_FLIGHT_SECONDS;
  return { y: Math.max(0, 5 * t * (ELDER_WOMAN_FLIGHT_SECONDS - t)), travel: t,
    pitch: u * u * .8, yaw: Math.sin(u * Math.PI) * .25, roll: Math.sin(u * Math.PI) * .18,
    gone: elapsed >= ELDER_WOMAN_FLIGHT_SECONDS + .35 };
}
