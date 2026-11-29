import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl'] });
const page=await browser.newPage({viewport:{width:1280,height:720}}), errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
await page.route('**/items-review.html',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}#host{width:100vw;height:100vh}</style><div id="host"></div><button id="start" style="position:absolute;top:0">start</button>'}));
await page.goto('http://127.0.0.1:5177/items-review.html');
await page.evaluate(async()=>{const {NeonKartGame}=await import('/NeonKartGame.js');window.g=new NeonKartGame(document.querySelector('#host'),s=>window.state=s);cancelAnimationFrame(g.frame);document.querySelector('#start').onclick=()=>g.start();
 window.step=dt=>{g.time+=dt;g.items.tick(dt);g.updatePlayer(dt);g.updateItems(dt);g.updateCamera(dt);};
 window.render=()=>{g.city.update(.016,g.player.root.position);g.track.update(g.time,true,g.player.root.position);g.renderer.render(g.scene,g.camera);};
});
await page.waitForFunction(()=>g.assetsSettled,{},{timeout:60000});await page.click('#start');await page.evaluate(()=>document.querySelector('#start').remove());
const initial=await page.evaluate(()=>{g.items.tick(0);g.updateCamera(.016);render();return {boxes:g.items.crates.length,models:g.karts.filter(k=>k.loaded).length};});
assert.equal(initial.boxes,18);assert.equal(initial.models,4);await page.screenshot({path:'tmp/neonkart-items-track.png'});
const underside=await page.evaluate(()=>{
 const box=g.items.crates[1];g.items.inventory.bag=['health'];g.health=2;g.player.root.position.set(box.x,0,box.z+2);g.speed=16;
 g.setControl('gas',true);g.setControl('jump',true);for(let i=0;i<9;i++)step(1/60);
 g.setControl('jump',false);g.setControl('gas',false);render();
 return {health:g.health,cooldown:box.cooldown,visible:box.body.visible,particles:g.items.particles.length,popups:g.items.popups.length,flash:g.flash};
});
assert.equal(underside.health,3);assert.ok(underside.cooldown>13);assert.equal(underside.visible,false);assert.ok(underside.popups>0);
await page.screenshot({path:'tmp/neonkart-items-health.png'});
const weapons={};
for(const type of ['fire','water','shrapnel']){
 const start=await page.evaluate(type=>{
  g.reset();g.mode='race';g.health=2;g.player.root.position.set(-22,0,12);g.heading=0;
  const ped=g.pedestrians[0];ped.holder.position.set(-22,0,-4);ped.z=-4;ped.baseX=-22;ped.gone=false;ped.mode='walk';
  g.items.inventory.award(type,g.health);g.updateCamera(.016);return g.items.inventory.weapon.ammo;
 },type);
 await page.keyboard.down('KeyF');
 const flight=await page.evaluate(()=>{for(let i=0;i<10;i++){g.time+=1/60;g.items.tick(1/60);g.updateItems(1/60);g.updateCamera(1/60);}render();return {shots:g.items.projectiles.length,ammo:g.items.inventory.weapon?.ammo||0};});
 await page.screenshot({path:`tmp/neonkart-items-${type}.png`});
 const hit=await page.evaluate(()=>{for(let i=0;i<65;i++){g.time+=1/60;g.items.tick(1/60);g.updateItems(1/60);}return {score:g.score,health:g.health,mode:g.pedestrians[0].mode,ammo:g.items.inventory.weapon?.ammo||0,shots:g.items.projectiles.length};});
 assert.equal(hit.score,100);assert.equal(hit.health,2);assert.equal(hit.mode,'fall');assert.equal(hit.ammo,start-1);
 // Holding F must not consume a second charge.
 await page.keyboard.up('KeyF');await page.evaluate(()=>g.updateItems(1/60));
 const depleted=await page.evaluate(()=>{
  let fired=0;while(g.items.inventory.weapon){g.items.tick(1);if(g.fireWeapon())fired++;}
  return {additional:fired,empty:g.fireWeapon()};
 });assert.equal(depleted.additional,start-1);assert.equal(depleted.empty,false);
 weapons[type]={start,flight,hit,depleted};
}
const boost=await page.evaluate(()=>{
 g.reset();g.mode='race';g.items.inventory.award('boost',3);g.receiveItem({type:'boost',health:3});g.setControl('gas',true);
 for(let i=0;i<60;i++)step(1/60);const fast=g.speed, remaining=g.items.inventory.boostRemaining;
 const before={remaining,boxes:g.items.crates[0].cooldown};
 g.togglePause();const paused=g.items.inventory.boostRemaining;
 g.updateCamera(1/60);g.togglePause();
 // Keep the test on a straight while the real simulation clock consumes the turbo.
 for(let i=0;i<301;i++){g.player.root.position.set(-22,0,40);g.heading=0;step(1/60);}
 const expired={remaining:g.items.inventory.boostRemaining,speed:g.speed};
 for(let i=0;i<60;i++){g.player.root.position.set(-22,0,40);step(1/60);}
 return {fast,before,paused,expired,normal:g.speed};
});
assert.ok(boost.fast>40);assert.equal(boost.paused,boost.before.remaining);assert.equal(boost.expired.remaining,0);assert.equal(boost.normal,31);
const lifecycle=await page.evaluate(()=>{
 g.reset();g.mode='race';const box=g.items.crates[0];box.cooldown=14;g.items.tick(13.9);const hidden=!box.body.visible;g.items.tick(.2);const respawned=box.body.visible;
 g.items.inventory.award('water',3);g.fireWeapon();g.items.inventory.award('boost',3);g.reset();
 return {hidden,respawned,ammo:g.items.inventory.weapon,boost:g.items.inventory.boostRemaining,shots:g.items.projectiles.length,particles:g.items.particles.length};
});
assert.ok(lifecycle.hidden&&lifecycle.respawned);assert.equal(lifecycle.ammo,null);assert.equal(lifecycle.shots,0);assert.equal(lifecycle.boost,0);assert.equal(lifecycle.particles,0);
const blocked=await page.evaluate(()=>{
 g.reset();g.mode='race';g.player.root.position.set(-22,0,20);g.heading=Math.PI/2;g.items.inventory.award('shrapnel',3);g.fireWeapon();
 for(let i=0;i<35;i++){g.items.tick(.05);g.items.updateProjectiles(.05,g.pedestrians);}
 return g.items.projectiles.length;
});assert.equal(blocked,0);
await page.evaluate(()=>g.dispose());
const report={initial,underside,weapons,boost,lifecycle,blocked,errors};console.log(JSON.stringify(report,null,2));await writeFile('tmp/neonkart-items-review.json',JSON.stringify(report,null,2));assert.deepEqual(errors,[]);await browser.close();
