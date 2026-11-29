import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const reports=[];
try {
 for(const [name,width,height,mobile] of [['desktop',1440,810,false],['mobile',800,360,true]]) {
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;')});});
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:90000});
  await page.getByRole('button',{name:/iniciar carrera/i}).click();
  await page.evaluate(async()=>{
   cancelAnimationFrame(g.frame);window.sounds=[];const play=g.audio.play.bind(g.audio);g.audio.play=(...args)=>{sounds.push(args[0]);return play(...args)};
   window.sampleTrack=(await import('/track.js')).sampleTrack;
   window.cleanRace=()=>{g.reset();g.mode='race';g.time=4;g.lastUi=0;g.goRemaining=0;
    for(const k of g.karts.slice(1)){k.progress=.4+k.index*.1;k.root.position.copy(sampleTrack(k.progress,k.driver.lane).position);k.minePrevious.copy(k.root.position);}
    g.itemPrevious.copy(g.player.root.position);sounds.length=0;
   };cleanRace();
  });
  const pickup=await page.evaluate(()=>{
   const b=g.items.crates[0];g.items.inventory.bag=['mine'];
   const reward=g.items.collect({x:b.x,y:.2,z:b.z},{x:b.x,y:.9,z:b.z},3,2.35);
   g.updateCamera(.05);g.emit();g.renderFrame();
   return {reward,weapon:g.items.inventory.weapon};
  });
  assert.equal(pickup.reward.type,'mine');assert.equal(pickup.weapon.ammo,3);
  const fireButton=page.getByRole('button',{name:'Soltar mina roja'}).first();
  if(mobile){const r=await fireButton.boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.evaluate(()=>g.updateItems(.016));await page.mouse.up();await page.evaluate(()=>g.updateItems(.016));}
  else await fireButton.click();
  const dropped=await page.evaluate(()=>({count:g.mines.mines.length,ammo:g.items.inventory.weapon.ammo,position:g.mines.mines[0].position.toArray(),player:g.player.root.position.toArray(),sounds:sounds.slice()}));
  assert.equal(dropped.count,1);assert.equal(dropped.ammo,2);assert.ok(dropped.position[2]>dropped.player[2]);assert.ok(dropped.sounds.includes('mineDrop'));
  const enemy=await page.evaluate(()=>{
   const m=g.mines.mines[0];const ageBeforePause=m.age;g.mode='pause';g.updateItems(1);const pauseAge=m.age-ageBeforePause;g.mode='race';
   g.player.root.position.z-=8;g.itemPrevious.copy(g.player.root.position);
   for(let i=0;i<17;i++)g.updateItems(.05);
   const age=m.age,k=g.karts[1];k.minePrevious.copy(m.position);k.minePrevious.x-=6;k.root.position.copy(m.position);k.root.position.x+=6;
   g.updateItems(.05);g.updateCamera(.05);g.emit();g.renderFrame();
   return{pauseAge,age,count:g.mines.mines.length,stun:k.collisions.remaining,phase:k.driver.phase,speed:k.driver.speed,health:g.health,waves:g.mines.waves.length,sounds:sounds.slice()};
  });
  assert.equal(enemy.pauseAge,0);assert.ok(enemy.age>=.8);assert.equal(enemy.count,0);assert.ok(enemy.stun>1);assert.equal(enemy.speed,0);assert.equal(enemy.phase,'recover');assert.equal(enemy.health,3);assert.ok(enemy.waves);assert.ok(enemy.sounds.includes('bombImpact'));
  const own=await page.evaluate(()=>{
   cleanRace();g.items.inventory.award('mine',3);g.fireWeapon();const m=g.mines.mines[0];
   g.mines.update(.85,[]);g.itemPrevious.copy(m.position);g.itemPrevious.x-=6;g.player.root.position.copy(m.position);g.player.root.position.x+=6;
   g.speed=31;g.updateItems(.05);
   return{health:g.health,red:Number(g.damageOverlay.style.opacity),speed:g.speed,stun:g.collisions.remaining,count:g.mines.mines.length};
  });
  assert.equal(own.health,2);assert.ok(own.red>.5);assert.ok(own.speed<31);assert.equal(own.stun,0);assert.equal(own.count,0);
  const jump=await page.evaluate(()=>{
   cleanRace();g.items.inventory.award('mine',3);g.fireWeapon();const m=g.mines.mines[0];g.mines.update(.85,[]);
   g.itemPrevious.copy(m.position);g.itemPrevious.setY(1.6);g.itemPrevious.x-=6;g.player.root.position.copy(m.position);g.player.root.position.setY(1.6);g.player.root.position.x+=6;
   g.updateItems(.05);return{health:g.health,count:g.mines.mines.length};
  });
  assert.equal(jump.health,3);assert.equal(jump.count,1);
  const crowd=await page.evaluate(()=>{
   cleanRace();g.speed=31;g.greenSplatter.random=()=>.3;
   const peds=['elder','saladino','wheelchair'].map(kind=>g.pedestrians.find(p=>p.kind===kind));
   peds.forEach((p,i)=>{p.holder.position.copy(g.player.root.position);p.holder.position.x+=(i-1)*2.5;p.holder.position.z-=3;g.hitPedestrian(p,true);g.hitPedestrian(p,true);});
   const initial={score:g.score,particles:g.items.effects.soft.particles.filter(p=>p.kind===5).length,splashes:g.greenSplatter.splashes.length,sounds:sounds.slice()};
   for(let i=0;i<20;i++){g.updatePedestrians(.04);g.items.effects.update(.04);}
   g.updateCamera(.15);g.emit();g.renderFrame(.05);
   const halfway=peds.map(p=>({kind:p.kind,y:p.holder.position.y,turn:p.holder.rotation.y-p.flyYaw,travel:p.holder.position.distanceTo(p.flyStart)}));
   window.hitPeds=peds;return {initial,halfway};
  });
  assert.equal(crowd.initial.score,400);assert.ok(crowd.initial.particles>=100);assert.equal(crowd.initial.splashes,2);assert.ok(crowd.initial.sounds.includes('pedestrianHit')&&crowd.initial.sounds.includes('scream'));
  for(const p of crowd.halfway){assert.ok(p.y>3);assert.ok(Math.abs(p.turn-Math.PI)<.001);assert.ok(p.travel>5);}
  await page.screenshot({path:`tmp/neonkart-green-flight-${name}.png`});
  const cleanup=await page.evaluate(()=>{
   const before=g.greenSplatter.splashes[0].age;g.mode='pause';g.updateCamera(.7);const paused=g.greenSplatter.splashes[0].age===before;
   g.mode='race';for(let i=0;i<25;i++){g.updatePedestrians(.04);g.items.effects.update(.04);}g.updateCamera(3);
   return {paused,gone:hitPeds.every(p=>p.gone&&!p.holder.visible),fullTurn:hitPeds.every(p=>Math.abs(p.holder.rotation.y-p.flyYaw-Math.PI*2)<.001),splashes:g.greenSplatter.splashes.length,opacity:g.greenSplatter.canvas.style.opacity};
  });
  assert.equal(cleanup.paused,true);assert.equal(cleanup.gone,true);assert.equal(cleanup.fullTurn,true);assert.equal(cleanup.splashes,0);assert.equal(cleanup.opacity,'0');
  // Review an armed mine on the road in both cameras and actual touch layout.
  await page.evaluate(()=>{cleanRace();g.items.inventory.award('mine',3);g.fireWeapon();g.mines.update(.85,[]);g.player.root.position.z+=8;g.player.root.position.x+=3;g.itemPrevious.copy(g.player.root.position);g.updateCamera(.05);for(let i=0;i<30;i++)g.updateCamera(.05);g.emit();g.renderFrame(.05);});
  await page.screenshot({path:`tmp/neonkart-red-mine-${name}.png`});
  await page.evaluate(()=>{g.cameraRig.cycleView();g.greenSplatter.random=()=>.3;g.greenSplatter.splash(1);for(let i=0;i<10;i++)g.updateCamera(.02);g.emit();g.renderFrame(.05);});
  await page.screenshot({path:`tmp/neonkart-red-mine-cockpit-${name}.png`});
  const reset=await page.evaluate(()=>{g.muted=true;sounds.length=0;g.hitPedestrian(g.pedestrians[0],true);const silent=sounds.length===0;g.reset();return{silent,mines:g.mines.mines.length,waves:g.mines.waves.length,green:g.items.effects.soft.particles.length,splashes:g.greenSplatter.splashes.length,weapon:g.items.inventory.weapon};});
  assert.equal(reset.silent,true);assert.equal(reset.mines,0);assert.equal(reset.waves,0);assert.equal(reset.green,0);assert.equal(reset.splashes,0);assert.equal(reset.weapon,null);
  assert.deepEqual(errors,[]);
  reports.push({name,pickup,dropped,enemy,own,jump,crowd,cleanup,reset,errors});console.log(name,'PASS');await page.close();
 }
 await writeFile('tmp/neonkart-mines-green-review.json',JSON.stringify(reports,null,2));
}finally{await browser.close();}
