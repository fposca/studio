import { cleanFootLoadout, FOOT_WEAPONS } from './kartFootWeapons.js';
import { shopItem, MOUNT_STARTER_AMMO } from './NeonBurguerCatalog.js';
import { shopOffer } from './neonBurguerEquipment.js';
export const COIN_PERKS_KEY = 'neonkart-coin-perks-v1';
export const ORB_CHARGE_SECONDS = 1.2;
export const ORB_COOLDOWN_SECONDS = 20;
export const ORB_CONFIG = Object.freeze({ name: 'ORBE', hex: 0x99f4ff, speed: 64, range: 76, radius: 1.25, blastRadius: 9 });
export const COIN_MILESTONES = Object.freeze([
  { coins: 200, label: '4 corazones' },
  { coins: 500, label: '5 corazones' },
  { coins: 600, label: 'Poder exclusivo' },
  { coins: 1000, label: 'Halo LED' },
  { coins: 1500, label: 'Lanzallamas doble' },
]);

export function coinPerks(coins = 0, unlocked = coins) {
  const total = Number.isFinite(coins) ? Math.min(1e9, Math.max(0, Math.floor(coins))) : 0;
  const rewards = Number.isFinite(unlocked) ? Math.max(total, Math.min(1e9, Math.max(0, Math.floor(unlocked)))) : total;
  return { total, unlockedTotal: rewards, maxHealth: rewards >= 500 ? 5 : rewards >= 200 ? 4 : 3, orbUnlocked: rewards >= 600, ledUnlocked: rewards >= 1000, sideFlameUnlocked: rewards >= 1500,
    next: COIN_MILESTONES.find(m => rewards < m.coins) ?? null };
}

function browserStorage() { try { return globalThis.localStorage; } catch { return null; } }
function freshVehicle(value) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    ...cleanFootLoadout(source),
    motor: Number.isInteger(source.motor) ? Math.max(0, Math.min(3, source.motor)) : 0,
    wheels: Array.isArray(source.wheels) ? source.wheels.filter(id => ['jump', 'water', 'winter'].includes(id)) : [],
    wheel: ['jump', 'water', 'winter'].includes(source.wheel) && source.wheels?.includes(source.wheel) ? source.wheel : null,
    chains: source.chains === true,
    mounts: Array.isArray(source.mounts) ? source.mounts.filter(id => ['shrapnel', 'bazooka', 'water', 'harpoon'].includes(id)) : [],
    ammo: { shrapnel: Math.max(0, Math.min(40, Number.isInteger(source.ammo?.shrapnel) ? source.ammo.shrapnel : 0)), bazooka: Math.max(0, Math.min(2, Number.isInteger(source.ammo?.bazooka) ? source.ammo.bazooka : 0)), water: Math.max(0, Math.min(12, Number.isInteger(source.ammo?.water) ? source.ammo.water : 0)), harpoon: Math.max(0, Math.min(8, Number.isInteger(source.ammo?.harpoon) ? source.ammo.harpoon : 0)) },
    shields: Math.max(0, Math.min(9, Number.isInteger(source.shields) ? source.shields : 0)),
    cosmetics: Array.isArray(source.cosmetics) ? [...new Set(source.cosmetics.filter(id => ['neonSpoiler', 'holoCrown'].includes(id)))] : [],
    avatar: Array.isArray(source.avatar) ? [...new Set(source.avatar.filter(id => ['sprintBoots', 'jumpModule'].includes(id)))] : [],
  };
}

