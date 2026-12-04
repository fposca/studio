import test from 'node:test';
import assert from 'node:assert/strict';
import { footControls, footLook, footMotion } from './kartOnFootRules.js';

test('A/D and left/right arrows turn without strafing; Z/X keep lateral movement available', () => {
  for (const key of ['KeyA', 'ArrowLeft']) assert.deepEqual(footControls(new Set([key, 'KeyW'])), { turn: 1, x: 0, y: -1 });
  for (const key of ['KeyD', 'ArrowRight']) assert.deepEqual(footControls(new Set([key])), { turn: -1, x: 0, y: 0 });
  assert.deepEqual(footControls(new Set(['KeyZ', 'KeyW'])), { turn: 0, x: -1, y: -1 });
  assert.deepEqual(footControls(new Set(['KeyX', 'ArrowDown'])), { turn: 0, x: 1, y: 1 });
  assert.equal(footControls(new Set(['KeyA', 'ArrowLeft'])).turn, 1);
  assert.equal(footControls(new Set(['KeyA', 'KeyD'])).turn, 0);
});

test('orbit can reach the front and circle the character without changing his heading or movement', () => {
  const initial = { yaw: .7, orbitYaw: 0, pitch: 0 };
  const front = footLook('third', initial, Math.PI / .006, 0);
  assert.equal(front.yaw, initial.yaw);
  assert.ok(Math.abs(front.orbitYaw + Math.PI) < 1e-8);
  assert.deepEqual(footMotion(0, -1, front.yaw, false), footMotion(0, -1, initial.yaw, false));
  const back = footLook('third', front, Math.PI / .006, 0);
  assert.equal(back.yaw, initial.yaw);
  assert.ok(Math.abs(back.orbitYaw + Math.PI * 2) < 1e-8);
});

test('first person mouse look turns the player, while orbit pitch stays above the ground', () => {
  const look = { yaw: 1, orbitYaw: Math.PI, pitch: 0 };
  const first = footLook('first', look, 100, 100);
  assert.ok(Math.abs(first.yaw - .68) < 1e-8);
  assert.equal(first.orbitYaw, 0);
  assert.equal(footLook('third', look, 0, -10000).pitch, .3);
  assert.equal(footLook('third', look, 0, 10000).pitch, -.95);
});
