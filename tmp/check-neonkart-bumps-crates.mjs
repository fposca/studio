import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const reports=[];
try {
 for (const [name,width,height,mobile] of [['desktop',1440,810,false],['mobile',800,360,true]]) {
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState; window.g = this;')});});
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:60000});
  await page.evaluate(()=>cancelAnimationFrame(g.frame));
  await page.getByRole('button',{name:/iniciar carrera/i}).click();
  await page.evaluate(()=>{window.sounds=[];const play=g.audio.play.bind(g.audio);g.audio.play=(...args)=>{sounds.push(args[0]);return play(...args)};});
  const ram=await page.evaluate(async()=>{
   const {sampleTrack}=await import('/track.js');g.reset();g.mode='race';g.time=4;
   const k=g.karts[1];k.progress=.12;g.karts[2].progress=.5;g.karts[3].progress=.7;
   for(const rival of g.karts.slice(1))rival.root.position.copy(sampleTrack(rival.progress,rival.driver.lane).position);
   const p=sampleTrack(k.progress,k.driver.lane);g.player.root.position.copy(p.position);g.player.root.position.z+=2.3;g.heading=p.heading;g.speed=31;
   const playerStart=g.player.root.position.clone(), lane=k.driver.lane;
   g.updateRivals(0);g.updateCamera(.016);
   const contact={health:g.health,playerBirds:g.stunEffect.root.visible,playerStun:g.collisions.remaining,rivalStun:k.collisions.remaining,rivalBirds:k.stunEffect.root.visible,
    recoil:Math.hypot(g.recoil.x,g.recoil.z),separation:g.player.root.position.distanceTo(k.root.position),playerMove:g.player.root.position.distanceTo(playerStart),sounds:sounds.slice()};
   for(let i=0;i<18;i++){g.time+=1/60;g.updatePlayer(1/60);g.updateRivals(1/60);}
   const after={lane:k.driver.lane,laneChange:k.driver.lane-lane,playerStun:g.collisions.remaining,health:g.health,rivalStun:k.collisions.remaining};
   g.updateCamera(.016);g.emit();g.renderFrame(.05);
   const freeze={lane:k.driver.lane,recoil:g.recoil.x};g.mode='pause';g.updatePlayer(.5);g.updateRivals(.5);
   const paused={lane:k.driver.lane,recoil:g.recoil.x};g.mode='race';g.emit();
   return {contact,after,freeze,paused};
  });
  assert.equal(ram.contact.health,3);assert.equal(ram.contact.playerStun,0);assert.equal(ram.contact.playerBirds,false);assert.ok(ram.contact.rivalBirds&&ram.contact.rivalStun>0);
  assert.ok(ram.contact.recoil>0 && ram.contact.playerMove>.1 && ram.contact.separation>=2.75);
  assert.ok(Math.abs(ram.after.laneChange)>.5);assert.equal(ram.after.health,3);assert.equal(ram.after.playerStun,0);assert.deepEqual(ram.freeze,ram.paused);
  await page.screenshot({path:`tmp/neonkart-bump-deflection-${name}.png`});
  const pushing=await page.evaluate(async()=>{
   const {sampleTrack,canDrive}=await import('/track.js');g.reset();g.mode='race';g.time=4;
   g.karts[2].progress=.5;g.karts[3].progress=.7;const k=g.karts[1];k.progress=.12;k.driver.cooldown=20;
   for(const rival of g.karts.slice(1))rival.root.position.copy(sampleTrack(rival.progress,rival.driver.lane).position);
   const p=sampleTrack(k.progress,k.driver.lane);g.player.root.position.copy(p.position);g.player.root.position.z+=3.1;g.heading=p.heading;g.speed=31;g.touch.gas=true;
   let minDistance=Infinity,bad=0;
   for(let i=0;i<60;i++){g.time+=1/30;g.updatePlayer(1/30);g.updateRivals(1/30);minDistance=Math.min(minDistance,g.player.root.position.distanceTo(k.root.position));if(!canDrive(k.root.position.x,k.root.position.z)||!canDrive(g.player.root.position.x,g.player.root.position.z))bad++;}
   return {minDistance,bad,health:g.health,stun:g.collisions.remaining};
  });
  assert.ok(pushing.minDistance>2.70);assert.equal(pushing.bad,0);assert.equal(pushing.health,3);assert.equal(pushing.stun,0);
  const incoming=await page.evaluate(async()=>{
   const {sampleTrack}=await import('/track.js');g.reset();g.mode='race';g.time=4;const k=g.karts[1];k.progress=.12;
   g.karts[2].progress=.5;g.karts[3].progress=.7;for(const rival of g.karts.slice(1))rival.root.position.copy(sampleTrack(rival.progress,rival.driver.lane).position);
   const p=sampleTrack(k.progress,k.driver.lane);g.player.root.position.copy(p.position);g.player.root.position.z-=2.4;g.heading=p.heading;g.speed=8;
   g.updateRivals(0);g.updateCamera(.016);return{health:g.health,red:Number(g.damageOverlay.style.opacity),shake:g.cameraRig.shake,stun:g.collisions.remaining};
  });
  assert.equal(incoming.health,2);assert.ok(incoming.red>.4&&incoming.shake>0);assert.equal(incoming.stun,0);
  const pickups=[];
  for(const view of ['chase','cockpit']) {
   const guide=await page.evaluate(view=>{
    g.reset();g.mode='race';g.time=4;g.heading=0;g.speed=31;
    const box=g.items.crates[1];g.player.root.position.set(box.x,0,box.z+10);
    g.cameraRig.reset(0);if(view==='cockpit')g.cameraRig.setCockpit();else g.cameraRig.recenter();
    g.items.updateTarget(g.player.root.position,0,g.speed);g.updateCamera(.016);g.emit();g.renderFrame(.05);
    return{hint:g.items.targetHint,frame:g.items.focusFrame.visible,marker:g.items.aimMarker.visible,height:g.driverHeight};
   },view);
   assert.ok(guide.hint.ready&&guide.frame&&guide.marker);assert.equal(guide.hint.distance,10);
   await page.screenshot({path:`tmp/neonkart-crate-guide-${view}-${name}.png`});
   const jump=await page.evaluate(()=>{
    const box=g.items.crates[1];g.items.inventory.bag=['water'];g.touch.gas=true;g.touch.jump=true;let pickupFrame=-1;
    const before=sounds.filter(s=>s==='pickup').length;
    for(let i=0;i<70;i++){
     g.time+=1/60;g.items.tick(1/60);g.updatePlayer(1/60);g.updateItems(1/60);
     if(i===0)g.touch.jump=false;
     if(box.cooldown>0&&pickupFrame<0)pickupFrame=i;
    }
    g.updateCamera(.016);g.emit();g.renderFrame(.05);
    return {pickupFrame,cooldown:box.cooldown,visible:box.body.visible,weapon:g.items.inventory.weapon,pickups:sounds.filter(s=>s==='pickup').length-before,health:g.health,stun:g.collisions.remaining};
   });
   assert.ok(jump.pickupFrame>=0);assert.equal(jump.visible,false);assert.deepEqual(jump.weapon,{type:'water',ammo:3});assert.equal(jump.pickups,1);assert.equal(jump.health,3);assert.equal(jump.stun,0);
   const variations=await page.evaluate(()=>{
    const results=[];
    for(const [label,startY,endY,speed,dt] of [['side',.9,1.1,31,.05],['apex',1.6,1.6,31,.05],['fall',1.2,.9,31,.05],['turbo',1,1,44,.05],['ground',0,0,31,.05]]){
     g.items.reset();g.items.inventory.bag=['fire'];const box=g.items.crates[1];g.items.tick(dt);
     const previous=g.player.root.position.clone().set(box.x,startY,box.z+1.8),current=previous.clone().set(box.x,endY,previous.z-speed*dt);
     const result=g.items.collect(previous,current,3,g.driverHeight);
     const duplicate=g.items.collect(previous,current,3,g.driverHeight);
     results.push({label,collected:Boolean(result),duplicate:Boolean(duplicate),visible:box.body.visible});
    }
    return results;
   });
   for(const result of variations){assert.equal(result.collected,result.label!=='ground',`${view}: ${result.label}`);assert.equal(result.duplicate,false);}
   pickups.push({view,guide,jump,variations});
  }
  const reset=await page.evaluate(()=>{g.reset();return{recoil:g.recoil.x+g.recoil.z,hint:g.items.targetHint,frames:g.items.focusFrame.visible,cooldowns:g.items.crates.map(b=>b.cooldown),lanes:g.karts.slice(1).map(k=>k.driver.impactLaneSpeed)};});
  assert.equal(reset.recoil,0);assert.equal(reset.hint,null);assert.equal(reset.frames,false);assert.ok(reset.cooldowns.every(v=>v===0)&&reset.lanes.every(v=>v===0));
  assert.deepEqual(errors,[]);reports.push({name,ram,pushing,incoming,pickups,reset,errors});
  console.log(`${name}: solid collisions, rival drift/birds, recoil, enemy damage, jump collection in both views OK`);
  await page.close();
 }
 await writeFile('tmp/neonkart-bumps-crates-review.json',JSON.stringify(reports,null,2));
} finally {await browser.close();}
