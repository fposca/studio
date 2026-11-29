import { chromium } from '@playwright/test';
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'] });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.route('**/NeonKartGame.js*', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace('this.container = container; this.onState = onState;', 'this.container = container; this.onState = onState; window.menuCaptureKart=this;') });
  });
  await page.goto('http://127.0.0.1:5177/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.menuCaptureKart?.assetsSettled, null, { timeout: 45000 });
  await page.evaluate(() => {
    const g = window.menuCaptureKart; cancelAnimationFrame(g.frame);
    for (const child of document.querySelector('.neonkart').children) if (!child.classList.contains('nk-world')) child.style.display = 'none';
    g.player.root.visible = false;
    for (const kart of g.karts.slice(1)) kart.root.visible = false;
    for (const ped of g.pedestrians) ped.holder.visible = false;
    g.coins.root.visible = false; g.trampolines.root.visible = false; g.items.root.visible = false;
    g.camera.fov = 67; g.camera.updateProjectionMatrix();
    g.camera.position.set(15, 18, 102); g.camera.lookAt(-9, 24, -6);
    g.renderer.render(g.scene, g.camera);
  });
  await page.locator('.nk-world canvas').first().screenshot({ path: 'apps/neonkart/assets/buenosAiresMenu.jpg', type: 'jpeg', quality: 88 });
  console.log('saved apps/neonkart/assets/buenosAiresMenu.jpg');
} finally { await browser.close(); }
