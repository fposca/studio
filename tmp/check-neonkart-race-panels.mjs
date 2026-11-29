import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
const reports = [];
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({ viewport: { width: mobile ? 800 : 1440, height: mobile ? 360 : 810 }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 1 });
    const suffix = mobile ? 'mobile' : 'desktop', errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.route('**/NeonKartGame.js*', async route => {
      const response = await route.fetch();
      const body = (await response.text()).replace('this.container = container; this.onState = onState;', 'this.container = container; this.onState = onState; window.g = this;');
      await route.fulfill({ response, body });
    });
    await page.goto('http://127.0.0.1:5177/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.g?.assetsSettled, { timeout: 60000 });
    await page.evaluate(async () => {
      window.raceLog = []; window.soundLog = [];
      g.enableAudio(); const play = g.audio.play.bind(g.audio);
      g.audio.play = (...args) => { soundLog.push({ event: args[0], at: performance.now() }); return play(...args); };
      const onState = g.onState;
      g.onState = state => { raceLog.push({ at: performance.now(), mode: state.mode, count: state.countdown, time: state.time, positions: g.karts.map(k => k.root.position.toArray()), peds: g.pedestrians.map(p => p.holder.position.toArray()) }); onState(state); };
    });
    await page.getByRole('button', { name: /iniciar carrera/i }).click();
    await page.keyboard.down('KeyW');
    await page.waitForFunction(() => g.mode === 'race', { timeout: 15000 });
    const launch = await page.evaluate(() => { cancelAnimationFrame(g.frame); return { log: raceLog, sounds: soundLog, mode: g.mode }; });
    await page.keyboard.up('KeyW');
    await writeFile(`tmp/neonkart-launch-${suffix}.json`, JSON.stringify(launch, null, 2));
    const countdown = launch.log.filter(s => s.mode === 'countdown');
    const go = launch.log.find(s => s.mode === 'race');
    assert.deepEqual([...new Set(countdown.map(s => s.count))], [3, 2, 1]);
    assert.ok(go.at - countdown[0].at >= 2950 && go.at - countdown[0].at < 10000, 'at least three seconds, allowing a cold software GPU to hold the grid longer');
    for (const snapshot of countdown) {
      assert.equal(snapshot.time, 0); assert.deepEqual(snapshot.positions, countdown[0].positions); assert.deepEqual(snapshot.peds, countdown[0].peds);
    }
    assert.deepEqual(launch.sounds.map(s => s.event).slice(0, 4), ['countdown', 'countdown', 'countdown', 'go']);
    const pause = await page.evaluate(() => {
      g.start(); g.setControl('gas', true); g.setControl('jump', true); g.updateCountdown(.65); g.togglePause();
      const remaining = g.countdownRemaining; g.updateCountdown(10); const held = g.countdownRemaining;
      g.togglePause(); const resumeMode = g.mode; g.updateCountdown(.36);
      const two = Math.ceil(g.countdownRemaining); g.start();
      const restarted = { mode: g.mode, count: g.countdownRemaining, time: g.time, speed: g.speed, touch: { ...g.touch } };
      g.updateCountdown(2.2); g.updateCamera(.05); g.track.update(2.2, false, g.player.root.position, 1); g.renderFrame(.05); g.emit();
      return { remaining, held, resumeMode, two, restarted };
    });
    assert.equal(pause.remaining, pause.held); assert.equal(pause.resumeMode, 'countdown'); assert.equal(pause.two, 2);
    assert.equal(pause.restarted.mode, 'countdown'); assert.equal(pause.restarted.count, 3); assert.equal(pause.restarted.time, 0); assert.equal(pause.restarted.speed, 0); assert.equal(pause.restarted.touch.gas, false);
    await page.screenshot({ animations: 'disabled', path: `tmp/neonkart-countdown-${suffix}.png` });
    const lights = await page.evaluate(() => {
      const lamps = []; g.track.root.traverse(o => { if (o.name.startsWith('Largada / luz')) lamps.push(o); });
      const stages = [];
      for (const number of [3, 2, 1, null]) {
        g.track.update(3, number === null, g.player.root.position, number);
        stages.push({ number, lit: lamps.filter(l => l.userData.lit).length, color: lamps[0].material.color.getHexString() });
      }
      g.updateCountdown(1); g.setControl('gas', true); g.updatePlayer(.05);
      return { stages, speedAfterGo: g.speed, mode: g.mode };
    });
    assert.deepEqual(lights.stages.map(s => s.lit), [2, 4, 6, 6]);
    assert.equal(lights.stages[0].color, 'ff7055'); assert.equal(lights.stages[3].color, '87ffc4'); assert.ok(lights.speedAfterGo > 0);
    await page.evaluate(() => { g.updateCamera(.05); g.renderFrame(.05); g.emit(); });
    await page.screenshot({ animations: 'disabled', path: `tmp/neonkart-go-${suffix}.png` });
    const layouts = [];
    for (const mode of ['win', 'over', 'pause']) {
      await page.evaluate(mode => { g.mode = mode; g.resumeMode = 'race'; g.countdownRemaining = 0; g.time = 75.7; g.score = 1400; g.lap = mode === 'win' ? 3 : 1; g.finish = 'Diablo llegó primero. ¡Probá otra vez!'; g.emit(); }, mode);
      await page.locator('.nk-race-panel').waitFor();
      await page.screenshot({ animations: 'disabled', path: `tmp/neonkart-${mode}-${suffix}.png` });
      const layout = await page.evaluate(() => {
        const box = el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; };
        const panel = document.querySelector('.nk-race-panel'), title = panel.querySelector('h2');
        return { panel: box(panel), title: box(title), overflow: panel.scrollWidth > panel.clientWidth, bodyOverflow: document.documentElement.scrollHeight > innerHeight, buttons: [...panel.querySelectorAll('button')].map(box) };
      });
      assert.ok(layout.panel.y >= 0 && layout.panel.bottom <= (mobile ? 360 : 810));
      assert.equal(layout.overflow, false); assert.equal(layout.bodyOverflow, false);
      assert.ok(layout.buttons.every(b => b.y >= 0 && b.bottom <= (mobile ? 360 : 810)));
      layouts.push({ mode, ...layout });
    }
    await page.getByRole('button', { name: 'REINICIAR CARRERA', exact: true }).click();
    assert.equal(await page.evaluate(() => g.mode), 'countdown');
    const signs = await page.evaluate(async () => {
      g.mode = 'race'; g.countdownRemaining = 0; g.goRemaining = 0; g.player.root.position.set(0, 0, -146); g.player.root.rotation.y = g.heading = 0;
      g.cameraRig.reset(0); g.updateCamera(.05); g.emit();
      g.camera.position.set(0, 4.2, -154); g.camera.lookAt(0, 3.8, -170);
      g.track.update(8, true, g.player.root.position); g.renderFrame(.05);
      const meshes = []; g.track.root.traverse(o => { if (o.name.startsWith('Holograma de carrera /')) meshes.push(o); });
      const before = meshes[0].material.userData.cityTime.value; g.track.update(8.05, true, g.player.root.position); const after = meshes[0].material.userData.cityTime.value;
      return { panels: meshes.length, before, after, textured: meshes.every(o => o.material.map?.image.width === 2048), rendered: meshes.map(o => o.material.name), programs: g.renderer.info.programs.length };
    });
    assert.equal(signs.panels, 8); assert.equal(signs.textured, true); assert.ok(signs.after > signs.before);
    await page.screenshot({ animations: 'disabled', path: `tmp/neonkart-race-sign-${suffix}.png` });
    const audio = await page.evaluate(async () => {
      const { KartAudio } = await import('/KartAudio.js'); const samples = [];
      for (const muted of [false, true]) {
        const context = new OfflineAudioContext(1, 44100, 44100), audio = new KartAudio(context);
        audio.update({ enabled: true, muted, running: false }); audio.play('countdown');
        const buffer = await context.startRendering(); const data = buffer.getChannelData(0);
        let peak = 0, tail = 0; for (let i = 0; i < data.length; i++) { peak = Math.max(peak, Math.abs(data[i])); if (i > 22050) tail = Math.max(tail, Math.abs(data[i])); }
        samples.push({ muted, peak, tail }); audio.dispose();
      }
      const context = new OfflineAudioContext(1, 44100, 44100), audio = new KartAudio(context);
      audio.update({ enabled: true, running: false }); audio.play('go'); const buffer = await context.startRendering();
      let peak = 0; for (const x of buffer.getChannelData(0)) peak = Math.max(peak, Math.abs(x)); audio.dispose();
      return { samples, goPeak: peak };
    });
    assert.ok(audio.samples[0].peak > .02 && audio.goPeak > .02); assert.equal(audio.samples[1].peak, 0); assert.ok(audio.samples[0].tail < .0001);
    assert.deepEqual(errors, []);
    reports.push({ viewport: suffix, launchMs: go.at - countdown[0].at, launchEvents: launch.sounds.map(s => s.event), frozenSamples: countdown.length, pause, lights, layouts, signs, audio, errors });
    console.log(`${suffix}: countdown, pause, grid lock, lights, audio, result layouts and rendered signs OK`);
    await page.close();
  }
  await writeFile('tmp/neonkart-race-panels-review.json', JSON.stringify(reports, null, 2));
} finally { await browser.close(); }
