import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { beginSnowmanWindshield, updateSnowmanWindshield, restoreSnowmanWindshield,
  SNOWMAN_FLIGHT_SECONDS, SNOWMAN_STICK_SECONDS, SNOWMAN_SLIDE_SECONDS, SNOWMAN_GLASS_SECONDS, SNOWMAN_GLASS_POINT } from "./snowmanWindshield.js";

function setup() {
  const holder = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3, .8));
  body.position.y = 1.5; body.castShadow = true; holder.add(body); holder.position.set(4, 0, -8);
  const ped = { holder, flyTime: 0, gone: false, cameraFlight: true };
  const camera = new THREE.PerspectiveCamera(70, 16 / 9, .1, 420); camera.position.set(0, 3, 5);
  beginSnowmanWindshield(ped);
  return { ped, camera, body };
}

test("the same actor flies in, sticks for seconds and slides away, with only one impact event", () => {
  const { ped, camera, body } = setup(), geometry = body.geometry, material = body.material;
  const start = ped.holder.position.clone();
  assert.equal(updateSnowmanWindshield(ped, camera), "flight");
  assert.ok(start.distanceTo(ped.holder.position) < 1e-10);
  ped.flyTime = SNOWMAN_FLIGHT_SECONDS;
  assert.equal(updateSnowmanWindshield(ped, camera), "impact");
  assert.equal(ped.gone, false); assert.equal(ped.holder.visible, true);
  assert.equal(body.parent, ped.holder); assert.equal(body.geometry, geometry); assert.equal(body.material, material);
  assert.ok(ped.holder.scale.z < ped.holder.scale.y * .4, "the real body flattens against the pane");
  for (const afterHit of [.2, 1.2, SNOWMAN_STICK_SECONDS - .1]) {
    ped.flyTime = SNOWMAN_FLIGHT_SECONDS + afterHit; assert.equal(updateSnowmanWindshield(ped, camera), "stuck"); assert.equal(ped.gone, false);
  }
  ped.flyTime = SNOWMAN_FLIGHT_SECONDS + SNOWMAN_STICK_SECONDS + SNOWMAN_SLIDE_SECONDS / 2;
  assert.equal(updateSnowmanWindshield(ped, camera), "sliding");
  ped.flyTime = SNOWMAN_FLIGHT_SECONDS + SNOWMAN_GLASS_SECONDS;
  assert.equal(updateSnowmanWindshield(ped, camera), "finished");
  assert.equal(ped.gone, true); assert.equal(ped.holder.visible, false); assert.equal(ped.cameraFlight, false);
  assert.deepEqual(ped.holder.scale.toArray(), [1, 1, 1]); assert.equal(body.castShadow, true); assert.equal(body.frustumCulled, true);
});

test("the launch hits the pane within 100 ms at different frame rates and emits one impact", () => {
  for (const dt of [1 / 60, 1 / 30, .05]) {
    const { ped, camera } = setup();
    const impacts = [];
    assert.equal(updateSnowmanWindshield(ped, camera), "flight");
    for (let frame = 1; frame * dt < .5; frame++) {
      ped.flyTime = frame * dt;
      if (updateSnowmanWindshield(ped, camera) === "impact") impacts.push(ped.flyTime);
    }
    assert.equal(impacts.length, 1, "sound and glass cracks must fire once per collision");
    assert.ok(impacts[0] <= .1 + 1e-8, `contact took ${impacts[0]} seconds at dt=${dt}`);
    assert.equal(ped.snowWindshield.phase, "stuck");
  }
});

test("the attached body follows the glass through camera changes without drifting, including on pause", () => {
  const { ped, camera } = setup(); ped.flyTime = 1.4;
  for (const [aspect, heading, height] of [[16 / 9, 0, 3], [844 / 390, Math.PI * .6, 1.85], [1, -2, 5]]) {
    camera.aspect = aspect; camera.updateProjectionMatrix(); camera.position.set(20, height, -19);
    camera.rotation.set(-.1, heading, .02, "YXZ");
    updateSnowmanWindshield(ped, camera); ped.holder.updateMatrixWorld(true);
    const projected = ped.holder.localToWorld(ped.snowWindshield.center.clone()).project(camera);
    assert.ok(Math.abs((projected.x + 1) / 2 - SNOWMAN_GLASS_POINT.x) < 1e-8);
    assert.ok(Math.abs((1 - projected.y) / 2 - SNOWMAN_GLASS_POINT.y) < 1e-8);
    const before = ped.holder.matrixWorld.clone();
    for (let i = 0; i < 90; i++) updateSnowmanWindshield(ped, camera);
    ped.holder.updateMatrixWorld(true); assert.deepEqual(ped.holder.matrixWorld.elements, before.elements);
  }
});

test("restarting while stuck restores the unflattened actor and its normal rendering flags", () => {
  const { ped, camera, body } = setup(); ped.flyTime = .85; updateSnowmanWindshield(ped, camera);
  restoreSnowmanWindshield(ped);
  assert.equal(ped.snowWindshield, undefined); assert.deepEqual(ped.holder.scale.toArray(), [1, 1, 1]);
  assert.equal(body.frustumCulled, true); assert.equal(body.castShadow, true);
});
