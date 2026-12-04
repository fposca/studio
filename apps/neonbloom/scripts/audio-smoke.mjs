import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser = await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page = await browser.newPage({viewport:{width:1280,height:720}});
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('response', response => { if (response.status() >= 400) errors.push(response.status()+' '+response.url()); });
const audioState = () => page.evaluate(() => {
  const g = window.__neonBloomGame;
  return {track:g.soundtrack.track,src:g.soundtrack.music.src,currentSrc:g.soundtrack.music.currentSrc,paused:g.soundtrack.music.paused,volume:g.soundtrack.volume,muted:g.soundtrack.silent,effects:g.audio?.bloomOutput?.gain.value,phase:g.state.phase};
});
try {
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  assert.match((await audioState()).src,/Arcade.*Combat.*Loop/i);
  await page.locator('.bloom-hero').nth(1).click();
  await page.waitForFunction(() => !window.__neonBloomGame.soundtrack.music.paused);
  assert.equal((await audioState()).track,'menu');
  await page.getByRole('button',{name:'Silenciar sonido'}).click();
  assert.equal((await audioState()).muted,true);
  assert.equal(await page.locator('.bloom-top-actions output').innerText(),'OFF');
  await page.getByRole('button',{name:'Activar sonido'}).click();
  assert.equal((await audioState()).muted,false);
  await page.locator('.bloom-top-actions input[type="range"]').evaluate(input => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'35');
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.dispatchEvent(new Event('change',{bubbles:true}));
  });
  await page.waitForFunction(() => window.__neonBloomGame.soundtrack.volume === 35);
  assert.equal(await page.locator('.bloom-top-actions output').innerText(),'35%');
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForSelector('.bloom-hud',{timeout:90000});
  let state = await audioState();
  assert.equal(state.track,'stage');
  assert.match(state.src,/general/i);
  assert.equal(state.paused,false);
  assert.ok(Math.abs(state.effects-.35)<.001);
  for (const [width,height] of [[1280,720],[844,390],[390,844]]) {
    await page.setViewportSize({width,height});
    const bounds = await page.locator('.bloom-top-actions .bloom-sound-control').boundingBox();
    assert.ok(bounds && bounds.x >= 0 && bounds.y >= 0 && bounds.x+bounds.width <= width && bounds.y+bounds.height <= height, `Sound control outside ${width}x${height}: ${JSON.stringify(bounds)}`);
    await page.screenshot({path:`test-results/neonbloom-audio-${width}x${height}.jpg`,type:'jpeg',quality:82});
  }
  await page.setViewportSize({width:1280,height:720});
  await page.getByRole('button',{name:'Pausar juego'}).click();
  state = await audioState();
  assert.equal(state.phase,'paused');
  assert.equal(state.paused,true);
  assert.equal(await page.locator('.bloom-pause-panel input[type="range"]').inputValue(),'35');
  await page.locator('.bloom-pause-panel').getByRole('button',{name:'Silenciar sonido'}).click();
  assert.equal((await audioState()).muted,true);
  assert.equal((await audioState()).effects,0);
  assert.equal((await audioState()).paused,true);
  await page.locator('.bloom-pause-panel').getByRole('button',{name:'Activar sonido'}).click();
  assert.equal((await audioState()).muted,false);
  assert.equal((await audioState()).paused,true);
  await page.getByRole('button',{name:/CONTINUAR/}).click();
  state = await audioState();
  assert.equal(state.phase,'playing');
  assert.equal(state.paused,false);
  await page.getByRole('button',{name:'Pausar juego'}).click();
  await page.getByRole('button',{name:/VOLVER AL MEN/}).click();
  state = await audioState();
  assert.equal(state.phase,'menu');
  assert.equal(state.track,'menu');
  assert.match(state.src,/Arcade.*Combat.*Loop/i);
  assert.equal(state.paused,false);
  assert.equal(state.volume,35);
  await page.reload({waitUntil:'domcontentloaded'});
  state = await audioState();
  assert.equal(state.volume,35);
  assert.equal(state.track,'menu');
  assert.deepEqual(errors,[]);
  console.log('Menu/stage tracks, mute, volume, effects, pause/resume and return to menu passed.');
} finally { await browser.close(); }
