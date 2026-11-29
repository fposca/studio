import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const reports=[];
try{
 for(const [name,width,height,mobile] of [['desktop',1440,810,false],['mobile',800,360,true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;')});});
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:90000});
  await page.getByRole('button',{name:/iniciar carrera/i}).click();
  const contact=await page.evaluate(async()=>{
   cancelAnimationFrame(g.frame);g.reset();g.mode='race';g.time=4;
   const {sampleTrack}=await import('/track.js');
   const k=g.karts[1];window.testRival=k;k.progress=.12;g.karts[2].progress=.5;g.karts[3].progress=.7;
   for(const rival of g.karts.slice(1))rival.root.position.copy(sampleTrack(rival.progress,rival.driver.lane).position);
   const p=sampleTrack(k.progress,k.driver.lane);g.player.root.position.copy(p.position);g.player.root.position.z+=2.3;g.heading=p.heading;g.speed=31;
   const player=g.player.root.position.clone(),speed=g.speed;
   window.sounds=[];const play=g.audio.play.bind(g.audio);g.audio.play=(...args)=>{sounds.push(args[0]);return play(...args)};
   g.updateRivals(0);g.updateCamera(.05);g.emit();g.renderFrame(.05);
   return{health:g.health,speed:g.speed,startingSpeed:speed,playerMove:g.player.root.position.distanceTo(player),phase:k.driver.phase,lane:k.driver.lane,stun:k.collisions.remaining,birds:k.stunEffect.root.visible,sounds:sounds.slice(),separation:g.player.root.position.distanceTo(k.root.position)};
  });
  assert.equal(contact.health,3);assert.equal(contact.speed,contact.startingSpeed);assert.equal(contact.playerMove,0);
  assert.equal(contact.phase,'knockback');assert.equal(contact.stun,0);assert.equal(contact.birds,false);assert.equal(contact.sounds.includes('birds'),false);
  await page.screenshot({path:`tmp/neonkart-wall-ram-first-${name}.png`});
  const flight=await page.evaluate(()=>{
   const k=window.testRival,initial=g.player.root.position.clone();g.touch.gas=true;
   let firstWall=null,minSpeed=g.speed,firstBirdFrame=-1,minGap=Infinity,maxGap=0;
   for(let frame=0;frame<55;frame++){
    g.time+=1/60;g.updatePlayer(1/60);g.updateRivals(1/60);
    minSpeed=Math.min(minSpeed,g.speed);
    const gap=g.player.root.position.distanceTo(k.root.position);minGap=Math.min(minGap,gap);maxGap=Math.max(maxGap,gap);
    if(!firstWall&&k.collisions.remaining>0)firstWall={frame,lane:k.driver.lane,stun:k.collisions.remaining,birds:k.stunEffect.root.visible};
    if(firstBirdFrame<0&&k.stunEffect.root.visible)firstBirdFrame=frame;
   }
   g.updateCamera(.05);g.emit();g.renderFrame(.05);
   return{firstWall,minSpeed,firstBirdFrame,minGap,maxGap,health:g.health,playerTravel:g.player.root.position.distanceTo(initial),phase:k.driver.phase,lane:k.driver.lane,sounds:sounds.slice()};
  });
  assert.ok(flight.firstWall,JSON.stringify(flight));assert.ok(flight.firstWall.frame>0);
  assert.ok(Math.abs(flight.firstWall.lane)>6);assert.equal(flight.firstWall.birds,true);
  assert.ok(flight.firstBirdFrame>=flight.firstWall.frame);assert.ok(flight.playerTravel>10);
  assert.ok(flight.minSpeed>=contact.speed-.01,JSON.stringify(flight));assert.equal(flight.health,3);
  assert.ok(flight.sounds.includes('crash')&&flight.sounds.includes('birds'));
  await page.screenshot({path:`tmp/neonkart-wall-ram-after-${name}.png`});
  const incoming=await page.evaluate(async()=>{
   const {sampleTrack}=await import('/track.js');g.reset();g.mode='race';g.time=4;const k=g.karts[1];k.progress=.12;
   g.karts[2].progress=.5;g.karts[3].progress=.7;for(const rival of g.karts.slice(1))rival.root.position.copy(sampleTrack(rival.progress,rival.driver.lane).position);
   const p=sampleTrack(k.progress,k.driver.lane);g.player.root.position.copy(p.position);g.player.root.position.z-=2.4;g.heading=p.heading;g.speed=8;
   g.updateRivals(0);return{health:g.health,red:Number(g.damageOverlay.style.opacity),stun:g.collisions.remaining};
  });
  assert.equal(incoming.health,2);assert.ok(incoming.red>.4);assert.equal(incoming.stun,0);
  const side=await page.evaluate(async()=>{
   const {sampleTrack}=await import('/track.js');g.reset();g.mode='race';g.time=4;
   const k=g.karts[1];k.progress=.12;g.karts[2].progress=.5;g.karts[3].progress=.7;
   for(const rival of g.karts.slice(1))rival.root.position.copy(sampleTrack(rival.progress,rival.driver.lane).position);
   const p=sampleTrack(k.progress,k.driver.lane);g.player.root.position.copy(p.position);g.player.root.position.x+=2.4;
   g.heading=Math.PI/2;g.speed=44;const player=g.player.root.position.clone();g.updateRivals(0);
   const start={phase:k.driver.phase,speed:g.speed,playerMove:g.player.root.position.distanceTo(player),stun:k.collisions.remaining,birds:k.stunEffect.root.visible};
   const lane=k.driver.lane;g.mode='pause';g.updateRivals(.5);const paused=k.driver.lane===lane;g.mode='race';
   let frame=0;for(;frame<90&&!k.collisions.remaining;frame++){g.time+=1/60;g.updateRivals(1/60);}
   return{start,paused,frame,lane:k.driver.lane,birds:k.stunEffect.root.visible,health:g.health};
  });
  assert.equal(side.start.phase,'knockback');assert.equal(side.start.speed,44);assert.equal(side.start.playerMove,0);
  assert.equal(side.start.stun,0);assert.equal(side.start.birds,false);assert.equal(side.paused,true);
  assert.ok(side.frame>0&&side.frame<90);assert.ok(Math.abs(side.lane)>6&&side.birds);assert.equal(side.health,3);
  assert.deepEqual(errors,[]);reports.push({name,contact,flight,incoming,side,errors});console.log(name+': player speed retained, rival hits wall then birds, incoming attack still hurts');await page.close();
 }
 await writeFile('tmp/neonkart-wall-rams-review.json',JSON.stringify(reports,null,2));
}finally{await browser.close();}
