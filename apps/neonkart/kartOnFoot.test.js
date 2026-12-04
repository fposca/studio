import test from 'node:test';
import assert from 'node:assert/strict';
import { ON_FOOT, canLeaveKart, canEnterKart, footMotion, footUpgradeMultiplier, footJumpImpulse, kickInReach, advanceFootAttack } from './kartOnFootRules.js';
import { KartItemInventory } from './kartItemRules.js';

test('the original, ice-cream, yellow and zombie karts can exit only while loaded, grounded and racing', () => {
  for (const skin of ['original', 'icecream', 'fast', 'zombie']) {
    assert.equal(canLeaveKart(skin, 'race', 0, true), true);
    for (const mode of ['menu', 'pause', 'countdown', 'win', 'over']) assert.equal(canLeaveKart(skin, mode, 0, true), false);
    assert.equal(canLeaveKart(skin, 'race', 1, true), false);
    assert.equal(canLeaveKart(skin, 'race', 0, false), false);
  }
  for (const skin of ['roman', 'toilet', 'monster', 'morgue', 'missing', '__proto__']) assert.equal(canLeaveKart(skin, 'race', 0, true), false);
});
test('entering requires being near the parked kart and on the ground', () => {
  assert.equal(canEnterKart(2, 'race', 0), true);
  assert.equal(canEnterKart(ON_FOOT.enterDistance + .01, 'race', 0), false);
  assert.equal(canEnterKart(1, 'pause', 0), false);
  assert.equal(canEnterKart(1, 'race', .6), false);
});
test('walking is camera relative, strafes and normalizes diagonals', () => {
  assert.deepEqual(footMotion(0, -1, 0, false), { x: 0, z: -ON_FOOT.walkSpeed });
  assert.equal(footMotion(1, 0, 0, false).x, ON_FOOT.walkSpeed);
  assert.ok(footMotion(0, -1, Math.PI / 2, false).x < -5);
  const diagonal = footMotion(1, -1, .8, true);
  assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.z) - ON_FOOT.runSpeed) < 1e-8);
  assert.equal(Math.hypot(...Object.values(footMotion(1, -1, 0, true, 0))), 0);
});
test('kicks cannot hit enemies behind, out of reach or overhead', () => {
  const origin = { x: 0, y: 0, z: 0 };
  assert.equal(kickInReach(origin, { x: 0, y: 0, z: -2 }, 0), true);
  assert.equal(kickInReach(origin, { x: 0, y: 0, z: 2 }, 0), false);
  assert.equal(kickInReach(origin, { x: 4, y: 0, z: -1 }, 0), false);
  assert.equal(kickInReach(origin, { x: 0, y: 4, z: -1 }, 0), false);
});
test('animation marker hits once even with large frames and does not advance on pause', () => {
  const attack = { duration: .8, marker: .48, elapsed: 0, emitted: false };
  assert.equal(advanceFootAttack(attack, .2).emit, false);
  assert.equal(advanceFootAttack(attack, 0).emit, false);
  assert.equal(attack.elapsed, .2);
  assert.equal(advanceFootAttack(attack, .3).emit, true);
  assert.equal(advanceFootAttack(attack, 1).emit, false);
  assert.equal(advanceFootAttack(attack, 0).finished, true);
});
test('the on-foot pistol is not an inventory weapon or a random crate reward', () => {
  const inventory = new KartItemInventory();
  assert.equal(inventory.select('pistol'), false);
  for (let i = 0; i < 150; i++) assert.notEqual(inventory.draw(), 'pistol');
  assert.equal(inventory.weapon, null);
});

test('premium boots affect sprint only and jump module increases actual jump height by 30 percent', () => {
  const upgrades = ['sprintBoots', 'jumpModule'];
  assert.equal(footUpgradeMultiplier(upgrades, false), 1);
  assert.equal(footUpgradeMultiplier(upgrades, true), 1.25);
  const normal = footMotion(0, 1, 0, true);
  const upgraded = footMotion(0, 1, 0, true, footUpgradeMultiplier(upgrades, true));
  assert.ok(Math.abs(Math.hypot(upgraded.x, upgraded.z) / Math.hypot(normal.x, normal.z) - 1.25) < 1e-10);
  assert.ok(Math.abs((footJumpImpulse(upgrades) / footJumpImpulse([])) ** 2 - 1.3) < 1e-10);
});
