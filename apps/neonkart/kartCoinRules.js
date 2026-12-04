import { segmentSphereHit } from "./kartItemRules.js";
import { TRACK_LENGTH } from "./track.js";

export const COIN_POINTS = 100;
export const ALL_COINS_BONUS = 1500;
export const GROUND_ROWS = Object.freeze([.055, .135, .23, .34, .46, .57, .68, .83]);
export const JUMP_ROWS = Object.freeze([.098, .39, .73]);
export const TRAMPOLINE_SPOTS = Object.freeze({
  casaRosada: Object.freeze([{ progress: .075, lane: 0 }, { progress: .295, lane: -2.8 }, { progress: .555, lane: 2.8 }, { progress: .82, lane: 0 }]),
  city: Object.freeze([{ progress: .275, lane: 0 }, { progress: .62, lane: 0 }]),
  infernal: Object.freeze([]),
  space: Object.freeze([{ progress: .275, lane: 0 }, { progress: .62, lane: 0 }]),
  cemetery: Object.freeze([{ progress: .29, lane: 0 }, { progress: .71, lane: 0 }]),
  glacier: Object.freeze([{ progress: .255, lane: 0 }, { progress: .68, lane: 0 }]),
  iguazu: Object.freeze([{ progress: .235, lane: 0 }, { progress: .64, lane: 0 }]),
  puertoMadryn: Object.freeze([{ progress: .27, lane: 0 }, { progress: .69, lane: 0 }]),
  valleDeLaLuna: Object.freeze([{ progress: .25, lane: 0 }, { progress: .7, lane: 0 }]),
  marDelPlata: Object.freeze([{ progress: .26, lane: 0 }, { progress: .67, lane: 0 }]),
  puertoMadero: Object.freeze([{ progress: .27, lane: 0 }, { progress: .68, lane: 0 }]),
  sevenLakes: Object.freeze([{ progress: .26, lane: 0 }, { progress: .69, lane: 0 }]),
});
export const TRAMPOLINE_VERTICAL_SPEED = 10;
export const TRAMPOLINE_GRAVITY = 10;
export const TRAMPOLINE_CRUISE_SPEED = 29;
export const TRAMPOLINE_AIR_SECONDS = 2 * TRAMPOLINE_VERTICAL_SPEED / TRAMPOLINE_GRAVITY;
export const PAD_TRIGGER_RADIUS = 2.3;
const ROW_LANES = [0, -3.5, 3.5, -3.5, 3.5, -3.5, 3.5, 0];
export const JUMP_ROW_LANES = Object.freeze([3.2, -3.2, 0]);
const JUMP_DISTANCES = [4, 8, 12, 16];
const JUMP_HEIGHTS = [2.75, 3.15, 3.15, 2.75];
const FLIGHT_DISTANCES = [7, 14, 21, 28, 35, 42, 49];

function coinPatternSeed(circuit) {
  if (circuit === 'city' || circuit === 'tutorial') return 0;
  let seed = 17;
  for (const letter of circuit) seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) >>> 0;
  return (seed % 1009) / 1009 * Math.PI * 2 + .25;
}

export function coinJumpRows(circuit) {
  const seed = coinPatternSeed(circuit);
  return seed === 0 ? JUMP_ROWS : JUMP_ROWS.map((progress, row) => progress + Math.sin(seed + row * 2.1) * .014);
}

export function coinJumpLane(circuit, row) {
  const seed = coinPatternSeed(circuit);
  return seed === 0 ? JUMP_ROW_LANES[row] : Math.max(-5, Math.min(5,
    JUMP_ROW_LANES[row] + Math.sin(seed * 2 + row * 2.7) * 1.3));
}

