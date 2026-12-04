import test from 'node:test';
import assert from 'node:assert/strict';
import { KartCoinPerks, COIN_PERKS_KEY } from './kartCoinPerks.js';
import { NEONBURGUER_CATALOG, shopItem, motorFactor, wheelFactor } from './NeonBurguerCatalog.js';
import { shopOffer } from './neonBurguerEquipment.js';
import { canRaceOnCircuit, requiresSnowChains } from './kartIceAccess.js';

function setup(balance = 20000) {
  const data = new Map([[COIN_PERKS_KEY, JSON.stringify({ total: balance })]]);
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  return { coins: new KartCoinPerks(storage), storage };
}

test('every catalog purchase charges once, installs on the selected vehicle and survives reload', () => {
  const { coins, storage } = setup();
  for (const item of NEONBURGUER_CATALOG) assert.equal(coins.purchase(item.id, 'fast').ok, true, item.id);
  const reloaded = new KartCoinPerks(storage);
  assert.equal(reloaded.total, 20000 - NEONBURGUER_CATALOG.reduce((sum, item) => sum + item.price, 0));
  assert.deepEqual(reloaded.vehicle('fast'), {
    footWeapons: ['shotgun', 'flamethrower', 'rocketLauncher'], footAmmo: { shotgun: 12, flamethrower: 12, rocketLauncher: 4 },
    motor: 3, wheels: ['jump', 'water', 'winter'], wheel: 'winter', chains: true,
    mounts: ['shrapnel', 'bazooka', 'water', 'harpoon'], ammo: { shrapnel: 20, bazooka: 2, water: 6, harpoon: 4 },
    shields: 3, cosmetics: ['neonSpoiler', 'holoCrown'], avatar: ['sprintBoots', 'jumpModule'],
  });
  assert.deepEqual(reloaded.vehicle(), { footWeapons: [], footAmmo: { shotgun: 0, flamethrower: 0, rocketLauncher: 0 }, motor: 0, wheels: [], wheel: null, chains: false, mounts: [], ammo: { shrapnel: 0, bazooka: 0, water: 0, harpoon: 0 }, shields: 0, cosmetics: [], avatar: [] });
  assert.equal(reloaded.state.sideFlameUnlocked, true, 'spending does not revoke a previously unlocked reward');
});

test('snow chains unlock both frozen circuits for the purchased vehicle and survive wheel changes', () => {
  const { coins, storage } = setup(500);
  assert.equal(requiresSnowChains('glacier'), true);
  assert.equal(requiresSnowChains('sevenLakes'), true);
  assert.equal(canRaceOnCircuit('city', coins.vehicle()), true);
  assert.equal(canRaceOnCircuit('glacier', coins.vehicle()), false);
  assert.equal(coins.purchase('winter').ok, true);
  assert.equal(canRaceOnCircuit('glacier', coins.vehicle()), false, 'winter tires alone do not unlock the circuit');
  assert.equal(coins.purchase('snowChains').ok, true);
  assert.equal(coins.total, 120);
  assert.equal(canRaceOnCircuit('glacier', coins.vehicle()), true);
  assert.equal(canRaceOnCircuit('sevenLakes', coins.vehicle()), true);
  assert.equal(canRaceOnCircuit('glacier', coins.vehicle('fast')), false, 'each vehicle needs its own chains');
  assert.equal(shopOffer(shopItem('snowChains'), coins.vehicle(), coins.total).action, 'installed');
  assert.equal(coins.purchase('snowChains').ok, false);
  assert.equal(coins.equipWheel(null), true);
  assert.equal(canRaceOnCircuit('glacier', new KartCoinPerks(storage).vehicle()), true);
});

test('invalid purchases never alter the wallet or equipped items', () => {
  const { coins, storage } = setup(150);
  const unchanged = id => {
    const before = storage.getItem(COIN_PERKS_KEY);
    assert.equal(coins.purchase(id).ok, false, id);
    assert.equal(storage.getItem(COIN_PERKS_KEY), before, id);
  };
  unchanged('motor2'); unchanged('bazookaAmmo'); unchanged('missing');
  assert.equal(coins.purchase('motor1').ok, true);
  unchanged('motor1'); unchanged('winter'); unchanged('motor3');
  assert.equal(coins.total, 30);
  assert.equal(coins.vehicle().motor, 1);
});

