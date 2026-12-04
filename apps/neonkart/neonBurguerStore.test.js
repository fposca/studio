import test from 'node:test';
import assert from 'node:assert/strict';
import { KartCoinPerks, COIN_PERKS_KEY } from './kartCoinPerks.js';
import { motorFactor, wheelFactor } from './NeonBurguerCatalog.js';
import { canDrive, canWalkNearNeonBurguer, setActiveTrack } from './track.js';

function storage(initial) {
  const values = new Map(initial ? [[COIN_PERKS_KEY, JSON.stringify(initial)]] : []);
  return { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
}

test('old coin saves become a spendable balance while earned perks remain permanent', () => {
  const saved = storage({ total: 650 }), coins = new KartCoinPerks(saved);
  assert.equal(coins.state.orbUnlocked, true);
  assert.equal(coins.purchase('motor1').ok, true);
  assert.equal(coins.state.total, 530);
  assert.equal(coins.state.orbUnlocked, true);
  assert.equal(new KartCoinPerks(saved).shopState().motor, 1);
  assert.equal(new KartCoinPerks(saved).state.orbUnlocked, true);
  assert.equal(coins.purchase('motor1').ok, false);
});

test('buying upgrades does not erase earned coin milestones after reloading', () => {
  const saved = storage({ total: 1600 }), coins = new KartCoinPerks(saved);
  assert.equal(coins.purchase('motor1').ok, true);
  assert.equal(coins.purchase('motor2').ok, true);
  assert.equal(coins.purchase('motor3').ok, true);
  assert.equal(coins.state.total, 700);
  assert.equal(coins.state.unlockedTotal, 1600);
  assert.equal(coins.state.maxHealth, 5);
  assert.equal(coins.state.orbUnlocked, true);
  assert.equal(coins.state.ledUnlocked, true);
  assert.equal(coins.state.sideFlameUnlocked, true);
  assert.equal(coins.state.next, null);
  assert.equal(new KartCoinPerks(saved).state.unlockedTotal, 1600);
  assert.equal(new KartCoinPerks(saved).state.sideFlameUnlocked, true);
});

test('tiers, tires, weapon mounts and ammo validate cost and save per vehicle', () => {
  const saved = storage({ total: 2000 }), coins = new KartCoinPerks(saved);
  assert.equal(coins.purchase('motor2').ok, false);
  assert.equal(coins.purchase('motor1').ok, true);
  assert.equal(coins.purchase('motor2').ok, true);
  assert.equal(coins.purchase('winter').ok, true);
  assert.equal(coins.purchase('water').ok, true);
  assert.equal(coins.equipWheel('winter'), true);
  assert.equal(coins.shopState().wheel, 'winter');
  assert.equal(coins.purchase('bazookaAmmo').ok, false);
  assert.equal(coins.purchase('bazookaMount').ok, true);
  assert.equal(coins.purchase('bazookaAmmo').ok, true);
  assert.equal(coins.purchase('bazookaAmmo').ok, false, 'two rockets are the prepared limit');
  assert.equal(coins.vehicle('fast').motor, 0, 'a second kart has its own configuration');
  const reloaded = new KartCoinPerks(saved);
  assert.equal(reloaded.vehicle('original').motor, 2);
  assert.equal(reloaded.vehicle('original').wheel, 'winter');
  assert.deepEqual(reloaded.takeLoadout(), { shrapnel: 0, bazooka: 2, water: 0, harpoon: 0 });
  assert.deepEqual(new KartCoinPerks(saved).takeLoadout(), { shrapnel: 0, bazooka: 0, water: 0, harpoon: 0 });
});

test('upgrades trade off speed by terrain and the shop lane stays off the race road', () => {
  assert.ok(motorFactor(3) > motorFactor(0));
  assert.ok(wheelFactor('winter', 'glacier') > wheelFactor('winter', 'city'));
  assert.ok(wheelFactor('water', 'underwater') > wheelFactor('water', 'city'));
  setActiveTrack('city');
  assert.equal(canDrive(31, 83.5), true, 'the turnoff joins the east racing ribbon');
  assert.equal(canDrive(75, 103.3), true, 'the pickup window is reachable');
  assert.equal(canDrive(58, 99), false, 'the building footprint is not driveable');
  assert.equal(canWalkNearNeonBurguer(46.7, 99), true);
});
