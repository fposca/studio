import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { KartCamera } from "./KartCamera.js";
import { ICE_CREAM_SEAT } from "./IceCreamCockpit.js";
import { ZOMBIE_SEAT } from "./ZombieCockpit.js";

for (const [name, seat] of [["ice cream van", ICE_CREAM_SEAT], ["zombie hearse", ZOMBIE_SEAT]]) test(`the ${name} eye stays in its own seat through turns and jumps`, () => {
  const canvas = new EventTarget(); canvas.classList = { add() {}, remove() {} };
  const rig = new KartCamera(new THREE.PerspectiveCamera(70, 16 / 9, .1, 420), canvas);
  rig.setCockpit();
  for (const height of [.36, 4.2]) for (const heading of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const position = new THREE.Vector3(12, height, -30);
    rig.update(1 / 60, position, heading, [], { seat });
    const local = rig.camera.position.clone().sub(position).applyAxisAngle(new THREE.Vector3(0, 1, 0), -heading);
    assert.ok(local.distanceTo(new THREE.Vector3(seat.x, seat.y, seat.z)) < 1e-8);
  }
  // Re-selecting the original skin must immediately restore its centered, lower eye.
  rig.update(1 / 60, new THREE.Vector3(), 0);
  assert.deepEqual(rig.camera.position.toArray(), [0, 1.5, .3]);
  rig.dispose();
});
