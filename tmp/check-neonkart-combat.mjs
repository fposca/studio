import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const reports=[];
try {
 for(const mobile of [false,true]) {
  const page=await browser.newPage({viewport:{width:mobile?800:1440,height:mobile?360:810},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();const body=(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState; window.g = this;');await route.fulfill({response,body});});
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/iniciar carrera/i}).click({timeout:60000});
  await page.evaluate(()=>{cancelAnimationFrame(g.frame);window.sounds=[];window.vibrations=[];const original=g.audio.play.bind(g.audio);g.audio.play=(...a)=>{sounds.push(a[0]);original(...a);};Object.defineProperty(navigator,'vibrate',{configurable:true,value:p=>{vibrations.push(p);return true;}});});
  const ai=await page.evaluate(async()=>{
   const {sampleTrack,TRACK_LENGTH,canDrive}=await import('/track.js');
   g.reset();g.mode='race';g.time=4;g.karts[1].progress=.08;g.karts[2].progress=.55;g.karts[3].progress=.75;
   for(const k of g.karts.slice(1))k.root.position.copy(sampleTrack(k.progress,k.driver.lane).position);
   const k=g.karts[1];k.driver.cooldown=0;let progress=.08+8/TRACK_LENGTH;
   const phases=new Set(), lanes=[],bad=[];let attacked=false;
   for(let i=0;i<150;i++){
    g.time+=1/30;progress+=20/30/TRACK_LENGTH;const p=sampleTrack(progress,2.5);
    g.player.root.position.copy(p.position);g.heading=p.heading;g.speed=20;g.updateRivals(1/30);
    phases.add(k.driver.phase);lanes.push(k.driver.lane);if(!canDrive(k.root.position.x,k.root.position.z))bad.push(i);
    if(g.health<3){attacked=true;break;}
   }
   g.updateCamera(1/60);g.emit();g.renderFrame(.05);
   return {attacked,phases:[...phases],laneStart:lanes[0],laneEnd:lanes.at(-1),health:g.health,bad,red:Number(g.damageOverlay.style.opacity),shake:g.cameraRig.shake,vibrations:vibrations.length};
  });
  assert.ok(ai.attacked,'pursuit must actually connect an attack in gameplay');assert.ok(ai.phases.includes('aim')&&ai.phases.includes('ram'));assert.deepEqual(ai.bad,[]);
  assert.equal(ai.health,2);assert.ok(ai.red>.4&&ai.shake>0);assert.ok(ai.vibrations>0);
  await page.screenshot({path:`tmp/neonkart-damage-${mobile?'mobile':'desktop'}.png`});
  await page.evaluate(()=>{g.cameraRig.setCockpit();g.updateCamera(1/60);g.renderFrame(.05);});
  await page.screenshot({path:`tmp/neonkart-damage-interior-${mobile?'mobile':'desktop'}.png`});
  const pauseDamage=await page.evaluate(()=>{const before=g.damageRemaining;g.mode='pause';g.updateCamera(.5);const paused=g.damageRemaining;g.mode='race';g.updateCamera(1);return{before,paused,cleared:Number(g.damageOverlay.style.opacity)};});
  assert.equal(pauseDamage.before,pauseDamage.paused);assert.equal(pauseDamage.cleared,0);
  const stun=await page.evaluate(async()=>{
   const {sampleTrack}=await import('/track.js');g.reset();g.mode='race';g.time=4;
   const k=g.karts[1];k.progress=.12;g.karts[2].progress=.5;g.karts[3].progress=.7;
   const p=sampleTrack(.12,k.driver.lane);g.player.root.position.copy(p.position);g.player.root.position.z+=2.4;g.heading=p.heading;g.speed=31;
   g.updateRivals(0);g.updateCamera(1/60);g.emit();g.renderFrame(.05);
   const before={progress:k.progress,remaining:k.collisions.remaining,health:g.health,playerStun:g.collisions.remaining,birds:k.stunEffect.root.visible};
   for(let i=0;i<10;i++){g.time+=.05;g.updateRivals(.05);}
   const after={progress:k.progress,remaining:k.collisions.remaining};
   g.mode='pause';g.updateRivals(1);const paused=k.collisions.remaining;g.mode='race';g.updateCamera(1/60);g.renderFrame(.05);
   return{before,after,paused};
  });
  assert.ok(stun.before.remaining>0&&stun.before.birds);assert.equal(stun.before.health,3);assert.equal(stun.before.playerStun,0);
  assert.equal(stun.before.progress,stun.after.progress);assert.ok(stun.after.remaining<stun.before.remaining);assert.equal(stun.after.remaining,stun.paused);
  await page.screenshot({path:`tmp/neonkart-rival-birds-${mobile?'mobile':'desktop'}.png`});
  const weapons=[];
  for(const type of ['fire','water']) {
   const flight=await page.evaluate(type=>{
    g.reset();g.mode='race';g.time=4;g.player.root.position.set(-22,0,17);g.heading=0;
    g.pedestrians.forEach((p,i)=>{p.holder.position.set(i?-80:-22,0,i?80:9);p.z=i?80:9;});
    g.items.inventory.award(type,3);sounds.length=0;g.fireWeapon();
    for(let i=0;i<3;i++){g.time+=.02;g.items.updateProjectiles(.02,g.pedestrians);g.items.updateEffects(.02,g.player.root.position,0,0,false);}
    for(let i=0;i<30;i++)g.updateCamera(1/60);g.emit();g.renderFrame(.05);
    return {type,shots:g.items.projectiles.length,hot:g.items.effects.hot.geometry.instanceCount,soft:g.items.effects.soft.geometry.instanceCount,ammo:g.items.inventory.weapon?.ammo??0,sounds:[...sounds]};
   },type);
   assert.ok(flight.shots>0);assert.ok(type==='fire'?flight.hot>0:flight.soft>0);
   await page.screenshot({path:`tmp/neonkart-${type}-flight-${mobile?'mobile':'desktop'}.png`});
   const impact=await page.evaluate(type=>{
    for(let i=0;i<30&&g.pedestrians[0].mode!=='fall';i++){g.time+=.02;g.items.updateProjectiles(.02,g.pedestrians);g.items.updateEffects(.02,g.player.root.position,0,0,false);}
    for(let i=0;i<8;i++){g.time+=.025;g.updatePedestrians(.025);g.items.updateEffects(.025,g.player.root.position,0,0,false);}
    g.player.root.position.z=13;g.cameraRig.distance=5.5;g.cameraRig.pitch=.3;for(let i=0;i<30;i++)g.updateCamera(1/60);g.emit();g.renderFrame(.05);
    const result={type,score:g.score,fall:g.pedestrians[0].mode,burning:g.items.effects.burning.has(g.pedestrians[0]),hot:g.items.effects.hot.geometry.instanceCount,soft:g.items.effects.soft.geometry.instanceCount,sounds:[...sounds],light:g.items.effects.light.intensity};
    const time=g.items.effects.time.value;g.items.effects.update(0);result.pauseTime=g.items.effects.time.value-time;
    g.hitPedestrian(g.pedestrians[0],true,type);result.duplicateScore=g.score;result.screams=sounds.filter(s=>s==='scream').length;
    return result;
   },type);
   assert.equal(impact.score,100);assert.equal(impact.duplicateScore,100);assert.equal(impact.fall,'fall');assert.equal(impact.pauseTime,0);
   if(type==='fire'){assert.equal(impact.burning,true);assert.equal(impact.screams,1);assert.ok(impact.light>0);}
   else{assert.equal(impact.burning,false);assert.equal(impact.screams,0);assert.ok(impact.soft>0);assert.equal(flight.ammo,2);}
   await page.screenshot({path:`tmp/neonkart-${type}-impact-${mobile?'mobile':'desktop'}.png`});
   await page.evaluate(()=>{g.cameraRig.setCockpit();for(let i=0;i<30;i++)g.updateCamera(1/60);g.renderFrame(.05);});
   await page.screenshot({path:`tmp/neonkart-${type}-interior-${mobile?'mobile':'desktop'}.png`});
   const ended=await page.evaluate(()=>{
    for(let i=0;i<90;i++){g.updatePedestrians(.025);g.items.effects.update(.025);}
    const gone=g.pedestrians[0].gone;g.reset();return {gone,burning:g.items.effects.burning.size,hot:g.items.effects.hot.geometry.instanceCount,soft:g.items.effects.soft.geometry.instanceCount,red:Number(g.damageOverlay.style.opacity),light:g.items.effects.light.intensity};
   });
   assert.equal(ended.gone,true);assert.equal(ended.burning,0);assert.equal(ended.hot,0);assert.equal(ended.soft,0);assert.equal(ended.red,0);assert.equal(ended.light,0);
   weapons.push({flight,impact,ended});
  }
  const audio=await page.evaluate(async()=>{
   const {KartAudio}=await import('/KartAudio.js');const result=[];
   for(const event of ['scream','fireHit','waterHit'])for(const muted of [false,true]){
    const c=new OfflineAudioContext(1,66150,44100),a=new KartAudio(c);a.update({enabled:true,muted});a.play(event);
    const b=await c.startRendering(),v=b.getChannelData(0);let peak=0,sum=0,tail=0;
    for(let i=0;i<v.length;i++){peak=Math.max(peak,Math.abs(v[i]));sum+=v[i]*v[i];if(i>44100)tail+=v[i]*v[i];}
    result.push({event,muted,peak,rms:Math.sqrt(sum/v.length),tail});a.dispose();
   }return result;
  });
  for(const a of audio){if(a.muted)assert.equal(a.peak,0);else assert.ok(a.peak>.01&&a.peak<.99);assert.ok(a.tail<.000001);}
  assert.deepEqual(errors,[]);reports.push({mobile,ai,pauseDamage,stun,weapons,audio,errors});
  await page.evaluate(()=>g.dispose());await page.close();
 }
 await writeFile('tmp/neonkart-combat-review.json',JSON.stringify(reports,null,2));console.log(JSON.stringify(reports,null,2));
}finally{await browser.close();}
