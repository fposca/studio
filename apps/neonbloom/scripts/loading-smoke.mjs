import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const output = 'test-results/neonbloom-loading';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, channel: 'chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
const errors = [];
const report = { layouts: [], stages: [], errors };
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
  await page.goto('http://127.0.0.1:5178/', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => Boolean(window.__neonBloomGame));
  await page.evaluate(() => {
    const game = window.__neonBloomGame;
    const load = game.loadAsset.bind(game);
    const gate = new Promise(resolve => { window.__releaseLoading = resolve; });
    game.loadAsset = async url => { await gate; return load(url); };
    window.__loadingStages = [];
    const emit = game.emit.bind(game);
    game.emit = () => {
      if (game.state.phase === 'loading') {
        const entry = [game.state.loadingStage, game.state.loadingStep];
        if (JSON.stringify(window.__loadingStages.at(-1)) !== JSON.stringify(entry)) window.__loadingStages.push(entry);
      }
      emit();
    };
  });
  await page.getByRole('button', { name: /PROBAR BUENOS AIRES/ }).click();
  await page.locator('.bloom-loading-panel').waitFor();
  assert.match(await page.locator('#bloom-loading-title').innerText(), /BUENOS\s*AIRES/);
  assert.match(await page.locator('.bloom-loading-facts').innerText(), /06/);
  assert.equal(await page.getByRole('progressbar').getAttribute('aria-valuenow'), '0');
  await page.waitForFunction(() => document.querySelector('.bloom-loading-hero').complete);
  for (const [name, width, height] of [['desktop', 1440, 900], ['reference', 790, 516], ['phone', 390, 844], ['small-phone', 360, 640], ['landscape', 844, 390], ['short-landscape', 740, 360]]) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: `${output}/${name}.jpg`, type: 'jpeg', quality: 88 });
    const bounds = await page.evaluate(() => {
      const selectors = ['.bloom-loading-panel', '#bloom-loading-title', '.bloom-loading-progress', '.bloom-loading-tip'];
      return selectors.map(selector => {
        const element = document.querySelector(selector), r = element.getBoundingClientRect();
        return { selector, x: r.x, y: r.y, right: r.right, bottom: r.bottom, overflow: element.scrollWidth > element.clientWidth + 1 };
      });
    });
    for (const r of bounds) assert.ok(r.x >= -1 && r.y >= -1 && r.right <= width + 1 && r.bottom <= height + 1 && !r.overflow, `${name}: clipped content ${JSON.stringify(r)}`);
    report.layouts.push({ name, width, height, contained: true });
    console.log(`${name}: loading panel fits`);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.locator('.bloom-loading-hero').evaluate(el => getComputedStyle(el).animationName), 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.evaluate(() => window.__releaseLoading());
  await page.waitForFunction(() => ['playing', 'error'].includes(window.__neonBloomGame.state.phase), null, { timeout: 120000 });
  const loaded = await page.evaluate(() => ({ phase: window.__neonBloomGame.state.phase, stage: window.__neonBloomGame.state.stage, steps: window.__loadingStages, notice: window.__neonBloomGame.state.notice }));
  assert.equal(loaded.phase, 'playing', loaded.notice);
  assert.equal(loaded.stage, 3);
  assert.deepEqual(loaded.steps, [[3, 0], [3, 1], [3, 2], [3, 3]]);
  assert.equal(await page.locator('.bloom-loading-panel').count(), 0);
  report.stages = loaded.steps;
  console.log('Buenos Aires: actual preparation steps completed, game playable');
  await page.evaluate(async () => { await window.__neonBloomGame.startStage(0); });
  await page.waitForSelector('.bloom-hud');
  assert.equal(await page.evaluate(() => window.__neonBloomGame.state.stage), 0);
  assert.equal(await page.locator('.bloom-loading-panel').count(), 0);
  assert.deepEqual(errors, []);
  report.stageTransition = true;
  await writeFile(`${output}/verification.json`, JSON.stringify(report, null, 2));
  console.log('Transition back to NeonBurguer passed. No browser errors or failed resources.');
} finally { await browser.close(); }