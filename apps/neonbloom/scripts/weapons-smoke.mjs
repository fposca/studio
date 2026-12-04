import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: process.env.NEONBLOOM_SOFTWARE_GPU ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-shader-disk-cache'] : ['--enable-webgl'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await mkdir('test-results/neonbloom-weapons', { recursive: true });
try {
  await page.goto('http://127.0.0.1:5178/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /ENTRAR A NEONBURGUER/ }).click();
  await page.waitForSelector('.bloom-hud', { timeout: 90000 });
  await page.evaluate(() => {
    const g = window.__neonBloomGame; cancelAnimationFrame(g.frameId); g.clearDynamic();
    g.step = 'inspection'; g.hero.root.position.set(0, 0, 10); g.hero.heading = 0; g.state.notice = '';
    g.setView('first'); g.frame(.016); g.renderer.render(g.scene, g.camera); g.emit();
  });
  for (const type of ['pistol', 'shotgun', 'rocketLauncher']) {
    const result = await page.evaluate(type => {
      const g = window.__neonBloomGame; g.clearDynamic(); g.selectWeapon(type); g.cooldown = 0;
      g.frame(.2); g.renderer.render(g.scene, g.camera);
      return { type: g.weaponModel.type, name: g.weaponModel.root.name, visible: Object.values(g.weaponModel.models).filter(m => m.visible).length };
    }, type);
    assert.equal(result.type, type); assert.equal(result.visible, 1);
    await page.screenshot({ path: 'test-results/neonbloom-weapons/' + type + '.jpg', type: 'jpeg', quality: 90 });
    const fired = await page.evaluate(() => {
      const g = window.__neonBloomGame, before = g.state.ammo[g.state.weapon];
      g.fire(); const count = g.projectiles.length;
      const muzzle = g.weaponModel.root.position.clone().fromArray(g.weaponModel.style.muzzle).applyMatrix4(g.weaponModel.body.matrixWorld);
      if(g.projectiles.some(p=>p.mesh.position.distanceTo(muzzle)>.001))throw Error('Projectile detached from muzzle');
      g.frame(.025); g.renderer.render(g.scene, g.camera);
      return { count, spent: g.state.weapon === 'pistol' ? 0 : before - g.state.ammo[g.state.weapon], flash: g.weaponModel.flash.visible, recoil: g.weaponModel.recoil };
    });
    assert.equal(fired.count, type === 'shotgun' ? 7 : 1);
    if (type !== 'pistol') assert.equal(fired.spent, 1);
    assert.equal(fired.flash, true); assert.ok(fired.recoil > 0);
    await page.screenshot({ path: 'test-results/neonbloom-weapons/' + type + '-fire.jpg', type: 'jpeg', quality: 90 });
    console.log(type, result, fired);
  }
  const combat = await page.evaluate(() => {
    const g = window.__neonBloomGame; g.clearDynamic(); g.setView('third'); g.hero.root.position.set(0, 0, 10);
    g.hero.heading = 0; g.frame(.016); g.selectWeapon('pistol');
    g.spawnEnemy('andre', 0, 1, { x: 0, z: 7 }); g.spawnEffects.update(2.3); const target = g.enemies[0], initial = target.hp;
    target.speed = 0; g.cooldown = 0; g.fire();
    for (let i = 0; i < 20; i++) g.frame(.016);
    const pistolDamage = initial - target.hp;
    g.selectWeapon('shotgun'); g.cooldown = 0; g.fire(); for (let i = 0; i < 20; i++) g.frame(.016);
    const shotgunHit = target.hp < initial - pistolDamage;
    g.clearDynamic(); g.selectWeapon('rocketLauncher'); g.cooldown = 0; g.fire();
    for (let i = 0; i < 10; i++) g.frame(.016);
    const smoke = g.ballistics.smoke.items.filter(p => p.life > 0).length;
    g.orbitYaw=.75; g.lookPitch=-.12; g.updateCamera(0,0); g.renderer.render(g.scene, g.camera);
    return { hand: !!g.hero.hand, weaponPosition: g.weaponModel.root.position.toArray(), pistolDamage, shotgunHit, smoke, rocket: g.projectiles[0]?.mesh.name };
  });
  assert.equal(combat.pistolDamage, 1); assert.equal(combat.shotgunHit, true); assert.ok(combat.smoke > 0);
  await page.screenshot({ path: 'test-results/neonbloom-weapons/rocket-flight.jpg', type: 'jpeg', quality: 90 });
  const effects = await page.evaluate(() => {
    const g = window.__neonBloomGame; g.clearDynamic(); g.orbCooldown = 0; g.orb();
    for (let i = 0; i < 10; i++) g.frame(.016);
    const orb = g.projectiles.find(p => p.type === 'orb');
    const orbVisible = orb.visual.visible && orb.mesh.children.length > 0;
    g.ballistics.explode(1.5, 1.1, 7, 2.9); g.ballistics.update(.12); g.renderer.render(g.scene, g.camera);
    return { orbVisible, ring: g.ballistics.rings.some(r => r.mesh.visible) };
  });
  assert.equal(effects.orbVisible, true); assert.equal(effects.ring, true);
  await page.screenshot({ path: 'test-results/neonbloom-weapons/orb-impact.jpg', type: 'jpeg', quality: 90 });
  const cleanup = await page.evaluate(() => {
    const g = window.__neonBloomGame; g.clearDynamic();
    g.startStage(2); g.clearDynamic(); g.step = 'inspection'; g.setView('first'); g.selectWeapon('shotgun');
    g.frame(.2); g.renderer.render(g.scene, g.camera);
    return { projectiles: g.projectiles.length, particles: g.ballistics.sparks.items.filter(p => p.life > 0).length,
      smoke: g.ballistics.smoke.items.filter(p => p.life > 0).length, rings: g.ballistics.rings.filter(r => r.mesh.visible).length };
  });
  assert.deepEqual(cleanup, { projectiles: 0, particles: 0, smoke: 0, rings: 0 });
  await page.screenshot({ path: 'test-results/neonbloom-weapons/cemetery-shotgun.jpg', type: 'jpeg', quality: 90 });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => { const g = window.__neonBloomGame; g.frame(.016); g.renderer.render(g.scene, g.camera); });
  await page.screenshot({ path: 'test-results/neonbloom-weapons/mobile-shotgun.jpg', type: 'jpeg', quality: 85 });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ combat, effects, cleanup, errors }));
} finally { await browser.close(); }
