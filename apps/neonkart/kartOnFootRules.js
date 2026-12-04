export const ON_FOOT = Object.freeze({ height: 2.2, walkSpeed: 5.2, runSpeed: 8.2, turnSpeed: 2.3, enterDistance: 3.8, kickRange: 2.8, shotMarker: .22, kickMarker: .48 });

const ON_FOOT_VEHICLES = Object.freeze({
  original: { actor: 'NEONBOY', name: 'KART', parked: 'KART ESTACIONADO', to: 'al kart', from: 'del kart' },
  icecream: { actor: 'NEONBOY HELADERO', name: 'CAMIONETA', parked: 'CAMIONETA ESTACIONADA', to: 'a la camioneta', from: 'de la camioneta' },
  fast: { actor: 'NEONBOY AMARILLO', name: 'DEPORTIVO', parked: 'DEPORTIVO ESTACIONADO', to: 'al deportivo', from: 'del deportivo' },
  zombie: { actor: 'ZOMBIE', name: 'AUTO MORGUE', parked: 'AUTO MORGUE ESTACIONADO', to: 'al auto morgue', from: 'del auto morgue' },
});
export const supportsOnFoot = skinId => Object.hasOwn(ON_FOOT_VEHICLES, skinId);
export const getFootVehicle = skinId => supportsOnFoot(skinId) ? ON_FOOT_VEHICLES[skinId] : null;
export const canLeaveKart = (skinId, mode, jumpY, loaded) => supportsOnFoot(skinId) && mode === 'race' && jumpY < .05 && loaded;
export const canEnterKart = (distance, mode, jumpY) => mode === 'race' && distance <= ON_FOOT.enterDistance && jumpY < .05;

// Keyboard turning is independent of strafing and does not require a mouse.
export function footControls(keys, stick = { x: 0, y: 0 }) {
  return {
    turn: Number(keys.has('KeyA') || keys.has('ArrowLeft')) - Number(keys.has('KeyD') || keys.has('ArrowRight')),
    x: stick.x + Number(keys.has('KeyX')) - Number(keys.has('KeyZ')),
    y: stick.y + Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')),
  };
}

export function footLook(view, { yaw, orbitYaw, pitch }, dx, dy) {
  const third = view === 'third';
  return {
    yaw: third ? yaw : yaw - dx * .0032,
    orbitYaw: third ? orbitYaw - dx * .006 : 0,
    pitch: Math.max(third ? -.95 : -.85, Math.min(third ? .3 : .85, pitch - dy * .0028)),
  };
}

export function footUpgradeMultiplier(upgrades, sprint) { return sprint && upgrades.includes('sprintBoots') ? 1.25 : 1; }
export function footJumpImpulse(upgrades) { return 6.4 * (upgrades.includes('jumpModule') ? Math.sqrt(1.3) : 1); }

export function footMotion(x, y, yaw, sprint, multiplier = 1) {
  const length = Math.max(1, Math.hypot(x, y));
  const speed = (sprint ? ON_FOOT.runSpeed : ON_FOOT.walkSpeed) * multiplier;
  return { x: (x * Math.cos(yaw) + y * Math.sin(yaw)) / length * speed, z: (-x * Math.sin(yaw) + y * Math.cos(yaw)) / length * speed };
}

export function kickInReach(origin, target, heading, radius = .65) {
  const dx = target.x - origin.x, dz = target.z - origin.z, distance = Math.hypot(dx, dz);
  return distance <= ON_FOOT.kickRange + Math.min(radius, 1.4) && Math.abs(target.y - origin.y) < 2.4 &&
    (distance < .4 || (-Math.sin(heading) * dx - Math.cos(heading) * dz) / distance > .58);
}

// Each animation emits its hit exactly once, including a frame that crosses the marker.
export function advanceFootAttack(attack, dt) {
  if (!attack) return null;
  attack.elapsed = Math.min(attack.duration, attack.elapsed + dt);
  const emit = !attack.emitted && attack.elapsed >= attack.duration * attack.marker;
  if (emit) attack.emitted = true;
  return { emit, finished: attack.elapsed >= attack.duration };
}
