import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const reports=[];
try{
for(const [name,width,height,mobile] of [['desktop',1440,810,false],['mobile',800,360,true]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||/PropertyBinding|No target node/.test(m.text()))errors.push(m.text())});
 await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState; window.g = this;')});});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:90000});
 const loaded=await page.evaluate(()=>{cancelAnimationFrame(g.frame);window.cues=[];const cue=g.countdownTrack.cue.bind(g.countdownTrack);g.countdownTrack.cue=(...args)=>{cues.push(args[0]);return cue(...args)};return {count:g.pedestrians.length,actors:g.pedestrians.filter(p=>p.kind!=='elder').map(p=>({kind:p.kind,loaded:p.loaded,visible:p.holder.visible,actions:Object.keys(p.actions??{})})),duration:g.countdownTrack.buffer.duration};});
 assert.equal(loaded.count,12);assert.ok(loaded.actors.every(a=>a.loaded&&a.visible));assert.ok(loaded.duration>4&&loaded.duration<4.3);
 await page.getByRole('button',{name:/iniciar carrera/i}).click();
 const countdown=await page.evaluate(async()=>{
  window.sounds=[];const play=g.audio.play.bind(g.audio);g.audio.play=(...args)=>{sounds.push(args[0]);return play(...args)};
  const source=g.countdownTrack.source;await new Promise(r=>setTimeout(r,80));g.togglePause();const paused=g.countdownTrack.source===null,offset=g.countdownTrack.offset;
  g.togglePause();const resumed=g.countdownTrack.source!==null&&g.countdownTrack.source!==source;
  const positions=g.pedestrians.map(p=>p.holder.position.toArray());
  g.updateCountdown(1);g.updateCountdown(1);g.updateCountdown(1);
  return {cues:cues.slice(),paused,offset,resumed,mode:g.mode,positionsUnchanged:g.pedestrians.every((p,i)=>p.holder.position.toArray().every((n,j)=>n===positions[i][j])),synthetic:sounds.filter(s=>s==='countdown'||s==='go')};
 });
 assert.deepEqual(countdown.cues,[3,2,1,0]);assert.ok(countdown.paused&&countdown.resumed&&countdown.offset>0);assert.equal(countdown.mode,'race');assert.ok(countdown.positionsUnchanged);assert.deepEqual(countdown.synthetic,[]);
 const casting=await page.evaluate(()=>{
  g.reset();g.mode='race';g.time=4;g.player.root.position.set(-22,0,-30);g.itemPrevious.copy(g.player.root.position);g.heading=0;g.speed=0;
  const actor=g.pedestrians.find(p=>p.kind==='saladino');window.actor=actor;
  for(const p of g.pedestrians){p.gone=p!==actor;p.holder.visible=p===actor;}
  actor.baseX=-22;actor.baseZ=actor.z=-47;actor.holder.position.set(-22,0,-47);actor.attack.cooldown=0;actor.phase=0;
  g.updatePedestrians(.016);
  const bone=[];actor.holder.traverse(o=>{if(o.isBone&&/Hand$/.test(o.name))bone.push(o)});window.hand=bone[0];const V=g.player.root.position.constructor;
  actor.holder.updateMatrixWorld(true);const before=hand?.getWorldPosition(new V()).toArray();
  for(let i=0;i<28;i++){g.time+=.016;g.updatePedestrians(.016);actor.mixer.update(.016);g.updateItems(.016);}
  actor.holder.updateMatrixWorld(true);const after=hand?.getWorldPosition(new V()).toArray();
  g.updateCamera(.016);g.camera.position.set(-16,3.2,-40);g.camera.lookAt(-22,1.3,-47);g.emit();g.renderFrame(.05);
  return{phase:actor.attack.phase,mode:actor.mode,running:actor.actions.cast.isRunning(),charge:g.fireBombs.charges.size,bombs:g.fireBombs.bombs.length,before,after};
 });
 assert.equal(casting.phase,'cast');assert.equal(casting.mode,'cast');assert.ok(casting.running);assert.equal(casting.charge,1);assert.equal(casting.bombs,0);assert.notDeepEqual(casting.before,casting.after);
 await page.screenshot({path:`tmp/neonkart-saladino-windup-${name}.png`});
 const flight=await page.evaluate(()=>{
  for(let i=0;i<40&&!g.fireBombs.bombs.length;i++){g.time+=.016;g.updatePedestrians(.016);actor.mixer.update(.016);}
  for(let i=0;i<17;i++){g.time+=.016;g.updateItems(.016);}
  g.camera.position.set(-14,5,-34);g.camera.lookAt(-22,2,-41);g.renderFrame(.05);
  return{bombs:g.fireBombs.bombs.length,charges:g.fireBombs.charges.size,hot:g.items.effects.hot.geometry.instanceCount,marker:g.fireBombs.bombs[0]?.marker.visible,sound:sounds.includes('bombThrow')};
 });
 assert.equal(flight.bombs,1);assert.equal(flight.charges,0);assert.ok(flight.hot>0&&flight.marker&&flight.sound);
 await page.screenshot({path:`tmp/neonkart-saladino-bomb-${name}.png`});
 const damage=await page.evaluate(()=>{
  const before=g.health;for(let i=0;i<90&&g.fireBombs.bombs.length;i++){g.time+=.016;g.updateItems(.016);}
  g.updateCamera(.016);g.emit();g.renderFrame(.05);
  return{before,after:g.health,red:Number(g.damageOverlay.style.opacity),stun:g.collisions.remaining,impact:sounds.includes('bombImpact'),bombs:g.fireBombs.bombs.length};
 });
 assert.equal(damage.before-damage.after,1);assert.ok(damage.red>0&&damage.impact);assert.equal(damage.stun,0);assert.equal(damage.bombs,0);
 const avoidance=await page.evaluate(()=>{
  g.health=3;g.lastDamage=-9;g.time+=2;g.fireBombs.reset();g.player.root.position.set(-22,0,-30);g.itemPrevious.copy(g.player.root.position);
  g.fireBombs.launch(actor,g.player.root.position,0,0);const before=g.fireBombs.bombs[0].mesh.position.clone();
  g.mode='pause';g.updateItems(.5);g.updatePedestrians(.5);const frozen=g.fireBombs.bombs[0].mesh.position.equals(before);g.mode='race';
  g.player.root.position.x-=6;g.itemPrevious.copy(g.player.root.position);
  for(let i=0;i<120;i++){g.time+=.016;g.updateItems(.016);}
  const dodged=g.health===3&&g.fireBombs.bombs.length===0;
  g.hurtFromBomb(g.player.root.position);const first=g.health;g.hurtFromBomb(g.player.root.position);const second=g.health;
  return{frozen,dodged,first,second};
 });
 assert.ok(avoidance.frozen&&avoidance.dodged);assert.equal(avoidance.first,2);assert.equal(avoidance.second,2);
 const cancel=await page.evaluate(()=>{
  g.reset();g.mode='race';g.time=4;g.player.root.position.set(-22,0,-30);g.itemPrevious.copy(g.player.root.position);g.speed=20;
  actor.attack.cooldown=0;actor.holder.position.set(-22,0,-47);actor.baseX=-22;actor.baseZ=-47;
  for(const p of g.pedestrians){p.gone=p!==actor;p.holder.visible=p===actor;}
  g.updatePedestrians(.016);g.hitPedestrian(actor,true);g.hitPedestrian(actor,true);
  for(let i=0;i<90;i++){g.time+=.016;g.updatePedestrians(.016);g.updateItems(.016);}
  return{score:g.score,phase:actor.attack.phase,charges:g.fireBombs.charges.size,bombs:g.fireBombs.bombs.length,gone:actor.gone};
 });
 assert.equal(cancel.score,100);assert.equal(cancel.phase,'down');assert.equal(cancel.charges,0);assert.equal(cancel.bombs,0);assert.ok(cancel.gone);
 const chair=await page.evaluate(()=>{
  g.reset();g.mode='race';g.time=4;g.speed=31;g.heading=0;g.player.root.position.set(-22,0,25);
  const chair=g.pedestrians.find(p=>p.kind==='wheelchair');window.chair=chair;
  for(const p of g.pedestrians){p.gone=p!==chair;p.holder.visible=p===chair;}
  chair.baseX=-22;chair.baseZ=chair.z=0;chair.normalX=1;chair.normalZ=0;chair.phase=0;chair.holder.position.set(-22,0,0);
  const x=chair.holder.position.x;g.updatePedestrians(.1);const speed=Math.abs(chair.holder.position.x-x)/.1;
  chair.phase=0;chair.holder.position.set(-22,0,0);g.itemPrevious.set(-22,0,4);g.player.root.position.set(-22,0,-4);g.pedestrianSweepReady=true;
  g.updatePedestrians(.016);g.hitPedestrian(chair,true);g.updatePedestrians(.8);
  g.updateCamera(.016);g.camera.position.set(-15,5,-1);g.camera.lookAt(chair.holder.position);g.emit();g.renderFrame(.05);
  return{speed,score:g.score,amount:g.scoreRewards.at(-1)?.amount,mode:chair.mode,y:chair.holder.position.y,turn:chair.holder.rotation.y-chair.flyYaw,health:g.health};
 });
 assert.ok(chair.speed>6);assert.equal(chair.score,200);assert.equal(chair.amount,200);assert.equal(chair.mode,'fall');assert.ok(chair.y>3);assert.ok(Math.abs(chair.turn-Math.PI)<.01);assert.equal(chair.health,3);
 await page.screenshot({path:`tmp/neonkart-wheelchair-spin-${name}.png`});
 const chairEnd=await page.evaluate(()=>{g.updatePedestrians(.81);return{gone:chair.gone,visible:chair.holder.visible,turn:chair.holder.rotation.y-chair.flyYaw};});assert.ok(chairEnd.gone&&!chairEnd.visible);assert.ok(Math.abs(chairEnd.turn-2*Math.PI)<.01);
 const armed=await page.evaluate(()=>{
  const results=[];
  for(const kind of ['saladino','wheelchair']){
   g.reset();g.mode='race';g.time=4;g.player.root.position.set(-22,0,16);g.itemPrevious.copy(g.player.root.position);g.heading=0;g.speed=0;
   const target=g.pedestrians.find(p=>p.kind===kind);
   for(const p of g.pedestrians){p.gone=p!==target;p.holder.visible=p===target;}
   target.holder.position.set(-22,0,8);g.items.inventory.award('water',3);g.cameraRig.setCockpit();g.fireWeapon();
   for(let i=0;i<60&&g.score===0;i++){g.time+=.02;g.updateItems(.02);}
   results.push({kind,score:g.score,mode:target.mode,ammo:g.items.inventory.weapon?.ammo});
  }return results;
 });
 for(const hit of armed){assert.equal(hit.score,hit.kind==='saladino'?100:200);assert.equal(hit.mode,'fall');assert.equal(hit.ammo,2);}
 const audio=await page.evaluate(async()=>{
  const {KartAudio}=await import('/KartAudio.js');const {KartCountdownTrack}=await import('/KartCountdown.js');const result=[];
  for(const cue of [3,2,1,0,'bombThrow','bombImpact'])for(const muted of [false,true]){
   const context=new OfflineAudioContext(1,48000*2,48000),sound=new KartAudio(context);sound.update({enabled:true,muted,running:false});
   let track=null;if(typeof cue==='number'){track=new KartCountdownTrack();track.buffer=g.countdownTrack.buffer;track.cue(cue,context,sound.master);}else sound.play(cue);
   const samples=(await context.startRendering()).getChannelData(0);let peak=0,tail=0;for(let i=0;i<samples.length;i++){peak=Math.max(peak,Math.abs(samples[i]));if(i>80000)tail=Math.max(tail,Math.abs(samples[i]));}
   result.push({cue,muted,peak,tail});track?.stop();sound.dispose();
  }return result;
 });
 for(const sound of audio){assert.ok(sound.muted?sound.peak===0:sound.peak>.005&&sound.peak<1,JSON.stringify(sound));assert.equal(sound.tail,0);}
 const reset=await page.evaluate(()=>{g.reset();return{score:g.score,health:g.health,visible:g.pedestrians.filter(p=>p.holder.visible).length,down:g.pedestrians.filter(p=>p.gone).length,bombs:g.fireBombs.bombs.length,charge:g.fireBombs.charges.size,countdown:g.countdownTrack.source};});
 assert.equal(reset.score,0);assert.equal(reset.health,3);assert.equal(reset.visible,12);assert.equal(reset.down,0);assert.equal(reset.bombs,0);assert.equal(reset.charge,0);assert.equal(reset.countdown,null);
 assert.deepEqual(errors,[]);reports.push({name,loaded,countdown,casting,flight,damage,avoidance,cancel,chair,chairEnd,armed,audio,reset,errors});console.log(`${name}: countdown MP3, cast animation, bombs/damage, interrupt, wheelchair +200/360, audio/mute and reset OK`);await page.close();
}
await writeFile('tmp/neonkart-saladino-review.json',JSON.stringify(reports,null,2));
}finally{await browser.close();}
