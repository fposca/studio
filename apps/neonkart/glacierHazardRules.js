export const ICICLE_CYCLE = 8;
export const ICICLE_WARNING = 1.45;
export const ICICLE_FALL = .8;
export const ICICLE_IMPACT = .62;

export function iciclePhase(time, delay) {
  const elapsed = time - delay;
  if (elapsed < 0) return { phase: 'waiting', cycle: -1, progress: 0 };
  const cycle = Math.floor(elapsed / ICICLE_CYCLE);
  const t = elapsed - cycle * ICICLE_CYCLE;
  if (t < ICICLE_WARNING) return { phase: 'warning', cycle, progress: t / ICICLE_WARNING };
  if (t < ICICLE_WARNING + ICICLE_FALL) return { phase: 'falling', cycle, progress: (t - ICICLE_WARNING) / ICICLE_FALL };
  if (t < ICICLE_WARNING + ICICLE_FALL + ICICLE_IMPACT) return { phase: 'impact', cycle, progress: (t - ICICLE_WARNING - ICICLE_FALL) / ICICLE_IMPACT };
  return { phase: 'cooldown', cycle, progress: 0 };
}
