import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { advanceSteering } from "./kartHandling.js";
import { KartCamera } from "./KartCamera.js";

function rig() {
  const canvas = new EventTarget(); canvas.classList = { add() {}, remove() {} };
  return new KartCamera(new THREE.PerspectiveCamera(64, 1, .1, 280), canvas);
}

test("right turns toward +X, left toward -X; stopped wheels do not spin the kart", () => {
  for (const input of [-1, 1]) {
    let heading = 0, steering = 0, x = 0;
    for (let i = 0; i < 30; i++) {
      ({ heading, steering } = advanceSteering(heading, steering, input, 18, 1 / 60));
      x -= Math.sin(heading) * 18 / 60;
    }
    assert.ok(x * input > 1);
    assert.equal(advanceSteering(0, 0, input, 0, .1).heading, 0);
    assert.ok(advanceSteering(0, 0, input, -8, .1).heading * input > 0);
  }
});

test("camera projection preserves proportions on wide and mobile screens", () => {
  const r = rig();
  for (const [w, h] of [[1920, 1080], [800, 360], [390, 844]]) {
    r.resize(w, h);
    const m = r.camera.projectionMatrix.elements;
    assert.ok(Math.abs(m[0] * w - m[5] * h) < 1e-8);
  }
  r.dispose();
});

test("front view orbits outside the kart and recenter restores chase", () => {
  const r = rig(), position = new THREE.Vector3();
  r.update(1 / 60, position, 0); assert.ok(r.camera.position.z > 5);
  r.toggleFront();
  for (let i = 0; i < 100; i++) {
    r.update(1 / 60, position, 0);
    assert.ok(r.camera.position.distanceTo(r.target) > 9);
  }
  assert.ok(r.camera.position.z < -5);
  r.recenter(); for (let i = 0; i < 100; i++) r.update(1 / 60, position, 0);
  assert.ok(r.camera.position.z > 5); assert.equal(r.mode, "chase");
  r.dispose();
});

test("camera retracts before a solid wall", () => {
  const r = rig(), wall = new THREE.Box3(new THREE.Vector3(-10, 0, 4), new THREE.Vector3(10, 20, 5));
  r.update(.1, new THREE.Vector3(), 0, [wall]);
  assert.ok(r.camera.position.z < 4); assert.ok(!wall.containsPoint(r.camera.position));
  r.dispose();
});
