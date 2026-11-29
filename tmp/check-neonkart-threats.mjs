import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const reports=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});const errors=[],warnings=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()==='warning'&&/binding|animation|load|model/i.test(m.text()))warnings.push(m.text());});
 await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;window.path=sampleTrack;window.metrics=()=>({length:TRACK_LENGTH,width:TRACK_WIDTH});')});});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:120000});
 await page.getByRole('button',{name:/iniciar carrera/i}).click();
 const loaded=await page.evaluate(()=>{
  cancelAnimationFrame(g.frame);window.resetRun=()=>{g.reset();g.mode='race';g.countdownRemaining=0;g.time=10;g.lastDamage=-9;g.enableAudio();};resetRun();
  window.render=()=>{g.track.update(g.time+3,true,g.player.root.position);g.updateCamera(.05);g.emit();g.renderFrame(.05);};
  return {police:g.police.actor.loaded,witches:g.pedestrians.filter(p=>p.kind==='witch').map(p=>({loaded:p.loaded,clips:Object.values(p.actions).map(a=>a.getClip().name)}))};
 });
 assert.equal(loaded.police,true);assert.equal(loaded.witches.length,3);assert.ok(loaded.witches.every(w=>w.loaded&&w.clips.includes('Charged_Spell_Cast')&&w.clips.includes('Jump_and_Slam_Back_Down')));
 const witch=await page.evaluate(()=>{
  const w=g.pedestrians.find(p=>p.kind==='witch');window.w=w;const at=path(.19-13/metrics().length);g.player.root.position.copy(at.position);g.heading=at.heading;g.player.root.rotation.y=g.heading;g.cameraRig.reset(g.heading);w.attack.cooldown=0;
  g.updatePedestrians(.05);const windup=w.mode;g.witchSpells.charge(w,g.player.root.position);render();
  return{windup,charges:g.witchSpells.charges.size,health:g.health};
 });assert.equal(witch.windup,'cast');assert.ok(witch.charges>0);
 await page.screenshot({path:'tmp/neonkart-witch-casting.png'});
 const spell=await page.evaluate(()=>{
  for(let i=0;i<25;i++){g.updatePedestrians(.05);g.witchSpells.update(.05,g.player.root.position,g.player.root.position);g.items.effects.update(.05);}
  const launched=g.witchSpells.shots.length;g.speed=30;
  for(let i=0;i<30&&!g.curse.remaining;i++)g.witchSpells.update(.05,g.player.root.position,g.player.root.position);
  const result={launched,slow:g.curse.remaining,health:g.health,speed:g.speed};
  g.touch.gas=true;for(let i=0;i<10;i++)g.updatePlayer(.05);result.acceleratingSpeed=g.speed;g.touch.gas=false;
  const before=g.curse.remaining;g.mode='pause';g.loop();cancelAnimationFrame(g.frame);result.pauseFrozen=g.curse.remaining===before;g.mode='race';render();return result;
 });console.log('spell',JSON.stringify(spell));assert.ok(spell.slow>0);assert.equal(spell.health,3);assert.ok(spell.speed<20&&spell.acceleratingSpeed<20);assert.equal(spell.pauseFrozen,true);
 await page.screenshot({path:'tmp/neonkart-witch-curse.png'});
 for(const cockpit of [false,true]){
  const splat=await page.evaluate(cockpit=>{
   resetRun();const w=g.pedestrians.find(p=>p.kind==='witch'),at=path(.19);g.heading=at.heading;g.cameraRig.reset(g.heading);if(cockpit)g.cameraRig.setCockpit();
   g.player.root.position.copy(w.holder.position);g.itemPrevious.copy(g.player.root.position).addScaledVector(at.tangent,-4);g.player.root.position.addScaledVector(at.tangent,1);g.speed=30;g.pedestrianSweepReady=true;
   g.updateCamera(.05);g.updatePedestrians(.05);const mode=w.mode,flight=w.cameraFlight,clip=w.actions.fall.getClip().name;
   for(let i=0;i<15;i++){g.updatePedestrians(.05);g.updateCamera(.05);}render();
   return{mode,flight,clip,gone:w.gone,splashes:g.greenSplatter.splashes.filter(s=>s.glass).length,health:g.health,score:g.score};
  },cockpit);console.log('splat',cockpit,JSON.stringify(splat));assert.equal(splat.mode,'fall');assert.equal(splat.flight,true);assert.equal(splat.gone,true);assert.equal(splat.splashes,11);assert.equal(splat.health,3);
  await page.screenshot({path:`tmp/neonkart-witch-glass-${cockpit?'inside':'outside'}.png`});
  assert.equal(await page.evaluate(()=>{g.greenSplatter.update(5);return g.greenSplatter.canvas.style.opacity;}),'0');
 }
 const pursuit=await page.evaluate(()=>{
  resetRun();g.speed=30;for(let i=0;i<34;i++)g.police.update(.05,{player:g.player.root.position,from:g.player.root.position,speed:30,heading:g.heading});
  g.syncAudio();return{active:g.police.active,health:g.police.state.health,visible:g.police.root.visible,lights:g.police.beacons.map(b=>b.light.intensity)};
 });assert.equal(pursuit.active,true);assert.equal(pursuit.health,3);assert.ok(pursuit.lights.some(x=>x>100));
 await page.waitForTimeout(180);const siren=await page.evaluate(()=>g.audio.sirenGain.gain.value);assert.ok(siren>.03);
 await page.evaluate(()=>{g.mode='pause';g.syncAudio();});await page.waitForTimeout(180);const quiet=await page.evaluate(()=>g.audio.sirenGain.gain.value);assert.ok(quiet<.01);
 const bullets=await page.evaluate(()=>{
  g.mode='race';g.syncAudio();const p=path(.08);g.player.root.position.copy(p.position);g.heading=p.heading;
  g.police.progress=.08-12/metrics().length;const cop=path(g.police.progress);g.police.root.position.copy(cop.position);g.police.root.rotation.y=cop.heading;
  g.police.shoot(g.player.root.position,g.heading,0);const fired=g.police.bullets.length;
  for(let i=0;i<12;i++)g.police.updateBullets(.05,g.player.root.position,g.player.root.position);
  return{fired,health:g.health,red:Number(g.damageOverlay.style.opacity)};
 });assert.equal(bullets.fired,1);assert.equal(bullets.health,2);assert.ok(bullets.red>.5);
 const rams=await page.evaluate(()=>{
  resetRun();g.police.state.phase='chase';g.police.state.age=5;g.police.actor.gone=false;g.police.root.visible=true;
  const p=path(.08);g.player.root.position.copy(p.position);g.heading=p.heading;g.police.progress=.08-3.1/metrics().length;const a=path(g.police.progress);g.police.root.position.copy(a.position);g.police.speed=45;g.police.state.phase='ram';g.police.state.ramTime=.8;g.police.state.ramLane=0;
  g.police.update(.05,{player:g.player.root.position,from:g.player.root.position,speed:0,heading:g.heading});const incoming={health:g.health,cop:g.police.state.health};
  resetRun();g.police.state.phase='chase';g.police.state.age=5;g.police.actor.gone=false;g.police.root.visible=true;
  const hit=()=>{
    const cop=path(.08);g.police.progress=.08;g.police.lane=0;g.police.root.position.copy(cop.position);g.police.root.rotation.y=cop.heading;g.police.speed=0;g.police.state.phase='recover';g.police.state.recover=2;g.police.contactCooldown=0;g.police.touching=false;
    const from=path(.08-4/metrics().length).position,to=path(.08-1/metrics().length).position;g.player.root.position.copy(to);g.heading=cop.heading;g.speed=30;
    g.police.update(.05,{player:to,from,speed:30,heading:cop.heading});
  };
  hit();const first=g.police.state.health;
  g.police.update(.05,{player:g.player.root.position,from:g.player.root.position,speed:0,heading:g.heading});const persistent=g.police.state.health;
  hit();const second=g.police.state.health;hit();const third=g.police.state.health,fall=g.police.actor.mode;
  for(let i=0;i<34;i++)g.police.update(.05,{player:g.player.root.position,from:g.player.root.position,speed:0,heading:g.heading});
  return{incoming,first,persistent,second,third,fall,score:g.score,health:g.health,gone:g.police.actor.gone,cooldown:g.police.state.cooldown};
 });console.log('rams',JSON.stringify(rams));assert.equal(rams.incoming.health,2);assert.equal(rams.incoming.cop,3);assert.deepEqual([rams.first,rams.persistent,rams.second,rams.third],[2,2,1,0]);assert.equal(rams.fall,'fall');assert.equal(rams.health,3);assert.equal(rams.gone,true);assert.equal(rams.score,300);
 const weapons=await page.evaluate(()=>{
  resetRun();g.police.state.phase='chase';g.police.actor.gone=false;g.police.root.visible=true;const p=path(.08),cop=path(.08+8/metrics().length);g.player.root.position.copy(p.position);g.heading=p.heading;g.police.root.position.copy(cop.position);g.police.root.rotation.y=cop.heading;
  const hp=[];g.items.inventory.weapon={type:'shrapnel',ammo:3};
  for(let n=0;n<3;n++){g.items.inventory.cooldown=0;g.fireWeapon();for(let i=0;i<8;i++)g.items.updateProjectiles(.05,[g.police.actor]);hp.push(g.police.state.health);}
  return{hp,score:g.score,fall:g.police.actor.mode};
 });console.log('weapons',JSON.stringify(weapons));assert.deepEqual(weapons.hp,[2,1,0]);assert.equal(weapons.score,300);
 await page.evaluate(()=>{
  resetRun();g.police.state.phase='chase';g.police.actor.gone=false;g.police.root.visible=true;g.police.state.age=6;
  const p=path(.08),cop=path(.08+6/metrics().length);g.player.root.position.copy(p.position);g.heading=p.heading;g.cameraRig.reset(g.heading);g.police.root.position.copy(cop.position);g.police.root.rotation.y=cop.heading;g.police.time=.05;g.police.lights(true);g.curse.hit();render();
 });await page.screenshot({path:'tmp/neonkart-police-pursuit.png'});
 const reset=await page.evaluate(()=>{resetRun();return{police:g.police.active,slow:g.curse.remaining,bullets:g.police.bullets.length,spells:g.witchSpells.shots.length,splats:g.greenSplatter.splashes.length};});assert.deepEqual(reset,{police:false,slow:0,bullets:0,spells:0,splats:0});
 reports.push({loaded,witch,spell,pursuit,siren,quiet,bullets,rams,weapons,reset,errors,warnings});
 await writeFile('tmp/neonkart-threats-review.json',JSON.stringify(reports,null,2));console.log('errors',JSON.stringify(errors.map(e=>e.slice(0,2000))));console.log('warnings',JSON.stringify(warnings));assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
 await page.close();
}finally{await browser.close();}
