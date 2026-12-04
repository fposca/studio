import { CIRCUIT_ORDER, CIRCUIT_PROFILES } from './kartDifficulty.js';

export const PROGRESSION_KEY = 'neonkart-progression-v1';
export const WINS_TO_UNLOCK = 5;
export const FINAL_PREREQUISITES = CIRCUIT_ORDER.filter(id => id !== 'underwater' && id !== 'tutorial');
export const isDevelopmentCircuit = id => id === 'underwater' && Boolean(import.meta.env?.DEV);

export function normalizeProgress(value) {
  const space = value?.space === true;
  return { space, infernal: space && value?.infernal === true, completed: [...new Set(Array.isArray(value?.completed) ? value.completed.filter(id => FINAL_PREREQUISITES.includes(id)) : [])],
    streak: Number.isInteger(value?.streak) ? Math.max(0, Math.min(5, value.streak)) : 0,
    inProgress: value?.inProgress === true };
}
export const isCircuitUnlocked = (id, progress, development = false) => Boolean(CIRCUIT_PROFILES[id]) &&
  (id === 'underwater' ? development || FINAL_PREREQUISITES.every(level => progress?.completed?.includes(level))
    : id === 'space' ? progress?.space === true
    : id === 'infernal' ? progress?.space === true && progress?.infernal === true : true);

export function progressionTarget(progress) {
  return !progress?.space ? 'space' : !progress?.infernal ? 'infernal' : null;
}

export function nextAvailableCircuit(current, progress, development = false) {
  const index = CIRCUIT_ORDER.indexOf(current);
  for (let offset = 1; offset <= CIRCUIT_ORDER.length; offset++) {
    const id = CIRCUIT_ORDER[(index + offset + CIRCUIT_ORDER.length) % CIRCUIT_ORDER.length];
    if (id !== 'tutorial' && isCircuitUnlocked(id, progress, development)) return id;
  }
  return 'city';
}

export function progressionHint(progress) {
  const target = progressionTarget(progress);
  if (!target) return isCircuitUnlocked('underwater', progress) ? 'Órbita final e Inframundo desbloqueados / Abismo submarino disponible' : `ABISMO SUBMARINO: ${progress?.completed?.length || 0}/${FINAL_PREREQUISITES.length} circuitos ganados`;
  return `${progress?.streak || 0}/5 victorias seguidas para ${CIRCUIT_PROFILES[target].name}`;
}

export function browserProgressStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

// One instance is shared across circuit changes, even when storage is unavailable.
export class KartProgression {
  constructor(storage = browserProgressStorage(), development = false) {
    this.storage = storage; this.development = development; this.activeCircuit = null;
    let data;
    try { data = JSON.parse(storage?.getItem(PROGRESSION_KEY) || 'null'); } catch { /* Fresh save. */ }
    this.state = normalizeProgress(data);
    // Reloading or closing a race is an abandonment, not a way to preserve a streak.
    if (this.state.inProgress) { this.state.streak = 0; this.state.inProgress = false; this.save(); }
  }
  save() {
    try { this.storage?.setItem(PROGRESSION_KEY, JSON.stringify(this.state)); } catch { /* Keep progress for this session. */ }
  }
  begin(circuit) {
    if (circuit === 'tutorial') return true; // Practice never starts or ends a victory streak.
    if (!isCircuitUnlocked(circuit, this.state, this.development)) return false;
    this.finish(false);
    this.activeCircuit = circuit; this.state.inProgress = true; this.save(); return true;
  }
  switchToChallenge() {
    if (!this.state.inProgress) return;
    this.state.inProgress = false; this.activeCircuit = null;
    this.save();
  }
  finish(won) {
    if (!this.state.inProgress) return null;
    this.state.inProgress = false;
    const completedBefore = isCircuitUnlocked('underwater', this.state);
    if (won && this.activeCircuit && FINAL_PREREQUISITES.includes(this.activeCircuit) && !this.state.completed.includes(this.activeCircuit)) this.state.completed.push(this.activeCircuit);
    this.activeCircuit = null;
    this.state.streak = won ? Math.min(WINS_TO_UNLOCK, this.state.streak + 1) : 0;
    const target = progressionTarget(this.state);
    let unlocked = null;
    if (won && target && this.state.streak >= WINS_TO_UNLOCK) {
      this.state[target] = true; this.state.streak = 0; unlocked = target;
    }
    if (!completedBefore && isCircuitUnlocked('underwater', this.state)) unlocked = 'underwater';
    this.save();
    return { won, unlocked, streak: this.state.streak };
  }
}
