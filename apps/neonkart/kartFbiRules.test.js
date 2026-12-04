import test from 'node:test';
import assert from 'node:assert/strict';
import { activateFbi, damageFbi, fbiAim, fbiShotMarkers, FBI_MAX_HEALTH, newFbiState, recordFbiRam } from './kartFbiRules.js';

function wanted() {
  const state = newFbiState();
  for (let i = 0; i < 5; i++) recordFbiRam(state, { kind: 'elder' }, true, null);
  return state;
}

test('FBI responds to five distinct player runovers, excluding weapons and nonhuman/vehicle targets', () => {
  const s = newFbiState(), victim = { kind: 'cleaner' };
  for (const kind of ['snowman', 'police', 'fbi', 'vendeajo']) recordFbiRam(s, { kind }, true, null);
  recordFbiRam(s, victim, false, null); recordFbiRam(s, victim, true, 'water');
  assert.equal(s.rams, 0);
  recordFbiRam(s, victim, true, null); recordFbiRam(s, victim, true, null);
  for (const kind of ['elder', 'linyera', 'wheelchair']) recordFbiRam(s, { kind }, true, null);
  assert.equal(s.rams, 4); assert.equal(activateFbi(s), false);
  recordFbiRam(s, { kind: 'saladino' }, true, null);
  assert.equal(activateFbi(s, false), false); assert.equal(activateFbi(s), true);
  assert.equal(s.health, 6); assert.equal(s.rams, 0); assert.equal(activateFbi(s), false);
});

test('armor takes six independent hits and shotgun pellets cannot multiply one attack', () => {
  const s = wanted(); activateFbi(s);
  for (let i = 0; i < 5; i++) damageFbi(s, 'shrapnel', 'weapon:1');
  assert.equal(s.health, FBI_MAX_HEALTH - 1);
  for (let i = 2; i <= 5; i++) damageFbi(s, i % 2 ? null : 'water', `attack:${i}`);
  assert.equal(s.health, 1); assert.notEqual(s.phase, 'down');
  assert.equal(damageFbi(s, 'fire', 'last'), true); assert.equal(s.phase, 'down');
  assert.equal(damageFbi(s, 'fire', 'after-death'), false);
});

test('bazooka and mine damage remain deduplicated and respect defeat/cooldown', () => {
  const s = wanted(); activateFbi(s);
  damageFbi(s, 'bazooka', 'rocket'); damageFbi(s, 'bazooka', 'rocket');
  assert.equal(s.health, 3);
  damageFbi(s, 'mine', 'mine'); assert.equal(s.health, 1);
  damageFbi(s, null, 'ram'); assert.equal(s.health, 0);
  s.rams = 5; s.phase = 'idle'; s.cooldown = 12;
  assert.equal(activateFbi(s), false); s.cooldown = 0;
  assert.equal(activateFbi(s), true); assert.equal(s.health, FBI_MAX_HEALTH);
});

test('fire events cross animation markers once, at any frame rate, including a long frame', () => {
  for (const fps of [20, 30, 60, 144]) {
    const events = [];
    for (let t = 0; t < 3; t += 3 / (fps * 1.35)) events.push(...fbiShotMarkers(t, Math.min(3, t + 3 / (fps * 1.35)), 3));
    assert.deepEqual(events, [.12, .28, .48]);
  }
  assert.deepEqual(fbiShotMarkers(0, 2, 3), [.12, .28, .48]);
  assert.deepEqual(fbiShotMarkers(.36, .84, 3), [.28]);
  assert.deepEqual(fbiShotMarkers(1, 1, 3), []);
});

test('aim predicts kart velocity and height but leaves a fixed, dodgeable trajectory', () => {
  const from = { x: 0, y: 1.4, z: 0 }, player = { x: 0, y: 2, z: -43 };
  const target = fbiAim(from, player, { x: 10, z: -20 });
  assert.ok(Math.abs(target.x - 4.6) < 1e-8); assert.equal(target.y, 3); assert.equal(target.z, -52.2);
  assert.deepEqual(player, { x: 0, y: 2, z: -43 });
  assert.deepEqual(fbiAim(from, player, { x: 0, z: 0 }), { x: 0, y: 3, z: -43 });
});
