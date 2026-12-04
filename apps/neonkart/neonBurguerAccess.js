// Shared dimensions keep the painted drive-through and its playable area aligned.
export const NEONBURGUER_LOT = Object.freeze({
  x: 58.5, z: 99, roadEdge: 44,
  entryZ: 81.8, exitZ: 116.2, laneHalfWidth: 5,
  laneStart: 28, laneEnd: 84, rearStart: 70,
  windowX: 75, windowZ: 103.3, doorX: 46.7,
});

export function neonBurguerDrive(x, z, radius = 1.35) {
  const lot = NEONBURGUER_LOT, inset = Math.max(.15, radius);
  const horizontal = x >= lot.laneStart && x <= lot.laneEnd - inset
    && [lot.entryZ, lot.exitZ].some(center => Math.abs(z - center) <= lot.laneHalfWidth - inset);
  const rear = x >= lot.rearStart + inset && x <= lot.laneEnd - inset
    && z >= lot.entryZ - lot.laneHalfWidth + inset && z <= lot.exitZ + lot.laneHalfWidth - inset;
  return horizontal || rear;
}

export function shopEntranceState({ circuit, mode, visits = 0, x, z, speed = 0, onFoot = false, jumpY = 0 }) {
  if (!['city', 'tutorial'].includes(circuit) || mode !== 'race') return null;
  const lot = NEONBURGUER_LOT;
  const atDoor = onFoot && Math.hypot(x - lot.doorX, z - lot.z) < 3.4;
  if (visits > 0) {
    if (!onFoot && x > 33 && neonBurguerDrive(x, z)) return 'exit';
    return atDoor ? 'walk-exit' : null;
  }
  const atWindow = !onFoot && neonBurguerDrive(x, z)
    && Math.abs(x - lot.windowX) < 3.4 && Math.abs(z - lot.windowZ) < 3.6;
  if (atDoor || atWindow) return Math.abs(speed) <= 1.8 && jumpY < .1 ? 'ready' : 'brake';
  if (!onFoot && neonBurguerDrive(x, z) && x > 33) return 'approach';
  return null;
}
