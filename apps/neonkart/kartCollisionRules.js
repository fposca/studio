const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// Impact speed is the closing component, in m/s, not the speedometer reading.
export const SOFT_IMPACT_SPEED = 6;
export const KART_PROTECTION_SECONDS = 5;
export const WALL_HITS_FOR_STUN = 4;
export const WALL_HIT_WINDOW_SECONDS = 8;

// A sustained scrape against a barrier is one hit. Moving back into the lane
// arms the next one; a long gap ends the streak.
export class KartWallHitStreak {
  constructor() { this.reset(); }
  reset() { this.count = 0; this.lastHitAt = -Infinity; this.armed = true; }
  rearm(clearance) { if (clearance >= .65) this.armed = true; }
  hit(speed, time) {
    if (speed <= SOFT_IMPACT_SPEED || !this.armed) return null;
    if (time - this.lastHitAt > WALL_HIT_WINDOW_SECONDS) this.count = 0;
    this.armed = false;
    this.lastHitAt = time;
    this.count++;
    const stun = this.count >= WALL_HITS_FOR_STUN;
    if (stun) this.count = 0;
    return { count: this.count, stun };
  }
}

// Game time pauses with the race, so this window cannot expire under a pause menu.
export class KartProtection {
  constructor() { this.reset(); }
  reset() { this.until = -Infinity; }
  start(time) { this.until = time + KART_PROTECTION_SECONDS; }
  remaining(time) { return Math.max(0, this.until - time); }
  active(time) { return this.remaining(time) > 0; }
}
export function stunDuration(impactSpeed) {
  if (impactSpeed <= SOFT_IMPACT_SPEED) return 0;
  return .65 + 3.35 * Math.pow(clamp((impactSpeed - SOFT_IMPACT_SPEED) / 30, 0, 1), .9);
}

export class KartCollisionState {
  constructor() { this.reset(); }
  reset() { this.remaining = 0; this.duration = 0; this.grace = 0; this.chirpIn = 0; }
  start(speed) {
    const duration = stunDuration(speed);
    if (!duration || this.remaining > 0 || this.grace > 0) return false;
    this.remaining = this.duration = duration; this.chirpIn = 0;
    return true;
  }
  update(dt) {
    const elapsed = Math.max(0, dt), previous = this.remaining;
    this.remaining = Math.max(0, previous - elapsed);
    this.grace = previous > 0 && !this.remaining ? .7 : Math.max(0, this.grace - elapsed);
    this.chirpIn -= elapsed;
    if (!this.remaining) this.duration = 0;
  }
}

export function rivalContact(player, rival) {
  const dx = player.x - rival.x, dz = player.z - rival.z, distance = Math.hypot(dx, dz);
  if (distance < .001) return { closingSpeed: 0, enemyRam: false, playerRam: false };
  const nx = dx / distance, nz = dz / distance;
  const rivalToward = (rival.vx ?? -Math.sin(rival.heading) * rival.speed) * nx + (rival.vz ?? -Math.cos(rival.heading) * rival.speed) * nz;
  const playerAway = (-Math.sin(player.heading) * nx - Math.cos(player.heading) * nz) * player.speed;
  const closingSpeed = Math.max(0, rivalToward - playerAway);
  // A trailing player catching a slower kart cannot be mistaken for its attack.
  // Rear, side and head-on incoming rams count; gentle/departing contact does not.
  return { closingSpeed, enemyRam: rivalToward >= 3 && closingSpeed >= 3,
    playerRam: -playerAway >= 3 && closingSpeed >= 3 };
}

export const KART_CONTACT_DISTANCE = 2.75;

// Relative sweep prevents a fast ram from passing through a kart between frames.
export function kartContactSweep(playerFrom, playerTo, rivalFrom, rivalTo, radius = KART_CONTACT_DISTANCE) {
  const x = playerFrom.x - rivalFrom.x, z = playerFrom.z - rivalFrom.z;
  const dx = playerTo.x - rivalTo.x - x, dz = playerTo.z - rivalTo.z - z;
  const c = x * x + z * z - radius ** 2;
  let time = 0;
  if (c > 0) {
    const a = dx * dx + dz * dz, b = x * dx + z * dz, discriminant = b * b - a * c;
    if (a < 1e-10 || b >= 0 || discriminant < 0) return null;
    time = (-b - Math.sqrt(discriminant)) / a;
    if (time < 0 || time > 1) return null;
  }
  let nx = x + dx * time, nz = z + dz * time;
  let length = Math.hypot(nx, nz);
  if (length < .001) { nx = -dx; nz = -dz; length = Math.hypot(nx, nz); }
  if (length < .001) { nx = 1; nz = 0; length = 1; }
  return { time, nx: nx / length, nz: nz / length };
}

// Three overlapping circles along each body approximate rounded bumpers and
// sides. A longer interceptor can be struck at its bumper without making a
// safe pass beside it collide with an oversized circular hitbox.
export function vehicleContactSweep(playerFrom, playerTo, vehicleFrom, vehicleTo, {
  playerHeading, fromHeading, heading, length, width, padding = 0,
}) {
  const playerRadius = 2.35 / 2, vehicleRadius = Math.min(width, length) / 2;
  const playerReach = 3.5 / 2 - playerRadius, vehicleReach = Math.max(0, length / 2 - vehicleRadius);
  const offset = (point, angle, distance) => ({
    x: point.x - Math.sin(angle) * distance,
    z: point.z - Math.cos(angle) * distance,
  });
  let first = null;
  for (const p of [-playerReach, 0, playerReach]) for (const v of [-vehicleReach, 0, vehicleReach]) {
    const hit = kartContactSweep(
      offset(playerFrom, playerHeading, p), offset(playerTo, playerHeading, p),
      offset(vehicleFrom, fromHeading, v), offset(vehicleTo, heading, v),
      playerRadius + vehicleRadius + padding,
    );
    if (hit && (!first || hit.time < first.time)) first = hit;
  }
  return first;
}

export class KartRecoil {
  constructor() { this.reset(); }
  reset() { this.x = 0; this.z = 0; }
  kick(nx, nz, speed) {
    const strength = clamp(speed * .18, .8, 4.5);
    this.x = nx * strength; this.z = nz * strength;
  }
  step(dt) {
    const decay = Math.exp(-Math.max(0, dt) * 7);
    const movement = { x: this.x * (1 - decay) / 7, z: this.z * (1 - decay) / 7 };
    this.x *= decay; this.z *= decay;
    return movement;
  }
}
