import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const browser = await chromium.launch({ headless: true,
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('requestfailed', request => errors.push(request.url() + ': ' + request.failure()?.errorText));
try {
  await page.goto('http://127.0.0.1:4177/', { waitUntil: 'domcontentloaded' });
  const base = performance.now();
  await page.locator('.nk-intro-start:not([disabled])').waitFor({ timeout: 120000 });
  const cityReadyMs = Math.round(performance.now() - base);
  const cityResources = await page.evaluate(() => performance.getEntriesByType('resource').map(x => ({ name: x.name.split('/').pop(), bytes: x.transferSize || x.encodedBodySize, ms: Math.round(x.duration) })));
  await page.locator('.nk-circuit-select button').nth(1).click();
  await page.locator('.nk-intro-start').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.nk-intro-start')?.disabled, { timeout: 120000 });
  const infernalReadyMs = Math.round(performance.now() - base);
  const allResources = await page.evaluate(() => performance.getEntriesByType('resource').map(x => ({ name: x.name.split('/').pop(), bytes: x.transferSize || x.encodedBodySize, ms: Math.round(x.duration) })));
  const result = { cityReadyMs, infernalReadyMs, cityBytes: cityResources.reduce((n,x) => n+x.bytes, 0), totalBytes: allResources.reduce((n,x) => n+x.bytes, 0), resources: allResources.sort((a,b) => b.bytes-a.bytes), errors };
  writeFileSync('tmp/neonkart-web-profile.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
} finally { await browser.close(); }
