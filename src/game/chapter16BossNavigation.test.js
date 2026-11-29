import test from "node:test";
import assert from "node:assert/strict";
import { createChapter16BossNavigation } from "./chapter16BossNavigation.js";

function follow(navigation, boss, player, seconds, fps) {
  let nearestToResonator = Infinity;
  for (let frame = 0; frame < seconds * fps; frame++) {
    navigation.advance(boss, player, 1 / fps, true);
    nearestToResonator = Math.min(nearestToResonator, Math.hypot(boss.x, boss.z + 19.4));
    assert.ok(Math.hypot(boss.x, boss.z + 25) <= 10.001, "Rulo stays on the arena floor");
  }
  return nearestToResonator;
}

test("Rulo reaches the player side of the arena and goes around the resonator", () => {
  for (const fps of [20, 30, 60]) {
    const navigation = createChapter16BossNavigation();
    const boss = { x: 0, z: -26 };
    const nearest = follow(navigation, boss, { x: 0, z: -17.1 }, 20, fps);
    assert.ok(boss.z > -20, `Rulo should leave the center at ${fps} fps`);
    assert.ok(Math.hypot(boss.x, boss.z + 17.1) <= 3.3, "Rulo stops near, but not inside, the player");
    assert.ok(nearest > 2.7, "Rulo keeps the fixed resonator clear");
  }
});

test("Rulo can follow a retreating player without cutting through the resonator", () => {
  const navigation = createChapter16BossNavigation();
  const boss = { x: 0, z: -26 };
  follow(navigation, boss, { x: 0, z: -17.1 }, 18, 60);
  const nearest = follow(navigation, boss, { x: -2, z: -29 }, 18, 60);
  assert.ok(boss.z < -24, "Rulo returns toward the back of the arena");
  assert.ok(nearest > 2.7, "the return route also avoids the resonator");
});

test("Rulo stays still when he has reached the player or is paused", () => {
  const navigation = createChapter16BossNavigation();
  const boss = { x: 0, z: -26 };
  assert.equal(navigation.advance(boss, { x: 0, z: -28 }, 1 / 60, false), false);
  assert.equal(navigation.advance(boss, { x: 0, z: -17 }, 0, true), true);
  assert.deepEqual(boss, { x: 0, z: -26 });
});
