export const REINFORCEMENT_HITS = 2;
export const REINFORCEMENT_DELAYS = Object.freeze({ fbiCar: 6, armyTank: 11 });
export const REINFORCEMENT_NAMES = Object.freeze({ fbiCar: 'FBI', armyTank: 'EJÉRCITO' });

export function newReinforcementState() {
  return { phase: 'idle', kind: null, remaining: 0 };
}

export function queueReinforcement(state, defeated) {
  const next = defeated === 'police' ? 'fbiCar' : defeated === 'fbiCar' ? 'armyTank' : null;
  if (defeated === 'police' ? state.phase !== 'idle' : state.phase !== 'active' || state.kind !== defeated) return false;
  if (!next) {
    Object.assign(state, { phase: 'cooldown', kind: null, remaining: 24 });
    return true;
  }
  Object.assign(state, { phase: 'waiting', kind: next, remaining: REINFORCEMENT_DELAYS[next] });
  return true;
}

export function advanceReinforcement(state, dt, ready) {
  if (dt <= 0 || !['waiting', 'cooldown'].includes(state.phase)) return null;
  state.remaining = Math.max(0, state.remaining - dt);
  if (state.remaining > 1e-8) return null;
  state.remaining = 0;
  if (state.phase === 'cooldown' && !state.kind) {
    Object.assign(state, newReinforcementState());
    return null;
  }
  if (!ready) {
    state.phase = 'waiting'; // Keep the escaped tier while its asset is unavailable.
    return null;
  }
  state.phase = 'active';
  return state.kind;
}

export function escapeReinforcement(state, kind) {
  if (state.phase !== 'active' || state.kind !== kind) return false;
  Object.assign(state, { phase: 'cooldown', kind, remaining: 18 });
  return true;
}
