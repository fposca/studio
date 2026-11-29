import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const report={};
try {
const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;window.path=sampleTrack;window.metrics=()=>({length:TRACK_LENGTH,width:TRACK_WIDTH});')});});
await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:120000});
await page.evaluate(()=>window.cityGame=g);
await page.getByRole('button',{name:/02.*INFRAMUNDO/i}).click();
await page.waitForFunction(()=>window.g!==window.cityGame&&g.assetsSettled,null,{timeout:120000});
assert.equal(await page.evaluate(()=>cityGame.disposed),true);
await page.getByRole('button',{name:/iniciar carrera/i}).click();
report.assets=await page.evaluate(()=>{cancelAnimationFrame(g.frame);g.reset();g.mode='race';g.time=10;g.lastDamage=-9;g.enableAudio();return{peds:g.pedestrians.length,witches:g.pedestrians.filter(p=>p.kind==='witch'&&p.loaded).length,cop:g.police.actor.loaded};});
assert.deepEqual(report.assets,{peds:15,witches:3,cop:true});
report.pursuit=await page.evaluate(()=>{
 let shots=0,rams=0;const shot=g.police.shoot.bind(g.police),ram=g.police.onEnemyRam;g.police.shoot=(...args)=>{shots++;shot(...args);};g.police.onEnemyRam=(...args)=>{rams++;ram(...args);};
 let previous=path(.33).position;g.player.root.position.copy(previous);g.speed=30;
 for(let i=0;i<300;i++){const at=path(.33+(i+1)*30*.05/metrics().length);g.player.root.position.copy(at.position);g.heading=at.heading;g.time+=.05;g.police.update(.05,{player:g.player.root.position,from:previous,speed:30,heading:g.heading});previous=at.position.clone();}
 return{shots,rams,health:g.health,phase:g.police.state.phase,finite:Number.isFinite(g.police.root.position.x),mode:g.mode};
});console.log('pursuit',JSON.stringify(report.pursuit));assert.ok(report.pursuit.shots>0);assert.ok(report.pursuit.rams>0);assert.ok(report.pursuit.health<3);assert.ok(report.pursuit.finite);
await page.evaluate(()=>{
 g.reset();g.mode='race';g.time=10;g.lastDamage=-9;const p=path(.38),cop=path(.38+7/metrics().length);g.player.root.position.copy(p.position);g.player.root.rotation.y=p.heading;g.heading=p.heading;g.cameraRig.reset(g.heading);g.cameraRig.setCockpit();
 g.police.state.phase='chase';g.police.state.age=5;g.police.actor.gone=false;g.police.root.visible=true;g.police.root.position.copy(cop.position);g.police.root.rotation.set(0,cop.heading,0);g.police.time=.35;g.police.lights(true);g.hitWitchSpell();g.syncAudio();
 g.track.update(g.time,true,g.player.root.position);g.updateCamera(.05);g.emit();g.renderFrame(.05);
});
await page.screenshot({path:'tmp/neonkart-threats-mobile-infernal.png'});
report.hud=await page.evaluate(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom};};return{status:rect('.nk-threat-status'),mirror:rect('.nk-driver-camera'),item:rect('.nk-item-card'),flash:rect('.nk-flash'),gas:rect('.nk-gas'),viewport:{w:innerWidth,h:innerHeight}};});
assert.ok(report.hud.status.x>report.hud.mirror.right);assert.ok(report.hud.status.right<report.hud.item.x);assert.ok(report.hud.status.bottom<=report.hud.flash.y);assert.ok(report.hud.flash.bottom<report.hud.gas.y);
await page.waitForTimeout(180);
report.sound=await page.evaluate(()=>({siren:g.audio.sirenGain.gain.value,master:g.audio.master.gain.value}));assert.ok(report.sound.siren>.03);
await page.getByRole('button',{name:'Silenciar sonido'}).click();await page.waitForTimeout(180);assert.ok(await page.evaluate(()=>g.audio.sirenGain.gain.value<.01));
await page.getByRole('button',{name:'Activar sonido'}).click();
await page.getByRole('button',{name:'Pausar carrera'}).click();
report.pause=await page.evaluate(()=>{const before={slow:g.curse.remaining,time:g.police.time,lights:g.police.beacons.map(b=>b.light.intensity)};g.loop();cancelAnimationFrame(g.frame);return{before,after:{slow:g.curse.remaining,time:g.police.time,lights:g.police.beacons.map(b=>b.light.intensity)},mode:g.mode};});assert.deepEqual(report.pause.before,report.pause.after);assert.equal(report.pause.mode,'pause');
await page.evaluate(()=>{
 g.reset();g.mode='race';g.time=10;const p=path(.5-5/metrics().length,-2),w=g.pedestrians.find(p=>p.kind==='witch');g.player.root.position.copy(p.position);g.heading=p.heading;g.player.root.rotation.y=p.heading;g.cameraRig.reset(g.heading);g.cameraRig.setCockpit();
 w.holder.position.copy(path(.5,1).position);w.attack.phase='cast';w.attack.elapsed=.75;g.setPedVisual(w,'cast');w.holder.rotation.y=Math.atan2(w.holder.position.x-p.position.x,w.holder.position.z-p.position.z);w.mixer.update(.75);g.witchSpells.charge(w,g.player.root.position);
 g.track.update(g.time,true,g.player.root.position);g.updateCamera(.05);g.emit();g.renderFrame(.05);
});await page.screenshot({path:'tmp/neonkart-witch-close-infernal.png'});
report.errors=errors;await writeFile('tmp/neonkart-threats-mobile-review.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));assert.deepEqual(errors,[]);
}finally{await browser.close();}
