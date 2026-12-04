import { footWeaponDamage } from './kartFootWeapons.js';
export const VENDEAJO_CIRCUITS = Object.freeze(['city', 'cemetery', 'caminito', 'floralis', 'puertoMadero', 'puertoMadryn', 'marDelPlata']);
export const VENDEAJO_HEALTH = 3;
export const VENDEAJO_CONTACT_DISTANCE = 4.2;

export function newVendeajoState() {
  return { phase:'waiting', health:VENDEAJO_HEALTH, lastAttack:null, nextRamAt:0 };
}

export function damageVendeajo(state, kind, attackId, time) {
  if (state.phase !== 'active') return false;
  if (kind === 'ram' && time < state.nextRamAt) return false;
  if (kind !== 'ram' && attackId === state.lastAttack) return false;
  if (kind === 'ram') state.nextRamAt = time + .62;
  else state.lastAttack = attackId;
  state.health = Math.max(0, state.health - ((kind === 'bazooka' || kind === 'orb') ? VENDEAJO_HEALTH : footWeaponDamage(kind)));
  if (state.health === 0) state.phase = 'destroyed';
  return true;
}

// Test the full width of the clearly marked rolling roadblock, including fast
// movement across the contact plane in a single frame.
export function roadblockContact(from, to, center, tangent, halfWidth, distance = VENDEAJO_CONTACT_DISTANCE) {
  const before = (from.x-center.x)*tangent.x + (from.z-center.z)*tangent.z;
  const after = (to.x-center.x)*tangent.x + (to.z-center.z)*tangent.z;
  const side = (to.x-center.x)*tangent.z - (to.z-center.z)*tangent.x;
  if (Math.abs(side) > halfWidth || before > -distance + .05 || after < -distance) return null;
  return { x:center.x + side*tangent.z - tangent.x*distance,
    z:center.z - side*tangent.x - tangent.z*distance, side };
}