export function coinStations(circuit = "city", trackLength = TRACK_LENGTH) {
  if (circuit === 'casaRosada') {
    // Guiding trails replace the repeating rows; ramps add optional airborne coins.
    const trails = [
      { start: .028, count: 12, step: 5.4, lane: i => -6 + i * 1.08 },
      { start: .17, count: 11, step: 5.7, lane: i => 5.2 - i * 1.04 },
      { start: .32, count: 13, step: 4.8, lane: i => Math.sin(i * .56) * 4.4 },
      { start: .48, count: 11, step: 5.5, lane: i => -5.2 + i * 1.04 },
      { start: .64, count: 12, step: 5.1, lane: i => 4.8 - i * .87 },
      { start: .79, count: 14, step: 4.3, lane: i => Math.sin(i * .48) * 5.5 },
      { start: .88, count: 11, step: 4.6, lane: i => -5 + i },
      { start: .95, count: 10, step: 3.5, lane: i => 4.5 - i },
      { start: .115, count: 10, step: 4.5, lane: i => Math.sin(i * .6) * 4.5 },
      { start: .405, count: 10, step: 4.6, lane: i => -4.5 + i },
      { start: .705, count: 10, step: 4.5, lane: i => 4.5 - i },
    ];
    const ground = trails.flatMap(trail => Array.from({ length: trail.count }, (_, i) => ({
      progress: trail.start + i * trail.step / trackLength,
      lane: trail.lane(i), y: 1.2, radius: 2.0, kind: 'ground',
    })));
    const flight = TRAMPOLINE_SPOTS.casaRosada.flatMap(pad => FLIGHT_DISTANCES.map(distance => {
      const time = distance / TRAMPOLINE_CRUISE_SPEED;
      return { progress: pad.progress + distance / trackLength, lane: pad.lane,
        y: 1.17 + TRAMPOLINE_VERTICAL_SPEED * time - TRAMPOLINE_GRAVITY * time * time / 2,
        radius: 1.7, kind: 'flight' };
    }));
    return [...ground, ...flight];
  }
  const stations = [];
  const seed = coinPatternSeed(circuit);
  GROUND_ROWS.forEach((base, row) => {
    const progress = base + (seed === 0 ? 0 : Math.sin(seed + row * 1.41) * .013);
    const spacing = seed === 0 ? 3.4 : 3.1 + (Math.sin(seed + row * 2.3) + 1) * .43;
    for (let index = 0; index < 8; index++) {
      const lane = seed === 0 ? ROW_LANES[row] : Math.max(-6, Math.min(6,
        ROW_LANES[row] * .48 + Math.sin(seed + row * 1.55 + index * .42) * 2.8));
      stations.push({ progress: progress + index * spacing / trackLength, lane, y: 1.2,
        radius: 1.7, kind: 'ground' });
    }
  });
  coinJumpRows(circuit).forEach((progress, row) => {
    JUMP_DISTANCES.forEach((distance, index) => stations.push({
      progress: progress + distance / trackLength,
      lane: coinJumpLane(circuit, row),
      y: JUMP_HEIGHTS[index], radius: 1.25, kind: 'jump',
    }));
  });
  for (const pad of TRAMPOLINE_SPOTS[circuit] || []) {
    for (const distance of FLIGHT_DISTANCES) {
      const time = distance / TRAMPOLINE_CRUISE_SPEED;
      stations.push({
        progress: pad.progress + distance / trackLength,
        lane: pad.lane,
        y: 1.17 + TRAMPOLINE_VERTICAL_SPEED * time - TRAMPOLINE_GRAVITY * time * time / 2,
        radius: 1.7, kind: "flight",
      });
    }
  }
  return stations;
}

// Kart center is roughly one meter above its road contact point. Sweeping
// the whole frame prevents fast karts from passing through a coin.
export function coinHitTime(previous, current, coin, radiusMultiplier = 1) {
  if (coin.collected) return null;
  return segmentSphereHit(
    { x: previous.x, y: previous.y + 1.05, z: previous.z },
    { x: current.x, y: current.y + 1.05, z: current.z },
    { x: coin.x, y: coin.y ?? 1.2, z: coin.z },
    (coin.radius ?? 1.7) * radiusMultiplier,
  );
}

export function padHitTime(previous, current, pad) {
  return segmentSphereHit(
    { x: previous.x, y: 0, z: previous.z },
    { x: current.x, y: 0, z: current.z },
    { x: pad.x, y: 0, z: pad.z },
    PAD_TRIGGER_RADIUS,
  );
}
