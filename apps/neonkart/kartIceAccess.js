// Snow chains are a permanent, per-vehicle requirement for the frozen tracks.
export const SNOW_CHAIN_CIRCUITS = Object.freeze(['glacier', 'sevenLakes']);
export function requiresSnowChains(circuit) { return SNOW_CHAIN_CIRCUITS.includes(circuit); }
export function canRaceOnCircuit(circuit, vehicle) { return !requiresSnowChains(circuit) || vehicle?.chains === true; }
