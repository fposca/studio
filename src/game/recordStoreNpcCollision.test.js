import test from "node:test";
import assert from "node:assert/strict";
import { npcBlocksMovement } from "./recordStoreNpcCollision.js";
import { advanceRoxyPatrol, createRoxyPatrol } from "./recordStoreRoxyMotion.js";

test("an overlap with Roxy can be exited but cannot be crossed", () => {
  const roxy = { x: 1.25, z: 3.2 };
  const player = { x: 1.25, z: 3.2 };
  assert.equal(npcBlocksMovement(player, { x: 1.1, z: 3.2 }, roxy), false);
  assert.equal(npcBlocksMovement({ x: 0.3, z: 3.2 }, { x: 0.4, z: 3.2 }, roxy), true);
  assert.equal(npcBlocksMovement({ x: 1.1, z: 3.2 }, { x: 1.25, z: 3.2 }, roxy), true);
  assert.equal(npcBlocksMovement(player, { x: 0.3, z: 3.2 }, roxy), false);
});

test("Roxy gives NeonBoy space and may move away from an existing overlap", () => {
  const patrol = { ...createRoxyPatrol(), pause: 0 };
  const approaching = advanceRoxyPatrol(patrol, 0.05, { x: 1.25, z: 2.3 }, false, false);
  assert.equal(approaching.mode, "idle");
  assert.equal(approaching.z, patrol.z);
  const leaving = advanceRoxyPatrol(patrol, 0.05, { x: 1.25, z: 3.2 }, false, false);
  assert.equal(leaving.mode, "walk");
  assert(leaving.z < patrol.z);
});
