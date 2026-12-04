import test from 'node:test';
import assert from 'node:assert/strict';
import { KartCoinPerks, KartOrbCharge, coinPerks, COIN_PERKS_KEY, ORB_CONFIG, ORB_COOLDOWN_SECONDS } from './kartCoinPerks.js';
import { KartItemInventory, ITEM_TYPES } from './kartItemRules.js';
import { getKartSkin, skinRecovery } from './kartSkins.js';
import { newPoliceState, damagePolice } from './kartThreatRules.js';
import { newFbiState, damageFbi } from './kartFbiRules.js';

const storage = total => {
  const values = new Map([[COIN_PERKS_KEY, JSON.stringify({ total })]]);
  return { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
};

test('coin rewards unlock at exact thresholds and persist across races and reloads', () => {
  const saved = storage(199), first = new KartCoinPerks(saved);
  assert.equal(first.state.maxHealth, 3);
  const heart = first.collect();
  assert.equal(heart.addedHearts, 1); assert.equal(heart.maxHealth, 4);
  assert.equal(first.collect().addedHearts, 0);
  const nextRace = new KartCoinPerks(saved);
  assert.equal(nextRace.state.total, 201); assert.equal(nextRace.state.maxHealth, 4);
  while (nextRace.state.total < 499) nextRace.collect();
  assert.equal(nextRace.state.maxHealth, 4);
  assert.equal(nextRace.collect().addedHearts, 1);
  while (nextRace.state.total < 599) nextRace.collect();
  assert.equal(nextRace.state.orbUnlocked, false);
  assert.equal(nextRace.collect().unlockedOrb, true);
  assert.equal(nextRace.collect().unlockedOrb, false);
  assert.deepEqual(new KartCoinPerks(saved).state, { total: 601, unlockedTotal: 601, maxHealth: 5, orbUnlocked: true, ledUnlocked: false, sideFlameUnlocked: false, next: { coins: 1000, label: 'Halo LED' } });
});

test('invalid saves cannot unlock rewards and blocked storage still tracks session coins', () => {
  for (const invalid of [null, -200, '600', NaN, Infinity]) assert.equal(coinPerks(invalid).maxHealth, 3);
  assert.equal(coinPerks(199.9).total, 199);
  const corrupt = new KartCoinPerks({ getItem: () => '{bad' }); assert.equal(corrupt.state.total, 0);
  const blocked = new KartCoinPerks({ getItem() { throw Error(); }, setItem() { throw Error(); } });
  for (let i = 0; i < 200; i++) blocked.collect();
  assert.equal(blocked.state.maxHealth, 4);
});

test('health crates and Zombie healing respect four and five hearts without reducing current health', () => {
  const inventory = new KartItemInventory();
  assert.deepEqual(inventory.award('health', 3, 5), { type: 'health', health: 4 });
  assert.deepEqual(inventory.award('health', 4.5, 5), { type: 'health', health: 5 });
  assert.equal(inventory.award('health', 5, 5).type, 'boost');
  assert.equal(inventory.award('water', 4, 5).health, 4);
  assert.equal(skinRecovery(4, 10, getKartSkin('zombie'), 5), 4.25);
  assert.equal(skinRecovery(3.9, 10, getKartSkin('zombie'), 4), 4);
  assert.equal(skinRecovery(4, 9, getKartSkin('zombie'), 5), 4);
});

test('tap fires the equipped weapon and holding charges one orb without consuming that weapon', () => {
  const charge = new KartOrbCharge();
  assert.equal(charge.update(.1, true, false).weapon, true);
  assert.equal(charge.update(.1, true, false).weapon, false);
  charge.update(0, false, false);
  assert.deepEqual(charge.update(.1, true, true), { weapon: false, orb: false, started: true });
  assert.equal(charge.update(0, false, true).weapon, true);
  assert.equal(charge.update(.5, true, true).orb, false);
  const fired = charge.update(.7, true, true);
  assert.equal(fired.orb, true); assert.equal(fired.weapon, false);
  assert.equal(charge.remaining, ORB_COOLDOWN_SECONDS);
  assert.equal(charge.update(21, true, true).orb, false, 'must release before rearming');
});

test('orb cannot fire again before 20 seconds; regular weapons work during cooldown', () => {
  const charge = new KartOrbCharge(); charge.update(1.2, true, true);
  charge.update(0, false, true);
  assert.equal(charge.update(19.9, true, true).weapon, true);
  assert.equal(charge.pending, false);
  charge.update(.11, false, true);
  assert.equal(charge.update(1.2, true, true).orb, true);
  assert.equal(charge.remaining, 20);
});

test('pause or lost focus cancels a partial hold without firing or bypassing cooldown', () => {
  const charge = new KartOrbCharge(); charge.update(.7, true, true); charge.cancel();
  assert.equal(charge.update(0, false, true).weapon, false);
  assert.equal(charge.charge, 0);
  charge.update(1.2, true, true); charge.cancel();
  assert.equal(charge.remaining, 20);
  assert.equal(charge.update(.1, true, true).orb, false);
});

test('orb has a larger blast than bazooka and defeats resistant enemies in one unique hit', () => {
  assert.ok(ORB_CONFIG.blastRadius > ITEM_TYPES.bazooka.blastRadius);
  assert.ok(ORB_CONFIG.range > ITEM_TYPES.bazooka.range);
  const vehicle = newPoliceState(2); vehicle.phase = 'chase';
  assert.equal(damagePolice(vehicle, 'orb:1', 2), true);
  assert.equal(vehicle.health, 0); assert.equal(damagePolice(vehicle, 'orb:1', 2), false);
  const fbi = newFbiState(); fbi.phase = 'advance'; fbi.health = 6;
  damageFbi(fbi, 'bazooka', 'rocket:1'); assert.equal(fbi.health, 3);
  fbi.health = 6;
  damageFbi(fbi, 'orb', 'orb:2'); assert.equal(fbi.health, 0);
});
