import { FOOT_WEAPONS } from './kartFootWeapons.js';
export const BOOST_SECONDS = 6;
export const CRATE_RESPAWN_SECONDS = 14;
export const DRIVER_HEIGHT = 2.35;
export const ITEM_TYPES = Object.freeze({
  ...FOOT_WEAPONS,
  pistol: { name: "PISTOLA", charges: 0, color: "#83efe4", hex: 0x83efe4, speed: 94, range: 65, radius: .16 },
  fire: { name: "LLAMARADA", charges: 1, color: "#ff995c", hex: 0xff995c, speed: 38, range: 24, radius: 1.15 },
  water: { name: "PULSO DE AGUA", charges: 3, color: "#65dfff", hex: 0x65dfff, speed: 48, range: 38, radius: .72 },
  harpoon: { name: "ARPÓN ABISAL", charges: 0, color: "#76efff", hex: 0x76efff, speed: 84, range: 72, radius: .36 },
  shrapnel: { name: "METRALLA", charges: 3, color: "#ffdb8b", hex: 0xffdb8b, speed: 76, range: 52, radius: .22 },
  mine: { name: "MINAS ROJAS", charges: 3, color: "#ff5365", hex: 0xff5365 },
  bazooka: { name: "BAZUCA", charges: 1, color: "#ffca66", hex: 0xffca66, speed: 52, range: 58, radius: .72, blastRadius: 5.5 },
  health: { name: "VIDA", color: "#ff85c4", hex: 0xff85c4 },
  boost: { name: "TURBO", color: "#8affde", hex: 0x8affde },
});

export const CRATE_HALF_SIZE = .75;
export const CRATE_HEIGHT = .82;

const DEFAULT_CRATE_ROWS = [.035, .17, .33, .49, .64, .83];
const CASA_ROSADA_CRATE_ROWS = [
  { progress: .17, reward: "shrapnel" },
  { progress: .335, reward: "bazooka" },
  { progress: .51 },
  { progress: .68 },
  { progress: .88 },
];

export function crateStations(circuit = "city") {
  const rows = circuit === "casaRosada"
    ? CASA_ROSADA_CRATE_ROWS
    : DEFAULT_CRATE_ROWS.map(progress => ({ progress }));
  return rows.flatMap(({ progress, reward }, station) =>
    [-3.8, 0, 3.8].map(lane => ({ station, progress, lane, reward: reward || null })));
}

// Swept kart volume against a box resting on the road. Camera choice and
// frame rate do not affect pickup, even when a fast kart crosses in one step.
export function crateHitTime(previous, current, box, driverHeight = DRIVER_HEIGHT) {
  if (box.cooldown > 0) return null;
  const angle = box.body?.rotation.y ?? box.rotation ?? 0;
  const cosine = Math.cos(angle), sine = Math.sin(angle);
  const local = (point, y) => {
    const dx = point.x - box.x, dz = point.z - box.z;
    return [dx * cosine - dz * sine, point.y + (driverHeight + .2) / 2 - y, dx * sine + dz * cosine];
  };
  const start = local(previous, box.previousY ?? box.y), end = local(current, box.y);
  const bounds = [CRATE_HALF_SIZE + .68, CRATE_HALF_SIZE + (driverHeight - .2) / 2, CRATE_HALF_SIZE + .68];
  let enter = 0, leave = 1;
  for (let axis = 0; axis < 3; axis++) {
    const delta = end[axis] - start[axis];
    if (Math.abs(delta) < 1e-9) {
      if (Math.abs(start[axis]) > bounds[axis]) return null;
    } else {
      const t1 = (-bounds[axis] - start[axis]) / delta, t2 = (bounds[axis] - start[axis]) / delta;
      enter = Math.max(enter, Math.min(t1, t2)); leave = Math.min(leave, Math.max(t1, t2));
      if (enter > leave) return null;
    }
  }
  return enter <= 1 && leave >= 0 ? enter : null;
}

