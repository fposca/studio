import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { neonBurguerBeacon } from './neonBurguerBeacon.js';
import { NEONBURGUER_LOT as lot } from './neonBurguerAccess.js';

const target = new Vector3(lot.doorX, 4.6, lot.z);
function cameraLookingAt(point) {
  const camera = new PerspectiveCamera(65, 16 / 9, .1, 500);
  camera.position.set(22, 5, 65); camera.lookAt(point); camera.updateMatrixWorld(); return camera;
}

test('a visible shop gets a marker at its projected facade with real distance', () => {
  const camera = cameraLookingAt(target), player = new Vector3(22, 0, 65);
  const beacon = neonBurguerBeacon(camera, player);
  assert.ok(Math.abs(beacon.x - 50) < .01); assert.ok(Math.abs(beacon.y - 50) < .01);
  assert.equal(beacon.offscreen, false); assert.equal(beacon.angle, 180);
  assert.equal(beacon.distance, Math.round(Math.hypot(lot.doorX - 22, lot.z - 65)));
});

test('the arrow tracks camera turns and remains onscreen when the shop is behind', () => {
  const camera = cameraLookingAt(target), player = camera.position;
  camera.rotateY(.9); camera.updateMatrixWorld();
  const side = neonBurguerBeacon(camera, player);
  assert.ok(side.x > 50); assert.ok(side.angle > 0 && side.angle < 180);
  camera.lookAt(22 - (lot.doorX - 22), 5, 65 - (lot.z - 65)); camera.updateMatrixWorld();
  const behind = neonBurguerBeacon(camera, player, 430, 900);
  assert.equal(behind.offscreen, true); assert.ok(Math.abs(behind.angle) > 90);
  assert.equal(behind.x, 50); assert.equal(behind.y, 24);
  assert.ok(behind.x >= 10 && behind.x <= 90); assert.ok(behind.y <= 70);
});

test('near-camera and landscape-mobile projections stay finite and clear of bottom controls', () => {
  const camera = cameraLookingAt(target); camera.position.copy(target); camera.updateMatrixWorld();
  const beacon = neonBurguerBeacon(camera, new Vector3(lot.doorX, 0, lot.z), 900, 430);
  for (const key of ['x', 'y', 'angle', 'distance']) assert.ok(Number.isFinite(beacon[key]));
  assert.ok(beacon.y >= 24 && beacon.y <= 56.1);
});
