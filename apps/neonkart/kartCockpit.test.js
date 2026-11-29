import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { KartCamera } from "./KartCamera.js";
import { drivingReadout } from "./KartCockpit.js";

function rig() {
  const canvas = new EventTarget(); canvas.classList = { add() {}, remove() {} };
  return new KartCamera(new THREE.PerspectiveCamera(64, 16 / 9, .1, 420), canvas);
}

test("interior follows the seat and heading, not the chase orbit, in all directions", () => {
  const r = rig(), position = new THREE.Vector3(12, 2, 15), direction = new THREE.Vector3();
  r.cycleView(); assert.equal(r.mode, "cockpit");
  for (const heading of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    r.update(1 / 60, position, heading);
    assert.ok(Math.abs(r.camera.position.y - position.y - 1.5) < 1e-8);
    assert.ok(r.camera.position.distanceTo(position) < 1.6);
    r.camera.getWorldDirection(direction);
    assert.ok(direction.dot(new THREE.Vector3(-Math.sin(heading), 0, -Math.cos(heading))) > .997);
  }
  r.yaw = .9; r.pitch = -.2; r.centerLook();
  assert.equal(r.mode, "cockpit"); assert.equal(r.yaw, 0); assert.equal(r.pitch, 0);
  r.cycleView(); assert.equal(r.mode, "chase");
  r.update(1 / 60, position, Math.PI / 2);
  assert.ok(r.camera.position.x > position.x + 5, "exiting interior immediately restores a camera behind the kart");
  r.cycleView(); assert.equal(r.mode, "cockpit");
  r.dispose();
});

test("impact moves the camera briefly, freezes on pause and settles without drift", () => {
  const r = rig(), p = new THREE.Vector3(); r.setCockpit(); r.update(1 / 60, p, 0);
  const resting = r.camera.position.clone();
  r.impact(1, 1); r.update(1 / 60, p, 0);
  assert.ok(r.camera.position.distanceTo(resting) > .01);
  const shaken = r.camera.position.clone(), amount = r.shake;
  for (let i = 0; i < 60; i++) r.update(0, p, 0);
  assert.equal(r.shake, amount); assert.ok(r.camera.position.distanceTo(shaken) < 1e-10);
  for (let i = 0; i < 180; i++) r.update(1 / 60, p, 0);
  assert.equal(r.shake, 0); assert.ok(r.camera.position.distanceTo(resting) < 1e-10);
  r.dispose();
});

test("speedometer uses actual speed including braking, standstill and reverse", () => {
  assert.equal(drivingReadout(0).gear, "N");
  assert.deepEqual([0, 10, 20, 31].map(v => drivingReadout(v).speed), [0, 36, 72, 112]);
  assert.deepEqual([20, 10, 0].map(v => drivingReadout(v).speed), [72, 36, 0]);
  assert.equal(drivingReadout(-8).gear, "R"); assert.equal(drivingReadout(-8).speed, 29);
  assert.ok(drivingReadout(4, true).revs > drivingReadout(4, false).revs);
});
