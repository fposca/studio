import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
const page = await browser.newPage({ viewport: { width: 1365, height: 768 } }), errors = [];
page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
try {
  await page.goto('http://127.0.0.1:5177/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /09.*7 LAGOS/i }).click();
  await page.getByRole('button', { name: /INICIAR CARRERA/i }).click({ timeout: 90000 });
  const report = await page.evaluate(async () => {
    const n = document.querySelector('main.neonkart'); let f = n[Object.keys(n).find(k => k.startsWith('__reactFiber$'))], g;
    while (f && !g) { for (let h = f.memoizedState; h && typeof h === 'object'; h = h.next) if (h.memoizedState?.current?.player?.root) g = h.memoizedState.current; f = f.return; }
    cancelAnimationFrame(g.frame); await g.modelPromise; await g.track.ready; window.gameCheck = g;
    const url = performance.getEntriesByType('resource').find(r => r.name.includes('/track.js')).name;
    const track = await import(url); const at = track.sampleTrack(.99); g.player.root.position.copy(at.position); g.heading = at.heading; g.player.root.rotation.y = at.heading;
    g.setGraphics({ ...g.graphics, mode: 'high', shadows: 'on' }); g.cameraRig.reset(at.heading);
    const gate = g.track.root.getObjectByName('Siete Lagos / largada de piedra y madera');
    const lenses = []; gate.traverse(o => { if (o.userData.lightIndex !== undefined) lenses.push(o); });
    const states = [];
    for (const count of [3, 2, 1, null]) { g.track.update(10, count === null, g.player.root.position, count); states.push(lenses.filter(o => o.userData.lit).length); }
    const inverse = gate.matrixWorld.clone().invert(); const bounds = [];
    for (const solid of g.track.cameraSolids) {
      solid.geometry.computeBoundingBox(); const b = solid.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(solid.matrixWorld));
      if (b.max.y > .2 && b.min.y < 4) bounds.push([b.min.x, b.max.x]);
    }
    g.mode = 'race'; g.countdownRemaining = g.goRemaining = 0; g.emit(); g.updateCamera(.016);
    g.camera.position.set(-205, 7, 44); g.camera.lookAt(-184, 4.5, 20); g.renderFrame(0);
    return { states, bounds, fog: [g.scene.fog.near, g.scene.fog.far], far: g.camera.far };
  });
  assert.deepEqual(report.states, [2, 4, 6, 6]);
  assert.ok(report.bounds.every(([min, max]) => min >= 13.99 || max <= -13.99), 'gate columns must clear the full 28 m road');
  assert.ok(report.fog[0] >= 400 && report.far >= 950, 'distant mountains must survive quality settings');
  await page.addStyleTag({ content: '.nk-countdown{display:none!important}' });
  await page.screenshot({ path: 'tmp/siete-lagos-largada-detalle.jpg', type: 'jpeg', quality: 90 });
  await page.setViewportSize({ width: 844, height: 390 });
  const low = await page.evaluate(() => { const g = window.gameCheck; g.setGraphics({ ...g.graphics, mode: 'low', shadows: 'off' }); g.updateCamera(.016); g.renderFrame(0); return { far: g.camera.far, fog: g.scene.fog.near, shadows: g.renderer.shadowMap.enabled }; });
  assert.ok(low.far >= 950 && low.fog >= 400); assert.equal(low.shadows, false);
  await page.screenshot({ path: 'tmp/siete-lagos-calidad-baja.jpg', type: 'jpeg', quality: 85 });
  await page.evaluate(() => window.gameCheck.dispose());
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ report, low, errors, disposed: true }));
} finally { await browser.close(); }
