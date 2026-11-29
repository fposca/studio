export const CHAPTER16_LAYOUT = Object.freeze({
  roomWidth: 32, roomDepth: 65, roomCenterZ: -8,
  playerLimitX: 14.2, playerBackZ: -38, playerFrontZ: 21.5,
  cameraLimitX: 16, cameraBackZ: -41, cameraFrontZ: 24,
  spawnZ: 18.2,
});

export function canStandChapter16(x, z, progress) {
  if (z > 21.5 || z < -37.5) return false;
  if (z >= -14) {
    if (Math.abs(x) > (z > 6.3 ? 1.78 : 5.98)) return false;
    if (z < 7 && !progress?.pathSeen) return false;
    if (z < -13.8 && !progress?.arenaUnlocked) return false;
    return true;
  }
  if (!progress?.arenaUnlocked) return false;
  return Math.hypot(x, z + 25) < 11.8;
}

// Saves made before the deck-edge correction may be outside its footprint.
// Permit only motion back toward the deck, without bypassing progression gates.
export function canMoveChapter16Ground(x, z, progress, current) {
  if (canStandChapter16(x, z, progress)) return true;
  if (z < 7 && !progress?.pathSeen || z < -13.8 && !progress?.arenaUnlocked) return false;
  if (canStandChapter16(current.x, current.z, progress)) return false;
  const outside = (px, pz) => {
    if (pz < -14) return Math.max(0, Math.hypot(px, pz + 25) - 11.8);
    return Math.max(0, Math.abs(px) - (pz > 6.3 ? 1.78 : 5.98)) + Math.max(0, pz - 21.5);
  };
  return outside(x,z) < outside(current.x,current.z) - .00001;
}