test('owned tires and factory tires can be installed for free with no balance', () => {
  const { coins, storage } = setup(300);
  coins.purchase('jump'); coins.purchase('winter');
  assert.equal(coins.total, 0);
  assert.equal(shopOffer(shopItem('jump'), coins.vehicle(), 0).action, 'equip');
  assert.equal(coins.equipWheel('jump'), true);
  assert.equal(coins.equipWheel('water'), false, 'unowned wheels cannot be installed');
  assert.equal(coins.equipWheel('jump', 'fast'), false, 'ownership belongs to each vehicle');
  assert.equal(coins.equipWheel(null), true);
  assert.equal(new KartCoinPerks(storage).vehicle().wheel, null);
  assert.equal(coins.equipWheel('winter'), true);
  assert.equal(new KartCoinPerks(storage).vehicle().wheel, 'winter');
  assert.equal(coins.total, 0);
});

test('menu ammunition is capped, reserved and delivered exactly once at race start', () => {
  const { coins, storage } = setup();
  coins.purchase('shrapnelMount'); coins.purchase('bazookaMount');
  for (let i = 0; i < 3; i++) assert.equal(coins.purchase('shrapnelAmmo').ok, true);
  for (let i = 0; i < 1; i++) assert.equal(coins.purchase('bazookaAmmo').ok, true);
  const balance = coins.total;
  assert.equal(coins.purchase('shrapnelAmmo').ok, false);
  assert.equal(coins.purchase('bazookaAmmo').ok, false);
  assert.equal(coins.total, balance);
  assert.deepEqual(new KartCoinPerks(storage).takeLoadout(), { shrapnel: 40, bazooka: 2, water: 0, harpoon: 0 });
  assert.deepEqual(new KartCoinPerks(storage).takeLoadout(), { shrapnel: 0, bazooka: 0, water: 0, harpoon: 0 });
});

test('drive-through deliveries use live ammo limits and preserve future reserved ammunition', () => {
  const { coins, storage } = setup();
  coins.purchase('shrapnelMount'); coins.purchase('bazookaMount');
  coins.purchase('shrapnelAmmo'); // Separate reserve for the next race.
  const raceAmmo = { shrapnel: 30, bazooka: 1, flame: 3 };
  for (const id of ['shrapnelAmmo', 'bazookaAmmo']) {
    const result = coins.purchase(id, 'original', { raceAmmo });
    assert.equal(result.ok, true);
    assert.equal(result.delivery.weapon, shopItem(id).weapon);
    raceAmmo[result.delivery.weapon] += result.delivery.amount;
  }
  assert.deepEqual(raceAmmo, { shrapnel: 40, bazooka: 2, flame: 3 });
  const balance = coins.total;
  assert.equal(coins.purchase('shrapnelAmmo', 'original', { raceAmmo }).ok, false);
  assert.equal(coins.purchase('bazookaAmmo', 'original', { raceAmmo }).ok, false);
  assert.equal(coins.total, balance);
  assert.deepEqual(new KartCoinPerks(storage).vehicle().ammo, { shrapnel: 20, bazooka: 1, water: 0, harpoon: 0 });
  raceAmmo.shrapnel = 31;
  assert.equal(coins.purchase('shrapnelAmmo', 'original', { raceAmmo }).ok, false, 'a full ten-round pack must fit');
  raceAmmo.shrapnel = 30;
  assert.equal(coins.purchase('shrapnelAmmo', 'original', { raceAmmo }).ok, true);
});

test('catalog offers agree with purchase validation and installed state', () => {
  const { coins } = setup();
  for (const id of ['motor2', 'bazookaAmmo']) assert.equal(shopOffer(shopItem(id), coins.vehicle(), coins.total).disabled, true);
  coins.purchase('motor1'); coins.purchase('bazookaMount');
  for (const id of ['motor1', 'bazookaMount']) assert.equal(shopOffer(shopItem(id), coins.vehicle(), coins.total).action, 'installed');
  assert.equal(shopOffer(shopItem('motor2'), coins.vehicle(), coins.total).action, 'buy');
  assert.equal(shopOffer(shopItem('bazookaAmmo'), coins.vehicle(), coins.total, { bazooka: 2 }).disabled, true);
  assert.equal(shopOffer(shopItem('bazookaAmmo'), coins.vehicle(), coins.total, { bazooka: 1 }).action, 'buy');
  assert.equal(shopOffer(shopItem('winter'), coins.vehicle(), 159).disabled, true);
});

test('motor performance matches advertised bonuses and tire terrain effects remain distinct', () => {
  [1, 1.06, 1.11, 1.16].forEach((factor, level) => assert.ok(Math.abs(motorFactor(level) / motorFactor(0) - factor) < 1e-10));
  assert.equal(wheelFactor(null, 'city'), 1);
  assert.equal(wheelFactor('jump', 'city'), .95);
  assert.equal(wheelFactor('water', 'underwater'), 1.15);
  assert.equal(wheelFactor('water', 'city'), .96);
  assert.equal(wheelFactor('winter', 'sevenLakes'), 1.04);
  assert.equal(wheelFactor('winter', 'glacier'), 1.04);
  assert.equal(wheelFactor('winter', 'city'), .96);
});

