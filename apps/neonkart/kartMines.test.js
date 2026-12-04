import test from 'node:test';
import assert from 'node:assert/strict';
import { mineTriggerTime, mineBlastHits, MINE_ARM_SECONDS, MINE_LIFE_SECONDS } from './kartMineRules.js';

const point = (x, y = 0, z = 0) => ({ x, y, z });
const mine = (age = 1) => ({ position: point(0), age });

test('a fast kart triggers an armed mine even when both frame endpoints miss it', () => {
  const time = mineTriggerTime(mine(), point(-6), point(6), .05);
  assert.ok(time > .3 && time < .5);
  assert.equal(mineTriggerTime(mine(), point(-6,0,3), point(6,0,3), .05), null);
});

test('a mine arms in simulation time, including the armed fraction of a frame', () => {
  assert.equal(mineTriggerTime(mine(0), point(0), point(0), .05), null);
  assert.equal(mineTriggerTime(mine(), point(0), point(0), 0), null);
  const age = MINE_ARM_SECONDS - .025;
  assert.ok(Math.abs(mineTriggerTime(mine(age), point(0), point(0), .05) - .5) < 1e-8);
  assert.equal(mineTriggerTime(mine(age), point(0), point(8), .05), null);
  assert.equal(mineTriggerTime(mine(MINE_LIFE_SECONDS), point(0), point(0), .05), null);
});

test('jumping clears a mine but landing on it and ground sweeps detonate it', () => {
  assert.equal(mineTriggerTime(mine(), point(-4,1.4), point(4,1.4), .05), null);
  assert.notEqual(mineTriggerTime(mine(), point(0,1.2), point(0,.3), .05), null);
  assert.equal(mineTriggerTime(mine(), point(-4,.1), point(4,2), .05), null);
  assert.notEqual(mineTriggerTime(mine(), point(-4,0), point(4,0), .05), null);
});

test('blast radius has no owner immunity and uses positions at the impact instant', () => {
  for (const id of ['player','rival']) {
    const actor = { id, from: point(-8), to: point(8) };
    assert.equal(mineBlastHits(point(0), actor, .5), true);
    assert.equal(mineBlastHits(point(0), actor, 1), false);
  }
  assert.equal(mineBlastHits(point(0), {from:point(0,1.6),to:point(0,1.6)}, .5), false);
});

test('vehicle footprints arm a planted mine when wheels pass over it', () => {
  const planted = mine();
  // The center of these vehicles misses the old 1.35 m point trigger.
  assert.equal(mineTriggerTime(planted, point(-4, 0, 2.55), point(4, 0, 2.55), .05), null);
  assert.notEqual(mineTriggerTime(planted, point(-4, 0, 2.55), point(4, 0, 2.55), .05, 1.3), null);
  assert.notEqual(mineTriggerTime(planted, point(-4, 0, 2.8), point(4, 0, 2.8), .05, 1.5), null);
  assert.equal(mineTriggerTime(planted, point(-4, 0, 3.1), point(4, 0, 3.1), .05, 1.5), null);
  // A stationary player remains outside their own mine's trigger at drop distance.
  assert.equal(mineTriggerTime(planted, point(0, 0, 2.6), point(0, 0, 2.6), .05, 1.1), null);
});

test('the blast reaches an enemy touched at its outer body edge, but not a jumping kart', () => {
  const police = { from: point(4.2), to: point(4.2), radius: 1.5 };
  assert.equal(mineBlastHits(point(0), police, 0), true);
  assert.equal(mineBlastHits(point(0), { ...police, from: point(5), to: point(5) }, 0), false);
  assert.equal(mineBlastHits(point(0), { ...police, from: point(4.2, 1.6), to: point(4.2, 1.6) }, 0), false);
});
