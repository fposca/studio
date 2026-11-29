import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;')});});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:120000});
 await page.getByRole('button',{name:/iniciar carrera/i}).click();
 const wall=await page.evaluate(()=>{cancelAnimationFrame(g.frame);g.reset();g.mode='race';g.time=10;
   const started=g.beginWallStun(24);g.updateCamera(.05);g.emit();g.renderFrame(.05);
   return{started,stun:g.collisions.remaining,protection:g.protection.remaining(g.time),health:g.health,visible:g.player.root.visible};
 });
 assert.equal(wall.started,true);assert.ok(wall.stun>0);assert.equal(wall.protection,5);assert.equal(wall.health,3);
 assert.match(await page.locator('.nk-driver-caption small').textContent(),/PROTEGIDO 5\.0 s/);
 const blocked=await page.evaluate(()=>{
   const rival=g.hurtFromRival({label:'DIABLO'},.9);
   const fire=g.hitInfernalHazard('fireball',g.player.root.position.clone().addScalar(2));
   g.hitByMine(g.player.root.position.clone().addScalar(2),[{id:'player'}]);
   const bomb=g.hurtFromBomb(g.player.root.position.clone().addScalar(2));
   g.hitWitchSpell();const extraStun=g.beginWallStun(30);
   return{rival,fire,bomb,extraStun,health:g.health,curse:g.curse.remaining,protection:g.protection.remaining(g.time)};
 });
 assert.deepEqual(blocked,{rival:false,fire:false,bomb:false,extraStun:false,health:3,curse:0,protection:5});
 const blink=await page.evaluate(()=>{g.time=10.13;g.updateCamera(.05);g.emit();g.renderFrame(.05);
   return{visible:g.player.root.visible,blinkOff:g.blinkOff,protection:g.protection.remaining(g.time)};
 });assert.equal(blink.visible,false);assert.equal(blink.blinkOff,true);
 await page.screenshot({path:'tmp/neonkart-protection-blink.png'});
 const paused=await page.evaluate(()=>{const before=g.protection.remaining(g.time);g.mode='pause';g.loop();cancelAnimationFrame(g.frame);return{before,after:g.protection.remaining(g.time)};});assert.equal(paused.after,paused.before);assert.ok(paused.before>4.8&&paused.before<4.9);
 const ram=await page.evaluate(()=>{g.mode='race';g.time=15;const damage=g.hurtFromRival({label:'DIABLO'},.9);g.updateCamera(.05);g.emit();g.renderFrame(.05);return{damage,health:g.health,protection:g.protection.remaining(g.time),visible:g.player.root.visible};});
 assert.deepEqual(ram,{damage:true,health:2,protection:5,visible:true});
 assert.equal(await page.locator('.nk-driver-caption small').textContent(),'PROTEGIDO 5.0 s');
 const reset=await page.evaluate(()=>{g.reset();g.mode='race';g.updateCamera(.05);g.emit();return{health:g.health,protection:g.protection.remaining(g.time),visible:g.player.root.visible};});
 assert.deepEqual(reset,{health:3,protection:0,visible:true});assert.equal(await page.locator('.nk-driver-caption small').textContent(),'CAM 01 / EN VIVO');
 assert.deepEqual(errors,[]);console.log(JSON.stringify({wall,blocked,blink,paused,ram,reset,errors}));
}finally{await browser.close();}
