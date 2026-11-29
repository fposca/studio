import { chromium } from '@playwright/test';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
const page = await browser.newPage({ viewport: { width: 1365, height: 768 }, deviceScaleFactor: 1 });
const errors = [], failed = [];
page.on('pageerror', error => errors.push(error.message));
page.on('response', response => { if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`); });
await page.goto('http://127.0.0.1:5177/neonkart/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(3500);
await page.screenshot({ path: 'tmp/neonkart-menu.png' });
await page.getByRole('button', { name: /iniciar carrera/i }).click();
await page.waitForTimeout(9000);
await page.screenshot({ path: 'tmp/neonkart-race.png' });
await page.keyboard.down('w'); await page.waitForTimeout(1800); await page.keyboard.up('w');
console.log(JSON.stringify({ title: await page.title(), hud: await page.locator('.nk-stats').innerText(), speed: await page.locator('.nk-speed').innerText(), errors, failed: failed.slice(0, 25), screenshots: ['tmp/neonkart-menu.png', 'tmp/neonkart-race.png'] }, null, 2));
await browser.close();

