// A full warning always precedes the dangerous part of each surge.
export const IGUAZU_SURGE = Object.freeze({
  period: 6.2, warning: 1.3, active: 2.6, fade: .18,
  radius: 4.8, height: 5.5,
});

export function iguazuSurgeAt(time, delay = 0) {
  const cycle = (time + delay) % IGUAZU_SURGE.period;
  const elapsed = cycle - IGUAZU_SURGE.warning;
  const phase = elapsed < 0 ? 'warning' : elapsed < IGUAZU_SURGE.active ? 'active' : 'off';
  const strength = phase === 'active' ? Math.min(1, elapsed / IGUAZU_SURGE.fade,
    (IGUAZU_SURGE.active - elapsed) / IGUAZU_SURGE.fade) : 0;
  return { phase, strength, dangerous: strength >= .8,
    warningProgress: phase === 'warning' ? cycle / IGUAZU_SURGE.warning : 0 };
}
