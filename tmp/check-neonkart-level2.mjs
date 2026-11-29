import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const reports=[];
try{
 for(const [name,width,height,mobile] of [['desktop',1440,810,false],['mobile',800,360,true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;window.sampleTrackGame=sampleTrack;window.trackMetrics=()=>({length:TRACK_LENGTH,width:TRACK_WIDTH});')});});
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:90000});
  const first=await page.evaluate(()=>({circuit:g.circuit,city:g.city?.colliders?.length,track:g.track.root.name,ready:g.assetsSettled}));
  assert.equal(first.circuit,'city');assert.ok(first.city>0);
  await page.evaluate(()=>{g.mode='win';g.time=77;g.emit();});
  await page.getByRole('button',{name:/siguiente nivel.*inframundo/i}).click();
  await page.waitForFunction(()=>window.g?.circuit==='infernal'&&window.g?.assetsSettled,null,{timeout:90000});
  await page.screenshot({path:`tmp/neonkart-level2-menu-${name}.png`});
  const second=await page.evaluate(()=>({circuit:g.circuit,track:g.track.root.name,peds:g.pedestrians.length,rank:g.karts.length,length:g.onState?null:null,sky:g.scene.background?.isTexture,city:g.city.colliders.length}));
  assert.equal(second.circuit,'infernal');assert.equal(second.rank,4);assert.equal(second.peds,12);assert.equal(second.sky,true);assert.equal(second.city,0);
  await page.getByRole('button',{name:/iniciar carrera/i}).click();
  const checks=await page.evaluate(async()=>{
   cancelAnimationFrame(g.frame);window.sampleTrack=window.sampleTrackGame;
   const setRace=()=>{g.reset();g.mode='race';g.time=5;g.lastDamage=-9;for(const k of g.karts.slice(1)){k.progress=.5+k.index*.1;k.root.position.copy(sampleTrack(k.progress,k.driver.lane).position);k.minePrevious.copy(k.root.position);}g.items.tick(.01);};
   window.sounds=[];const original=g.audio.play.bind(g.audio);g.audio.play=(...args)=>{sounds.push(args[0]);return original(...args)};
   setRace();const pool=g.hazards.pools[0];const hit=pool.root.position.clone();g.itemPrevious.copy(hit);g.itemPrevious.x-=6;g.player.root.position.copy(hit);g.player.root.position.x+=6;g.speed=30;
   g.hazards.update(.05,[{id:'player',from:g.itemPrevious,to:g.player.root.position}]);
   const lava={health:g.health,red:Number(g.damageOverlay.style.opacity),speed:g.speed,sounds:sounds.slice(),flash:g.flash};
   setRace();const secondPool=g.hazards.pools[0];const jump=secondPool.root.position.clone();g.itemPrevious.copy(jump);g.itemPrevious.x-=6;g.itemPrevious.y=1.8;g.player.root.position.copy(jump);g.player.root.position.x+=6;g.player.root.position.y=1.8;
   g.hazards.update(.05,[{id:'player',from:g.itemPrevious,to:g.player.root.position}]);const jumpResult={health:g.health};
   setRace();const jet=g.hazards.geysers[0];g.hazards.time=1.4-jet.phase;g.itemPrevious.copy(jet.root.position);g.player.root.position.copy(jet.root.position);g.speed=20;
   g.hazards.update(.05,[{id:'player',from:g.itemPrevious,to:g.player.root.position}]);const flame={health:g.health,active:jet.active,flash:g.flash};
   setRace();const ball=g.hazards.balls[0];for(const other of g.hazards.balls.slice(1))other.age=3;
   ball.age=.72;const t=(ball.age+.025)/1.65;
   const x=ball.path.position.x+ball.path.tangent.z*(-15+30*t),z=ball.path.position.z-ball.path.tangent.x*(-15+30*t);
   g.itemPrevious.set(x,0,z);g.player.root.position.set(x,0,z);g.speed=20;
   g.hazards.update(.05,[{id:'player',from:g.itemPrevious,to:g.player.root.position}]);const fireball={health:g.health,visible:ball.root.visible,flash:g.flash,sounds:sounds.slice()};
   setRace();const rival=g.karts[1],p=g.hazards.pools[0].root.position.clone();rival.minePrevious.copy(p);rival.root.position.copy(p);g.player.root.position.copy(sampleTrack(.55).position);g.itemPrevious.copy(g.player.root.position);
   g.hazards.update(.05,[{id:'player',from:g.itemPrevious,to:g.player.root.position},{id:rival,from:rival.minePrevious,to:rival.root.position}]);
   const enemy={health:g.health,stun:rival.collisions.remaining,phase:rival.driver.phase};
   const frozen=g.hazards.time;g.mode='pause';g.updateItems(.5);const paused=g.hazards.time===frozen;
   setRace();const offset=sampleTrack(.08-16/1862.6),target=sampleTrack(.08);g.player.root.position.copy(offset.position);g.heading=target.heading;
   for(const k of g.karts.slice(1)){k.root.position.copy(sampleTrack(.08+.006*k.index,k.driver.lane).position);}
   g.hazards.time=1.4;g.hazards.update(.01,[]);g.updateCamera(.05);g.emit();g.renderFrame(.05);
   return{lava,jumpResult,flame,fireball,enemy,paused,trackLength:trackMetrics().length,width:trackMetrics().width};
  });
  assert.equal(checks.lava.health,2);assert.ok(checks.lava.red>.5);assert.ok(checks.lava.speed<30);assert.ok(checks.lava.sounds.includes('infernalImpact'));
  assert.equal(checks.jumpResult.health,3);assert.equal(checks.flame.health,2);assert.equal(checks.flame.active,true);
  assert.equal(checks.fireball.health,2);assert.equal(checks.fireball.visible,true);assert.ok(checks.fireball.sounds.includes('infernalFireball'));
  assert.equal(checks.enemy.health,3);assert.ok(checks.enemy.stun>0);assert.equal(checks.enemy.phase,'recover');assert.equal(checks.paused,true);
  console.log(name,JSON.stringify({first,second,checks,errors}));
  assert.ok(checks.trackLength>1800);assert.equal(checks.width,22);
  await page.screenshot({path:`tmp/neonkart-level2-hazards-${name}.png`});
  assert.deepEqual(errors,[]);reports.push({name,first,second,checks,errors});console.log(name,'PASS');await page.close();
 }
 await writeFile('tmp/neonkart-level2-review.json',JSON.stringify(reports,null,2));
}finally{await browser.close();}
