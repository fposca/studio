import test from 'node:test';
import assert from 'node:assert/strict';
import { kartStickInput } from './kartTouchInput.js';
import { advanceSteering } from './kartHandling.js';

test('touch stick has a neutral dead zone and progressive steering', () => {
  assert.deepEqual(kartStickInput(0, 0, 32), { x: 0, y: 0, px: 0, py: 0 });
  assert.equal(kartStickInput(2, -2, 32).x, 0);
  const half = kartStickInput(16, 0, 32), full = kartStickInput(32, 0, 32);
  assert.ok(half.x > 0 && half.x < full.x); assert.equal(full.x, 1);
  assert.ok(kartStickInput(0, -32, 32).y < -.2);
  assert.ok(kartStickInput(0, 32, 32).y > .2);
});
test('dragging beyond the joystick remains bounded, including diagonals and invalid geometry', () => {
  const far = kartStickInput(-900, 900, 32);
  assert.ok(Math.hypot(far.px, far.py) <= 32.001);
  assert.ok(far.x >= -1 && far.y <= 1);
  assert.equal(kartStickInput(NaN, 10, 32).x, 0);
  assert.equal(kartStickInput(12, 10, 0).y, 0);
});
test('right and left joystick movements steer the kart in the expected directions', () => {
  const right = advanceSteering(0, 0, kartStickInput(32, 0, 32).x, 15, .05);
  const left = advanceSteering(0, 0, kartStickInput(-32, 0, 32).x, 15, .05);
  assert.ok(right.heading < 0); assert.ok(left.heading > 0);
  assert.ok(Math.abs(advanceSteering(0, 0, kartStickInput(16, 0, 32).x, 15, .05).heading) < Math.abs(right.heading));
});
