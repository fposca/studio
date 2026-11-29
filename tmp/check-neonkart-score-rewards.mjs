import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
const reports = [];
try {
  for (const [name, width, height, mobile] of [['desktop', 1440, 810, false], ['mobile', 800, 360, true]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.route('**/NeonKartGame.js*', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replace('this.container = container; this.onState = onState;', 'this.container = container; this.onState = onState; window.g = this;') });
    });
    await page.goto('http://127.0.0.1:5177/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.g?.assetsSettled, null, { timeout: 60000 });
    await page.evaluate(() => cancelAnimationFrame(g.frame));
    await page.getByRole('button', { name: /iniciar carrera/i }).click();
    const award = await page.evaluate(() => {
      g.mode = 'race'; g.countdownRemaining = 0; g.goRemaining = 0; g.time = 5;
      g.speed = 10; g.syncAudio();
      window.soundEvents = []; const play = g.audio.play.bind(g.audio);
      g.audio.play = (...args) => { soundEvents.push(args[0]); return play(...args); };
      g.hitPedestrian(g.pedestrians[0], true);
      g.hitPedestrian(g.pedestrians[0], true);
      g.cameraRig.reset(0); g.updateCamera(.05); g.track.update(8, true, g.player.root.position); g.renderFrame(.05);
      return { score: g.score, health: g.health, rewards: g.scoreRewards, sounds: soundEvents.slice() };
    });
    assert.equal(award.score, 100); assert.equal(award.health, 3); assert.equal(award.rewards.length, 1);
    assert.equal(award.sounds.filter(s => s === 'score').length, 1);
    await page.waitForSelector('.nk-score-reward-pop');
    const animation = await page.evaluate(() => {
      const element = document.querySelector('.nk-score-reward-pop');
      const a = element.getAnimations()[0]; a.pause();
      const samples = [0, 180, 540, 1370].map(time => {
        a.currentTime = time;
        const style = getComputedStyle(element);
        return { time, opacity: Number(style.opacity), scale: new DOMMatrix(style.transform).a };
      });
      a.currentTime = 540;
      const number = getComputedStyle(document.querySelector('.nk-score-reward-number'));
      return { samples, gradient: number.backgroundImage, duration: a.effect.getTiming().duration };
    });
    assert.equal(animation.duration, 1500); assert.equal(animation.samples[0].opacity, 0);
    assert.ok(animation.samples[1].scale > 1.1 && animation.samples[1].opacity > .99);
    assert.ok(animation.samples[2].scale === 1 && animation.samples[3].scale < 1);
    assert.ok(animation.samples[3].opacity < .75 && animation.gradient.includes('linear-gradient'));
    await page.screenshot({ path: `tmp/neonkart-score-${name}.png` });
    const multiple = await page.evaluate(() => {
      g.hitPedestrian(g.pedestrians[1], true, 'water');
      g.hitPedestrian(g.pedestrians[2], true);
      return { score: g.score, rewards: g.scoreRewards, sounds: soundEvents.filter(s => s === 'score').length };
    });
    assert.equal(multiple.score, 300); assert.equal(multiple.sounds, 3);
    assert.equal(new Set(multiple.rewards.map(r => r.id)).size, 3);
    assert.equal(new Set(multiple.rewards.map(r => r.slot)).size, 3);
    assert.equal(multiple.rewards[1].label, 'BLANCO ALCANZADO');
    await page.waitForFunction(() => document.querySelectorAll('.nk-score-reward-pop').length === 3);
    const bounds = await page.evaluate(() => {
      document.querySelectorAll('.nk-score-reward-pop').forEach(el => { const a = el.getAnimations()[0]; a.pause(); a.currentTime = 540; });
      const box = el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom }; };
      return { rewards: [...document.querySelectorAll('.nk-score-reward-pop')].map(box), camera: box(document.querySelector('.nk-driver-camera')), items: box(document.querySelector('.nk-item-card')) };
    });
    for (const rect of bounds.rewards) {
      assert.ok(rect.x >= 0 && rect.right <= width && rect.bottom < height - (mobile ? 60 : 35));
      assert.ok(rect.x > bounds.camera.right && rect.right < bounds.items.x, 'Score stays between side HUD panels');
    }
    await page.screenshot({ path: `tmp/neonkart-score-multiple-${name}.png` });
    const limit = await page.evaluate(() => { g.hitPedestrian(g.pedestrians[3], true); return { score: g.score, rewards: g.scoreRewards }; });
    assert.equal(limit.score, 400); assert.equal(limit.rewards.length, 3);
    assert.equal(limit.rewards.some(r => r.id === award.rewards[0].id), false);
    // Pause the fresh CSS animation, without overriding its play state via WAAPI.
    await page.evaluate(() => { g.scoreRewards.slice(0, -1).forEach(r => g.finishScoreReward(r.id)); g.togglePause(); });
    await page.waitForSelector('.nk-score-rewards.is-paused', { state: 'attached' });
    const paused = await page.evaluate(async () => {
      const a = document.querySelector('.nk-score-reward-pop').getAnimations()[0];
      const before = a.currentTime; await new Promise(resolve => setTimeout(resolve, 120));
      return { before, after: a.currentTime, state: a.playState };
    });
    assert.equal(paused.state, 'paused'); assert.ok(Math.abs(paused.before - paused.after) < 1);
    await page.evaluate(() => g.togglePause());
    await page.waitForFunction(() => !document.querySelector('.nk-score-reward'), null, { timeout: 5000 });
    assert.equal(await page.evaluate(() => g.scoreRewards.length), 0);
    const muted = await page.evaluate(() => {
      const before = soundEvents.length; g.setMuted(true); g.hitPedestrian(g.pedestrians[4], true);
      return { before, after: soundEvents.length, score: g.score };
    });
    assert.equal(muted.before, muted.after); assert.equal(muted.score, 500);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const reduced = await page.evaluate(() => getComputedStyle(document.querySelector('.nk-score-reward-pop')).animationName);
    assert.equal(reduced, 'nk-score-prize-fade');
    await page.evaluate(() => g.reset());
    await page.waitForFunction(() => !document.querySelector('.nk-score-reward'));
    assert.equal(await page.evaluate(() => g.score), 0);
    const audio = await page.evaluate(async () => {
      const { KartAudio } = await import('/KartAudio.js');
      const results = [];
      for (const muted of [false, true]) {
        const context = new OfflineAudioContext(1, 48000, 48000), sound = new KartAudio(context);
        sound.update({ enabled: true, muted, running: false });
        sound.play('score'); sound.play('score');
        const voices = sound.voices.size;
        const buffer = await context.startRendering(); const samples = buffer.getChannelData(0);
        let peak = 0, tail = 0;
        for (let i = 0; i < samples.length; i++) { peak = Math.max(peak, Math.abs(samples[i])); if (i > 36000) tail = Math.max(tail, Math.abs(samples[i])); }
        results.push({ muted, voices, peak, tail }); sound.dispose();
      }
      return results;
    });
    assert.equal(audio[0].voices, 14); assert.ok(audio[0].peak > .03 && audio[0].peak < 1); assert.equal(audio[0].tail, 0); assert.equal(audio[1].peak, 0);
    assert.deepEqual(errors, []);
    reports.push({ name, award, animation, multiple, bounds, limit, paused, muted, reduced, audio, errors });
    console.log(`${name}: score animation, repeated awards, pause, mute, reset, layout and audio OK`);
    await page.close();
  }
  await writeFile('tmp/neonkart-score-rewards-review.json', JSON.stringify(reports, null, 2));
} finally { await browser.close(); }
