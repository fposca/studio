export const SIDE_FLAME = Object.freeze({ charges: 3, duration: 1.15, cooldown: 2.4, range: 6, height: .85 });

// Ammo belongs to a race, while its unlock belongs to the saved coin total.
export class KartSideFlameState {
  constructor(unlocked = false) { this.reset(unlocked); }
  reset(unlocked = false) {
    this.unlocked = unlocked; this.ammo = unlocked ? SIDE_FLAME.charges : 0;
    this.active = 0; this.cooldown = 0; this.serial = 0;
  }
  sync(unlocked) {
    if (unlocked && !this.unlocked) { this.unlocked = true; this.ammo = SIDE_FLAME.charges; }
  }
  fire(unlocked, inVehicle = true) {
    this.sync(unlocked);
    if (!this.unlocked || !inVehicle || this.ammo <= 0 || this.cooldown > 0) return false;
    this.ammo--; this.active = SIDE_FLAME.duration; this.cooldown = SIDE_FLAME.cooldown; this.serial++;
    return true;
  }
  update(dt, inVehicle = true) {
    const elapsed = Number.isFinite(dt) ? Math.max(0, dt) : 0;
    this.active = inVehicle ? Math.max(0, this.active - elapsed) : 0;
    this.cooldown = Math.max(0, this.cooldown - elapsed);
  }
  get state() { return { ammo: this.ammo, active: this.active, cooldown: this.cooldown, total: SIDE_FLAME.charges }; }
}

// Two short cones point perpendicular to the vehicle. Front/rear targets and
// targets above the flame cannot be hit just because they are nearby.
export function sideFlameHits(position, heading, target, radius = .65, halfWidth = 1.1, lengths = [SIDE_FLAME.range, SIDE_FLAME.range]) {
  const dx = target.x - position.x, dz = target.z - position.z;
  const x = dx * Math.cos(heading) - dz * Math.sin(heading);
  const z = dx * Math.sin(heading) + dz * Math.cos(heading);
  const along = Math.abs(x) - halfWidth;
  const length = lengths[x < 0 ? 0 : 1];
  if (length <= 0 || along < -radius || along > length + radius) return false;
  const width = .26 + Math.max(0, Math.min(length, along)) * .12;
  return Math.hypot(z, target.y - position.y - SIDE_FLAME.height) <= radius + width;
}