// One save contains the wallet, permanent rewards and vehicle equipment.
// Old v1 saves with only {total} migrate without losing unlocked perks.
export class KartCoinPerks {
  constructor(storage = browserStorage()) {
    this.storage = storage;
    let saved;
    try { saved = JSON.parse(storage?.getItem(COIN_PERKS_KEY) || 'null'); } catch { /* Fresh save. */ }
    this.total = coinPerks(saved?.total).total;
    this.unlockedTotal = Math.max(this.total, coinPerks(saved?.unlocked).total);
    this.vehicles = Object.create(null);
    this.starterGrants = Object.create(null);
    let migrated = false;
    if (saved?.vehicles && typeof saved.vehicles === 'object') {
      for (const [skinId, value] of Object.entries(saved.vehicles)) {
        if (!/^[a-z]+$/i.test(skinId)) continue;
        const vehicle = freshVehicle(value);
        const grants = Array.isArray(saved.starterGrants?.[skinId]) ? saved.starterGrants[skinId].filter(type => type in MOUNT_STARTER_AMMO) : [];
        for (const type of vehicle.mounts) {
          if (grants.includes(type)) continue;
          // Existing mounts without rounds receive their first magazine once.
          if (!vehicle.ammo[type]) vehicle.ammo[type] = MOUNT_STARTER_AMMO[type];
          grants.push(type);
          migrated = true;
        }
        this.vehicles[skinId] = vehicle;
        this.starterGrants[skinId] = [...new Set(grants)];
      }
    }
    if (migrated) this.persist();
  }
  get state() { return coinPerks(this.total, this.unlockedTotal); }
  vehicle(skinId = 'original') { return freshVehicle(this.vehicles[skinId]); }
  shopState(skinId = 'original') { return { balance: this.total, unlockedTotal: this.unlockedTotal, ...this.vehicle(skinId) }; }
  persist() {
    try { this.storage?.setItem(COIN_PERKS_KEY, JSON.stringify({ total: this.total, unlocked: this.unlockedTotal, vehicles: this.vehicles, starterGrants: this.starterGrants })); }
    catch { /* Session progress still works. */ }
  }
  collect(amount = 1) {
    const previous = this.state;
    const reward = Number.isSafeInteger(amount) && amount > 0 ? amount : 0;
    this.total = coinPerks(this.total + reward).total;
    this.unlockedTotal = Math.max(this.unlockedTotal, this.total);
    this.persist();
    const current = this.state;
    return { ...current, addedHearts: current.maxHealth - previous.maxHealth,
      unlockedOrb: current.orbUnlocked && !previous.orbUnlocked,
      unlockedLed: current.ledUnlocked && !previous.ledUnlocked,
      unlockedSideFlame: current.sideFlameUnlocked && !previous.sideFlameUnlocked };
  }
  purchase(itemId, skinId = 'original', { raceAmmo = null } = {}) {
    const item = shopItem(itemId);
    if (!item || !/^[a-z]+$/i.test(skinId)) return { ok: false, reason: 'Producto no disponible.' };
    const current = this.vehicle(skinId);
    const offer = shopOffer(item, current, this.total, raceAmmo);
    if (offer.action !== 'buy') return { ok: false, reason: offer.reason || 'Ya tenés este producto. Podés instalarlo gratis.' };
    if (item.kind === 'motor') current.motor = item.level;
    if (item.kind === 'wheel') { current.wheels.push(item.id); current.wheel = item.id; }
    if (item.kind === 'chains') current.chains = true;
    if (item.kind === 'mount') {
      current.mounts.push(item.weapon);
      this.starterGrants[skinId] = [...new Set([...(this.starterGrants[skinId] || []), item.weapon])];
      if (!raceAmmo) current.ammo[item.weapon] = Math.max(current.ammo[item.weapon], MOUNT_STARTER_AMMO[item.weapon]);
    }
    if (item.kind === 'footWeapon') { current.footWeapons.push(item.weapon); current.footAmmo[item.weapon] = FOOT_WEAPONS[item.weapon].starter; }
    if (item.kind === 'footAmmo') current.footAmmo[item.weapon] += item.amount;
    if (item.kind === 'shield') current.shields += item.amount;
    if (item.kind === 'cosmetic') current.cosmetics.push(item.id);
    if (item.kind === 'avatar') current.avatar.push(item.id);
    // Race deliveries go straight to the live inventory; menu purchases stay reserved.
    if (item.kind === 'ammo' && !raceAmmo) current.ammo[item.weapon] += item.amount;
    this.total -= item.price;
    this.vehicles[skinId] = current;
    this.persist();
    return { ok: true, item, balance: this.total, delivery: raceAmmo && (item.kind === 'ammo' || item.kind === 'mount') ? { weapon: item.weapon, amount: item.kind === 'mount' ? MOUNT_STARTER_AMMO[item.weapon] : item.amount } : null };
  }
  useFootAmmo(type, skinId = 'original') {
    const current = this.vehicle(skinId);
    if (!current.footWeapons.includes(type) || !(current.footAmmo[type] > 0)) return false;
    current.footAmmo[type]--;
    this.vehicles[skinId] = current; this.persist(); return true;
  }
  useShieldCharge(skinId = 'original') {
    const current = this.vehicle(skinId);
    if (!current.shields) return null;
    current.shields -= 1;
    this.vehicles[skinId] = current;
    this.persist();
    return current.shields;
  }
  equipWheel(wheel, skinId = 'original') {
    const current = this.vehicle(skinId);
    if (!/^[a-z]+$/i.test(skinId) || (wheel !== null && !current.wheels.includes(wheel))) return false;
    current.wheel = wheel; this.vehicles[skinId] = current; this.persist(); return true;
  }
  takeLoadout(skinId = 'original') {
    const current = this.vehicle(skinId), loadout = { ...current.ammo };
    current.ammo = { shrapnel: 0, bazooka: 0, water: 0, harpoon: 0 };
    this.vehicles[skinId] = current; this.persist();
    return loadout;
  }
}

// Tap uses the equipped weapon; a completed hold fires exactly one free orb.
export class KartOrbCharge {
  constructor() { this.reset(); }
  reset() { this.remaining = 0; this.cancel(); }
  cancel() { this.held = false; this.pending = false; this.charge = 0; }
  update(dt, pressed, unlocked) {
    const elapsed = Number.isFinite(dt) ? Math.max(0, dt) : 0;
    this.remaining = Math.max(0, this.remaining - elapsed);
    const event = { weapon: false, orb: false, started: false };
    if (pressed && !this.held) {
      this.pending = unlocked && this.remaining <= 0;
      event.started = this.pending;
      event.weapon = !this.pending;
    }
    if (pressed && this.pending) {
      this.charge = Math.min(ORB_CHARGE_SECONDS, this.charge + elapsed);
      if (this.charge + 1e-8 >= ORB_CHARGE_SECONDS) {
        event.orb = true; this.remaining = ORB_COOLDOWN_SECONDS; this.pending = false; this.charge = 0;
      }
    }
    if (!pressed) {
      event.weapon = this.held && this.pending;
      this.pending = false; this.charge = 0;
    }
    this.held = pressed;
    return event;
  }
  get state() { return { remaining: this.remaining, charge: this.charge / ORB_CHARGE_SECONDS }; }
}
