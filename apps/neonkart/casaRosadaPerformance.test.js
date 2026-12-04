import test from "node:test";
import assert from "node:assert/strict";
import { casaRosadaBudget } from "./casaRosadaPerformance.js";

test("Casa Rosada uses a smaller mobile scene while keeping the palace and plaza lit", () => {
  const mobile = casaRosadaBudget("medium", true);
  const desktop = casaRosadaBudget("medium", false);
  assert.ok(mobile.far < desktop.far);
  assert.ok(mobile.lights.includes(0) && mobile.lights.includes(8));
  assert.ok(mobile.lights.length <= 4);
  assert.equal(mobile.fine, false);
  assert.equal(mobile.skyResolution, 1024);
  assert.ok(mobile.cameraFps < 10 && mobile.cameraSize < 224);
});

test("high and ultra settings restore distant detail progressively", () => {
  const medium = casaRosadaBudget("medium", true);
  const high = casaRosadaBudget("high", true);
  const ultra = casaRosadaBudget("ultra", true);
  assert.ok(medium.far < high.far && high.far < ultra.far);
  assert.ok(medium.lights.length < high.lights.length && high.lights.length < ultra.lights.length);
  assert.equal(high.fine, true);
  assert.ok(medium.cameraFps < high.cameraFps && high.cameraFps < ultra.cameraFps);
});
