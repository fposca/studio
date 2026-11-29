import { segmentSphereHit } from "./kartItemRules.js";
import { TRACK_LENGTH } from "./track.js";

export const COIN_POINTS = 100;
export const ALL_COINS_BONUS = 1500;
export const GROUND_ROWS = Object.freeze([.055, .135, .23, .34, .46, .57, .68, .83]);
export const JUMP_ROWS = Object.freeze([.098, .39, .73]);
export const TRAMPOLINE_SPOTS = Object.freeze({
  city: Object.freeze([{ progress: .275, lane: 0 }, { progress: .62, lane: 0 }]),
  infernal: Object.freeze([]),
  space: Object.freeze([{ progress: .275, lane: 0 }, { progress: .62, lane: 0 }]),
  cemetery: Object.freeze([{ progress: .29, lane: 0 }, { progress: .71, lane: 0 }]),
  glacier: Object.freeze([{ progress: .255, lane: 0 }, { progress: .68, lane: 0 }]),
  iguazu: Object.freeze([{ progress: .235, lane: 0 }, { progress: .64, lane: 0 }]),
  puertoMadryn: Object.freeze([{ progress: .27, lane: 0 }, { progress: .69, lane: 0 }]),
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

export function coinStations(circuit = "city", trackLength = TRACK_LENGTH) {
  const stations = [];
  GROUND_ROWS.forEach((progress, row) => {
    for (let index = 0; index < 8; index++) {
      stations.push({ progress: progress + index * 3.4 / trackLength, lane: ROW_LANES[row], y: 1.2, radius: 1.7, kind: "ground" });
    }
  });
  JUMP_ROWS.forEach((progress, row) => {
    JUMP_DISTANCES.forEach((distance, index) => stations.push({
      progress: progress + distance / trackLength,
      lane: JUMP_ROW_LANES[row],
      y: JUMP_HEIGHTS[index], radius: 1.25, kind: "jump",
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
