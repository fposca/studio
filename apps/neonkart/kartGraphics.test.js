import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeGraphics, readGraphics, saveGraphics, graphicsRatio, KartGraphicsMonitor, GRAPHICS_KEY, nextGraphicsFrame } from './kartGraphics.js';
test('Android defaults to 30 FPS; settings validate and persist separately from sound', () => {
  assert.equal(normalizeGraphics({}, true).frameLimit, 30);
  assert.equal(normalizeGraphics({}, false).frameLimit, 60);
  assert.equal(normalizeGraphics({ mode: 'broken', resolution: -1, shadows: 'bad' }).mode, 'auto');
  const storage = { value: '', getItem(key) { assert.equal(key, GRAPHICS_KEY); return this.value; }, setItem(key, value) { assert.equal(key, GRAPHICS_KEY); this.value = value; } };
  const chosen = normalizeGraphics({ mode: 'low', resolution: 65, shadows: 'off', driverCamera: false, frameLimit: 30, showFps: true });
  assert.ok(saveGraphics(chosen, storage)); assert.deepEqual(readGraphics(storage), chosen);
  storage.value = '{'; assert.equal(readGraphics(storage).mode, 'auto');
  assert.equal(saveGraphics(chosen, { setItem() { throw Error('full'); } }), false);
});
test('rendering respects pixel budget even on a high DPI Android display', () => {
  const ratio = graphicsRatio(2400, 1080, 3, 'low');
  assert.ok(2400 * 1080 * ratio ** 2 <= 460001);
  assert.ok(graphicsRatio(900, 400, 3, 'medium', 65) < graphicsRatio(900, 400, 3, 'medium', 100));
});
test('automatic quality reacts only to sustained gameplay samples, never menus or manual choices', () => {
  const monitor = new KartGraphicsMonitor(true), auto = normalizeGraphics({}, true);
  for (let i = 0; i < 400; i++) monitor.sample(100, auto, false);
  assert.equal(monitor.tier, 'medium');
  for (let i = 0; i < 140; i++) monitor.sample(100, auto, true);
  assert.equal(monitor.tier, 'low');
  const manual = new KartGraphicsMonitor(false);
  for (let i = 0; i < 300; i++) manual.sample(100, { ...auto, mode: 'ultra' }, true);
  assert.equal(manual.tier, 'high');
});

test('30 FPS cap stays at 30 on a jittering 60 Hz display and recovers after a pause', () => {
  let last = 0, frames = 0;
  for (let i = 0; i < 600; i++) {
    const now = 100 + i * 1000 / 60 + Math.sin(i) * .3;
    const next = nextGraphicsFrame(last, now, 30);
    if (next !== null) { last = next; frames++; }
  }
  assert.ok(frames >= 299 && frames <= 301, String(frames));
  const resumed = nextGraphicsFrame(last, last + 10000, 30);
  assert.ok(resumed >= last + 9966);
  assert.equal(nextGraphicsFrame(resumed, resumed + 10, 30), null);
});