// Earliest point on a swept projectile against a target sphere. This prevents
// fast pellets from passing straight through targets between render frames.
export function segmentSphereHit(from, to, target, radius) {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  const ox = from.x - target.x, oy = from.y - target.y, oz = from.z - target.z;
  const c = ox * ox + oy * oy + oz * oz - radius * radius;
  if (c <= 0) return 0;
  const a = dx * dx + dy * dy + dz * dz;
  if (a < 1e-10) return null;
  const b = ox * dx + oy * dy + oz * dz, discriminant = b * b - a * c;
  if (discriminant < 0) return null;
  const t = (-b - Math.sqrt(discriminant)) / a;
  return t >= 0 && t <= 1 ? t : null;
}

// Swept projectile against the LED curtain. Its width is much greater than
// its depth, so a sphere would register hits meters before the visible wall.
export function segmentBarrierHit(from, to, center, tangent, halfWidth, height = 2.7) {
  const before = (from.x-center.x)*tangent.x + (from.z-center.z)*tangent.z;
  const after = (to.x-center.x)*tangent.x + (to.z-center.z)*tangent.z;
  const delta = after-before;
  if (Math.abs(delta) < 1e-9) return null;
  const t = (-4.12-before)/delta;
  if (t < 0 || t > 1) return null;
  const x = from.x + (to.x-from.x)*t-center.x;
  const z = from.z + (to.z-from.z)*t-center.z;
  const side = x*tangent.z-z*tangent.x;
  const y = from.y+(to.y-from.y)*t-center.y;
  return Math.abs(side) <= halfWidth && y >= 0 && y <= height ? t : null;
}

export function blastHits(center, target, radius) {
  const dx = center.x - target.x, dy = center.y - target.y, dz = center.z - target.z;
  return dx * dx + dy * dy + dz * dz <= radius * radius;
}

export class KartItemInventory {
  constructor(random = Math.random) { this.random = random; this.reset(); }
  reset() { this.stock = {}; this.selectedType = null; this.boostRemaining = 0; this.cooldown = 0; this.bag = []; }
  get weapon() {
    const ammo = this.stock[this.selectedType] || 0;
    return ammo ? { type: this.selectedType, ammo } : null;
  }
  get arsenal() {
    return Object.entries(this.stock).filter(([, ammo]) => ammo > 0).map(([type, ammo]) => ({ type, ammo }));
  }
  select(type) {
    if (!this.stock[type]) return false;
    this.selectedType = type; return true;
  }
  cycle() {
    const types = this.arsenal.map(item => item.type);
    if (types.length < 2) return false;
    this.selectedType = types[(types.indexOf(this.selectedType) + 1) % types.length];
    return true;
  }
  update(dt) {
    this.boostRemaining = Math.max(0, this.boostRemaining - dt);
    this.cooldown = Math.max(0, this.cooldown - dt);
  }
  draw() {
    if (!this.bag.length) {
      this.bag = ["fire", "water", "shrapnel", "mine", "bazooka", "health", "boost", "boost"];
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    return this.bag.pop();
  }
  award(type, health, maxHealth = 3) {
    // Full health converts to a useful reward instead of wasting the box.
    if (type === "health" && health >= maxHealth) type = "boost";
    if (type === "health") health = Math.min(maxHealth, health + 1);
    else if (type === "boost") this.boostRemaining = BOOST_SECONDS;
    else if (ITEM_TYPES[type]?.charges) {
      this.stock[type] = (this.stock[type] || 0) + ITEM_TYPES[type].charges;
      this.selectedType = type;
    }
    return { type, health };
  }
  fire() {
    const weapon = this.weapon;
    if (!weapon || this.cooldown > 0) return null;
    const type = weapon.type;
    this.stock[type]--;
    if (!this.stock[type]) {
      delete this.stock[type];
      this.selectedType = this.arsenal[0]?.type ?? null;
    }
    this.cooldown = type === "mine" ? .85 : type === "bazooka" ? .8 : type === "harpoon" ? .55 : type === "fire" ? .6 : .34;
    return type;
  }
}
