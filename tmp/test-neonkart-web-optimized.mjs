import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const browser = await chromium.launch({ headless: true,
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [], result = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
const getGame = () => page.evaluate(() => {
  const el = document.getElementById('root'), key = Object.keys(el).find(k => k.startsWith('__reactContainer'));
  const seen = new Set();
  function walk(f) {
    if (!f || seen.has(f)) return null; seen.add(f);
    for (let h = f.memoizedState; h; h = h.next) {
      const v = h.memoizedState;
      if (v?.renderer && v?.start && !v.disposed) return v;
      if (v?.current?.renderer && !v.current.disposed) return v.current;
    }
    return walk(f.child) || walk(f.sibling) || walk(f.alternate);
  }
  window.kartWebTest = walk(el[key]); return !!window.kartWebTest;
});
const ready = async () => {
  await page.waitForFunction(() => !document.querySelector('.nk-intro-start')?.disabled, null, { timeout: 120000 });
  assert.ok(await getGame());
};
try {
  await page.goto('http://127.0.0.1:4177/', { waitUntil: 'domcontentloaded' });
  for (const [circuit, button] of [['city', 0], ['infernal', 1]]) {
    if (button) await page.locator('.nk-circuit-select button').nth(button).click();
    await ready();
    const loaded = await page.evaluate(() => {
      const g = window.kartWebTest, elder = g.pedestrians.find(p => p.kind === 'elder');
      const clips = {};
      for (const mode of ['idle', 'walk', 'fall']) {
        g.setPedVisual(elder, mode); elder.mixer.update(.12); clips[mode] = elder.actions[mode]?.isRunning();
      }
      g.setPedVisual(elder, 'walk');
      return { circuit:g.circuit, kartModels:g.karts.map(k => k.loaded), elderClips:clips,
        actorMeshes:g.pedestrians.map(p => p.holder.children.length), ready:g.assetsSettled };
    });
    assert.equal(loaded.circuit, circuit); assert.equal(loaded.ready, true);
    assert.ok(loaded.kartModels.every(Boolean)); assert.ok(Object.values(loaded.elderClips).every(Boolean));
    await page.locator('.nk-intro-start').click();
    await page.waitForFunction(() => window.kartWebTest?.mode === 'race', null, { timeout: 15000 });
    await page.keyboard.down('w'); await page.waitForTimeout(750); await page.keyboard.up('w');
    const raced = await page.evaluate(() => ({ speed:window.kartWebTest.speed, time:window.kartWebTest.time,
      triangles:window.kartWebTest.renderer.info.render.triangles,
      calls:window.kartWebTest.renderer.info.render.calls }));
    const drive = await page.evaluate(() => {
      const g = window.kartWebTest, start = g.player.root.position.clone();
      g.touch.gas = true; for (let i = 0; i < 20; i++) g.updatePlayer(.05); g.touch.gas = false;
      return { speed: g.speed, distance: g.player.root.position.distanceTo(start) };
    });
    assert.ok(drive.speed > 0 && drive.distance > 0);
    console.log(JSON.stringify({circuit,loaded,raced,drive,mode:await page.evaluate(() => window.kartWebTest.mode)}));
    await page.screenshot({ path:`tmp/neonkart-web-${circuit}-optimized.png` });
    result.push({ loaded, raced });
    await page.evaluate(() => window.kartWebTest.returnToMenu());
  }
  assert.deepEqual(errors, []);
  writeFileSync('tmp/neonkart-web-optimized-test.json', JSON.stringify({ result, errors }, null, 2));
  console.log(JSON.stringify({ result, errors }));
} finally { await browser.close(); }
