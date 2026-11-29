export const METEOR_CYCLE = 8.4;
export const METEOR_WARNING = 1.35;
export const METEOR_FALL = .9;
export const METEOR_IMPACT = .7;

export function meteorPhase(time, delay) {
  const elapsed = time - delay;
  if (elapsed < 0) return { phase: 'waiting', cycle: -1, progress: 0 };
  const cycle = Math.floor(elapsed / METEOR_CYCLE);
  const within = elapsed - cycle * METEOR_CYCLE;
  if (within < METEOR_WARNING) return { phase: 'warning', cycle, progress: within / METEOR_WARNING };
  if (within < METEOR_WARNING + METEOR_FALL) return { phase: 'falling', cycle, progress: (within - METEOR_WARNING) / METEOR_FALL };
  if (within < METEOR_WARNING + METEOR_FALL + METEOR_IMPACT) return { phase: 'impact', cycle, progress: (within - METEOR_WARNING - METEOR_FALL) / METEOR_IMPACT };
  return { phase: 'cooldown', cycle, progress: 0 };
}
