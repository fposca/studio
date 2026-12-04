import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceShopMotion, SHOP_WALK_SPEED } from './neonBurguerMovement.js';

test('NeonBoy eases into lateral movement and turns without snapping', () => {
  const start = { vx: 0, vz: 0, yaw: 0, blend: 0 };
  const first = advanceShopMotion(start, 0, 1, 1 / 60);
  assert.ok(first.vx > 0 && first.vx < SHOP_WALK_SPEED);
  assert.ok(first.yaw < 0 && first.yaw > -Math.PI / 2);
  assert.ok(first.blend > 0 && first.blend < 1);
  let walking = first;
  for (let i = 0; i < 60; i++) walking = advanceShopMotion(walking, 0, 1, 1 / 60);
  assert.ok(Math.abs(walking.vx - SHOP_WALK_SPEED) < .01);
  assert.ok(Math.abs(walking.yaw + Math.PI / 2) < .01);
  let stopping = walking;
  for (let i = 0; i < 15; i++) stopping = advanceShopMotion(stopping, 0, 0, 1 / 60);
  assert.ok(stopping.vx < walking.vx && stopping.blend < walking.blend);
});

test('diagonal input keeps the same top speed and turning uses the short arc', () => {
  let motion = { vx: 0, vz: 0, yaw: Math.PI - .1, blend: 0 };
  for (let i = 0; i < 90; i++) motion = advanceShopMotion(motion, -1, 1, 1 / 60);
  assert.ok(Math.abs(motion.speed - SHOP_WALK_SPEED) < .01);
  assert.ok(Math.abs(motion.vx - motion.vz) < .01);
  const next = advanceShopMotion({ ...motion, yaw: -Math.PI + .1 }, -1, -0.01, 1 / 60);
  assert.ok(Math.abs(next.yaw - (-Math.PI + .1)) < .3);
});
