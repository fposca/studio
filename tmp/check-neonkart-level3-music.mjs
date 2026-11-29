import { chromium } from '@playwright/test';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const responses = []; const errors = [];
  page.on('response', response => { if (decodeURIComponent(response.url()).includes('Nebula Dash-nivel3')) responses.push({ status: response.status(), url: response.url() }); });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:5177/', { waitUntil: 'domcontentloaded' });
  await page.locator('.nk-circuit-select button').nth(2).click();
  await page.getByRole('button', { name: 'INICIAR CARRERA' }).click();
  await page.getByRole('button', { name: 'Ajustes de sonido' }).click();
  await page.waitForFunction(() => document.querySelector('.nk-sound-track strong')?.textContent === 'Nebula Dash');
  await page.waitForFunction(() => performance.getEntriesByType('resource').some(entry => decodeURIComponent(entry.name).includes('Nebula Dash-nivel3')), null, { timeout: 10000 });
  const title = await page.locator('.nk-sound-track strong').textContent();
  const status = await page.locator('.nk-sound-track div span').textContent();
  console.log(JSON.stringify({ title, status, responses, errors }, null, 2));
  if (title !== 'Nebula Dash' || !responses.some(r => r.status === 200 || r.status === 206) || errors.length) process.exitCode = 1;
} finally { await browser.close(); }
