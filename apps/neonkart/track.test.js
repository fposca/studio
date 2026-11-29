import test from "node:test";
import assert from "node:assert/strict";
import { advanceCheckpoints, canDrive, nearestTrack, sampleTrack, TRACK_LENGTH, TRACK_WIDTH, CITY_AVENUE_WIDTH, CITY_EXTENSION_ROAD_WIDTH } from "./track.js";

test("extended track clears the Obelisk, stays on asphalt and fits rival lanes", () => {
  assert.ok(TRACK_LENGTH > 650 && TRACK_LENGTH < 800);
  assert.equal(TRACK_WIDTH, 20);
  for (let i = 0; i < 1600; i++) {
    for (const lane of [-8.2, -2.6, 0, 2.2, 8.2]) {
      const { position: p } = sampleTrack(i / 1600, lane);
      assert.ok(canDrive(p.x, p.z), `lane blocked at ${p.x}, ${p.z}`);
      assert.ok(Math.abs(p.x) - 1.35 > 12 || Math.abs(p.z + 5) - 1.35 > 12);
      assert.ok(Math.abs(p.z) <= 79 ? Math.abs(p.x) + 1.4 < CITY_AVENUE_WIDTH / 2 : Math.abs(p.x) + 1.4 < CITY_EXTENSION_ROAD_WIDTH / 2 && Math.abs(p.z) + 1.4 < 179);
    }
    const p = sampleTrack(i / 1600).position;
    assert.ok(nearestTrack(p.x, p.z).distance < .4);
  }
  for (const lane of [-10, 10]) {
    const p = sampleTrack(.04, lane).position;
    assert.equal(canDrive(p.x, p.z), false, "the widened curb still stops the kart");
  }
  assert.ok(!canDrive(0, -5)); assert.ok(!canDrive(0, -100)); assert.ok(!canDrive(60, 150));
});

test("old short loop cannot award a lap; both new ends are mandatory", () => {
  let stage = 0;
  for (const [x, z, previous] of [[-22, -50, -48], [22, -50, -52], [22, 45, 43], [-22, 37, 40]]) {
    const result = advanceCheckpoints(stage, x, z, previous);
    assert.equal(result.lap, false); stage = result.stage;
  }
  assert.equal(stage, 0);
  for (const [x, z, prev, expected] of [[-30, -125, -120, 1], [22, -152, -154, 2], [22, 0, -1, 3], [30, 130, 129, 4], [-30, 130, 131, 5]]) {
    const result = advanceCheckpoints(stage, x, z, prev);
    assert.equal(result.stage, expected); assert.equal(result.lap, false); stage = result.stage;
  }
  assert.deepEqual(advanceCheckpoints(stage, -22, 39, 37), { stage: 5, lap: false });
  assert.deepEqual(advanceCheckpoints(stage, -22, 37, 40), { stage: 0, lap: true });
});

test("a complete circuit counts a lap across the full widened track", () => {
  for (const lane of [-8.2, 0, 8.2]) {
    let stage = 0, laps = 0, prev = sampleTrack(0, lane).position.z;
    for (let i = 1; i <= 2001; i++) {
      const p = sampleTrack(i / 2000, lane).position;
      const result = advanceCheckpoints(stage, p.x, p.z, prev);
      stage = result.stage; laps += Number(result.lap); prev = p.z;
    }
    assert.equal(laps, 1, `lap not counted in lane ${lane}`);
  }
});
