import test from "node:test";
import assert from "node:assert/strict";
import { STORE_OBSTACLES } from "./recordStoreLayout.js";
import { createRuloEscapePath, advanceRuloEscapePath } from "./chapter15RuloEscape.js";

test("Rulo's aisle route avoids every solid fixture for either Roxy position", () => {
  for (const roxyZ of [-2, 0, 2]) {
    const path = createRuloEscapePath({ x: 6.65, z: .55 }, roxyZ);
    for (let segment = 1; segment < path.length; segment++) {
      const a = path[segment - 1], b = path[segment];
      for (let step = 0; step <= 100; step++) {
        const t = step / 100, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
        for (const fixture of STORE_OBSTACLES) {
          if (fixture.id === "npc-rulo") continue;
          const blocked = fixture.radius
            ? Math.hypot(x - fixture.x, z - fixture.z) < fixture.radius + .46
            : Math.abs(x - fixture.x) < fixture.hx + .46 && Math.abs(z - fixture.z) < fixture.hz + .46;
          assert.equal(blocked, false, "route crosses " + (fixture.id || JSON.stringify(fixture)));
        }
      }
    }
  }
});

test("Rulo reaches the portal approach with bounded delta-time movement", () => {
  const path = createRuloEscapePath({ x: 6.65, z: .55 }, 2);
  let state = { ...path[0], index: 1, yaw: 0 };
  for (let i = 0; i < 900 && !state.done; i++) state = advanceRuloEscapePath(state, path, .05);
  assert.equal(state.done, true);
  assert(Math.abs(state.x + 8.2) < .001);
  assert(Math.abs(state.z - 7.45) < .001);
});
