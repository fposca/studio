import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try {
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/NeonKartGame.js*',async route=>{
  const response=await route.fetch();
  await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState; window.testKart=this;')});
 });
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.testKart?.items);
 await page.evaluate(()=>{const g=window.testKart;cancelAnimationFrame(g.frame);g.mode='race';g.items.inventory.award('water',3);g.items.inventory.award('bazooka',3);g.emit();});
 await page.getByRole('button',{name:/PULSO DE AGUA: 3 cargas/}).click();
 const afterClick=await page.locator('.nk-item-info strong').innerText();
 await page.keyboard.press('q');
 const afterQ=await page.locator('.nk-item-info strong').innerText();
 await page.screenshot({path:'tmp/neonkart-arsenal-desktop.png'});
 const blast=await page.evaluate(()=>{
  const g=window.testKart,kart=g.karts[1];
  g.time=6;
  g.items.fire(g.player.root.position,g.heading,0);
  const shot=g.items.projectiles.at(-1),point=shot.mesh.position;
  kart.root.position.copy(point);kart.root.position.x+=2;
  shot.travelled=58;
  g.items.updateProjectiles(.05,[],g.karts.slice(1));
  return {stun:kart.collisions.remaining,shotCount:g.items.projectiles.length,blastCount:g.items.blastEffects.length};
 });
 assert.equal(afterClick,'PULSO DE AGUA');assert.equal(afterQ,'BAZUCA');assert.ok(blast.stun>2);assert.equal(blast.shotCount,0);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({afterClick,afterQ,blast,errors},null,2));
 await page.close();
} finally {await browser.close();}