test('premium underwater weapons require mounts, cap ammo and survive a save reload', () => {
  const { coins, storage } = setup(5000);
  assert.equal(coins.purchase('harpoonAmmo').ok, false);
  assert.equal(coins.purchase('waterAmmo').ok, false);
  assert.equal(coins.purchase('harpoonMount').ok, true);
  assert.equal(coins.purchase('waterMount').ok, true);
  for (let i = 0; i < 3; i++) assert.equal(coins.purchase('harpoonAmmo').ok, true);
  for (let i = 0; i < 3; i++) assert.equal(coins.purchase('waterAmmo').ok, true);
  assert.equal(coins.purchase('harpoonAmmo').ok, false);
  assert.equal(coins.purchase('waterAmmo').ok, false);
  assert.deepEqual(new KartCoinPerks(storage).takeLoadout(), { shrapnel: 0, bazooka: 0, water: 12, harpoon: 8 });
  assert.deepEqual(new KartCoinPerks(storage).takeLoadout(), { shrapnel: 0, bazooka: 0, water: 0, harpoon: 0 });
});

test('premium cosmetic and walking upgrades are permanent and isolated per vehicle', () => {
  const { coins, storage } = setup(10000);
  for (const id of ['neonSpoiler', 'holoCrown', 'sprintBoots', 'jumpModule']) assert.equal(coins.purchase(id, 'zombie').ok, true);
  assert.equal(coins.purchase('sprintBoots', 'zombie').ok, false);
  const loaded = new KartCoinPerks(storage);
  assert.deepEqual(loaded.vehicle('zombie').cosmetics, ['neonSpoiler', 'holoCrown']);
  assert.deepEqual(loaded.vehicle('zombie').avatar, ['sprintBoots', 'jumpModule']);
  assert.deepEqual(loaded.vehicle('original').avatar, []);
});

test('old mounts receive one free magazine without being refilled on reload', () => {
  const data = new Map([[COIN_PERKS_KEY, JSON.stringify({
    total: 0, vehicles: { original: { mounts: ['shrapnel', 'water'], ammo: { shrapnel: 0, water: 0 } } },
  })]]);
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  const migrated = new KartCoinPerks(storage);
  assert.equal(migrated.total, 0);
  assert.deepEqual(migrated.takeLoadout(), { shrapnel: 10, bazooka: 0, water: 3, harpoon: 0 });
  assert.deepEqual(new KartCoinPerks(storage).takeLoadout(), { shrapnel: 0, bazooka: 0, water: 0, harpoon: 0 });
});

test('a mount bought during a race delivers its starter magazine immediately', () => {
  const { coins, storage } = setup(1000);
  const result = coins.purchase('shrapnelMount', 'original', { raceAmmo: {} });
  assert.equal(result.ok, true);
  assert.deepEqual(result.delivery, { weapon: 'shrapnel', amount: 10 });
  assert.equal(new KartCoinPerks(storage).vehicle().ammo.shrapnel, 0);
});


test('shield packs are expensive three-hit consumables and unused charges survive races', () => {
  const { coins, storage } = setup(3000);
  assert.equal(coins.purchase('shieldPack', 'fast').ok, true);
  assert.equal(coins.total, 2100);
  assert.equal(coins.vehicle('fast').shields, 3);
  assert.equal(coins.vehicle('original').shields, 0);
  assert.equal(coins.useShieldCharge('fast'), 2);
  assert.equal(new KartCoinPerks(storage).vehicle('fast').shields, 2);
  new KartCoinPerks(storage).takeLoadout('fast');
  assert.equal(new KartCoinPerks(storage).vehicle('fast').shields, 2);
  assert.equal(coins.purchase('shieldPack', 'fast').ok, true);
  assert.equal(coins.purchase('shieldPack', 'fast').ok, true);
  assert.equal(coins.vehicle('fast').shields, 8);
  const balance = coins.total;
  assert.equal(shopOffer(shopItem('shieldPack'), coins.vehicle('fast'), balance).action, 'blocked');
  assert.equal(coins.purchase('shieldPack', 'fast').ok, false);
  assert.equal(coins.total, balance);
  for (let i = 7; i >= 0; i--) assert.equal(coins.useShieldCharge('fast'), i);
  assert.equal(coins.useShieldCharge('fast'), null);
  assert.equal(new KartCoinPerks(storage).vehicle('fast').shields, 0);
});
