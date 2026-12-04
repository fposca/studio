// One rechargeable signature per vehicle. Save data keeps the legacy orb unlock.
export const SIGNATURE_UNLOCK = 600;
export const SIGNATURE_POWERS = Object.freeze({
  original: { id: 'orb', short: 'ORBE', name: 'ORBE DE ENERGÍA', icon: 'orb', color: '#9ef6ff', duration: 0, onFoot: true,
    description: 'Proyectil de energía con explosión de área, más potente que la bazuca.' },
  fast: { id: 'nitro', short: 'NITRO', name: 'TURBO NITRO', icon: 'boost', color: '#ffe26a', duration: 4,
    description: 'Turbo durante 4 s: +55% de velocidad máxima y +80% de aceleración. No se acumula con el turbo de las cajas.' },
  icecream: { id: 'ice', short: 'HIELO', name: 'RÁFAGA POLAR', icon: 'ice', color: '#83ecff', duration: 3, range: 24,
    description: 'Lanza hielo hacia adelante, hasta 24 m. Inmoviliza enemigos y rivales durante 3 s, sin causar daño.' },
  zombie: { id: 'swarm', short: 'MOSCAS', name: 'ENJAMBRE TÓXICO', icon: 'swarm', color: '#bdff76', duration: 4, range: 30,
    description: 'Moscas persiguen hasta 3 objetivos cercanos durante 4 s. Ralentizan y dan 2 golpes a cada enemigo; desestabilizan a los karts.' },
});
export function signatureFor(skinId) { return SIGNATURE_POWERS[skinId === 'morgue' ? 'zombie' : skinId] || SIGNATURE_POWERS.original; }
export function canUseSignature(skinId, unlocked, onFoot) { return Boolean(unlocked && (!onFoot || signatureFor(skinId).onFoot)); }
export function signatureDrive(nitro, crateBoost) {
  return nitro ? { speed: 1.55, acceleration: 1.8, automatic: true }
    : { speed: 1, acceleration: 1, automatic: Boolean(crateBoost) };
}
const statuses = new WeakMap();
export const actorPosition = actor => (actor.holder || actor.root)?.position;
export const signatureTargetAlive = actor => Boolean(actor && !actor.gone && actor.mode !== 'fall' && (actor.holder || actor.root)?.visible !== false);
export function applySignatureStatus(actor, kind, until) {
  const state = statuses.get(actor) || {};
  state[kind] = Math.max(state[kind] || 0, until); statuses.set(actor, state);
}
export function clearSignatureStatus(actor) { statuses.delete(actor); }
export function signatureMotion(actor, now = 0) {
  if (!signatureTargetAlive(actor)) return 1;
  const s = statuses.get(actor);
  return s?.ice > now ? 0 : s?.swarm > now ? .48 : 1;
}
export function signatureTargets(actors, origin, heading, range, cone = false, clear = () => true) {
  return [...new Set(actors)].filter(signatureTargetAlive).map(actor => {
    const p = actorPosition(actor), dx = p.x - origin.x, dz = p.z - origin.z;
    return { actor, distance: Math.hypot(dx, dz), forward: -Math.sin(heading) * dx - Math.cos(heading) * dz, p };
  }).filter(t => t.distance <= range && Math.abs(t.p.y - origin.y) < 5 && (!cone || t.forward >= t.distance * .64) && clear(origin, t.p))
    .sort((a, b) => a.distance - b.distance).map(t => t.actor);
}
// Pulses are consumed exactly once, even when a slow frame crosses both markers.
export function swarmPulses(previous, age) { return [.65, 2.1].map((at, index) => ({ at, index })).filter(p => previous < p.at && age >= p.at); }
