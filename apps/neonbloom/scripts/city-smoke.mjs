import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { moveInArena } from '../NeonBloomRules.js';
import { cityDetourTarget, insideCityMonument } from '../NeonBloomLayout.js';

assert.ok(Math.abs(moveInArena({x:20,z:30},{x:0,z:30},{stage:3}).x)<.01,'BA plaza is traversable');
assert.ok(Math.abs(moveInArena({x:20,z:-5},{x:0,z:-5},{stage:3}).x-12.8)<.01,'Obelisk remains solid');
assert.equal(insideCityMonument(0,-5),true);
assert.ok(cityDetourTarget({x:-20,z:0},{x:20,z:0}).z>7.8,'west-side zombies route around the Obelisk');
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const path='test-results/neonbloom-city';await mkdir(path,{recursive:true});
const state=()=>page.evaluate(()=>{const g=window.__neonBloomGame;return {phase:g.state.phase,stage:g.state.stage,wave:g.state.wave,step:g.step,driving:g.driving,runovers:g.runovers,score:g.state.score,vehicle:g.vehicle?.root.name,city:!!g.city,notice:g.state.notice};});
const finish=()=>page.evaluate(()=>{const g=window.__neonBloomGame;g.spawnEffects.update(2.3);for(const enemy of g.enemies)if(enemy.hp>0&&enemy.wave===g.state.wave)g.hitEnemy(enemy,999,1,0);g.waveDelay=2.51;g.frame(.016);return {wave:g.state.wave,step:g.step};});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__neonBloomGame?.spawnEffects);
  await page.getByRole('button',{name:/PROBAR BUENOS AIRES/}).click();
  try{await page.waitForFunction(()=>['playing','paused','error'].includes(window.__neonBloomGame?.state.phase),null,{timeout:90000});}
  catch(error){console.error(JSON.stringify({loading:await state(),errors}));throw error;}
  // A background headless window may lose focus just after loading and pause normally.
  if((await state()).phase==='paused')await page.evaluate(()=>window.__neonBloomGame.resume());
  if((await state()).phase==='error')throw Error(JSON.stringify({state:await state(),errors}));
  await page.waitForSelector('.bloom-hud',{timeout:30000});
  await page.evaluate(()=>cancelAnimationFrame(window.__neonBloomGame.frameId));
  assert.deepEqual((await state()).stage,3);
  await page.screenshot({path:path+'/entry.jpg',type:'jpeg',quality:76});
  assert.equal((await finish()).step,'walkToObelisk');
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.hero.root.position.set(20,0,17);g.frame(.016);});
  assert.equal((await state()).wave,1);
  const kartBefore=await page.evaluate(()=>{const g=window.__neonBloomGame;return {hp:g.cityKart?.hp,visible:g.cityKart?.root.visible,model:g.cityKart?.root.name,remaining:g.enemies.filter(e=>e.hp>0&&e.wave===1).length};});
  assert.deepEqual([kartBefore.hp,kartBefore.visible,kartBefore.model],[25,true,'Zombie kart / Obelisco']);
  assert.ok(kartBefore.remaining>=10,'the Obelisk wave should be crowded');
  const kartAttack=await page.evaluate(()=>{
    const g=window.__neonBloomGame,k=g.cityKart;
    const beforeZ=k.root.position.z;
    k.update(.35,{x:20,z:17},true,g.arenaOptions());
    const moved=k.root.position.z>beforeZ;
    g.hero.root.position.set(k.root.position.x,0,k.root.position.z+1.6);
    const beforeHp=g.state.hp;
    g.invincible=0;k.cooldown=0;k.update(.02,g.hero.root.position,true,g.arenaOptions());
    const afterHp=g.state.hp;
    g.hero.root.position.set(20,0,17);g.updateCamera(0,0);g.emit();g.renderer.render(g.scene,g.camera);
    return {moved,beforeHp,afterHp};
  });
  assert.equal(kartAttack.moved,true,'kart chases NeonBoy');
  assert.ok(kartAttack.afterHp<kartAttack.beforeHp,'kart collision damages NeonBoy');
  await page.screenshot({path:path+'/kart-approach.jpg',type:'jpeg',quality:82});
  const gate=await page.evaluate(()=>{const g=window.__neonBloomGame;g.spawnEffects.update(2.3);for(const e of g.enemies)if(e.hp>0&&e.wave===1)g.hitEnemy(e,999,1,0);g.waveDelay=2.51;g.frame(.016);return {step:g.step,kart:g.cityKart.hp};});
  assert.equal(gate.step,'fight','the kart holds the second-wave exit');
  assert.equal(gate.kart,25);
  const kartFight=await page.evaluate(()=>{
    const g=window.__neonBloomGame,k=g.cityKart,before=g.state.score;
    g.hero.root.position.set(k.root.position.x,0,k.root.position.z+5);
    g.hero.heading=0;g.hero.root.rotation.y=0;g.invincible=2;k.cooldown=10;
    g.selectWeapon('shotgun');
    const shots=[];
    for(let shot=0;shot<3;shot++){
      g.cooldown=0;g.fire();
      for(let tick=0;tick<14;tick++)g.frame(.04);
      shots.push(k.hp);
    }
    g.renderer.render(g.scene,g.camera);
    return {hp:k.hp,shots,flight:!!k.flight,altitude:k.root.position.y,score:g.state.score-before};
  });
  assert.equal(kartFight.hp,0,'three actual shotgun shots defeat the kart');
  assert.equal(kartFight.flight,true);assert.ok(kartFight.altitude>0);assert.ok(kartFight.score>=450);
  await page.screenshot({path:path+'/kart-explosion.jpg',type:'jpeg',quality:76});
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.waveDelay=2.51;g.frame(.016);});
  assert.equal((await state()).step,'city-vehicle');
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.hero.root.position.set(20,0,-25);g.updateCamera(0,0);g.emit();g.renderer.render(g.scene,g.camera);});
  await page.screenshot({path:path+'/vehicle.jpg',type:'jpeg',quality:76});
  await page.evaluate(()=>window.__neonBloomGame.interact());
  assert.equal((await state()).driving,true);
  assert.equal((await state()).wave,2);
  await page.setViewportSize({width:844,height:390});
  const mobile=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.resize();g.setTouch('up',true);g.frame(.12);g.setTouch('up',false);g.emit();g.renderer.render(g.scene,g.camera);
    return {speed:g.vehicleSpeed,touch:getComputedStyle(document.querySelector('.bloom-touch')).display,overflow:document.documentElement.scrollWidth>innerWidth};
  });
  assert.ok(mobile.speed>0);assert.notEqual(mobile.touch,'none');assert.equal(mobile.overflow,false);
  await page.screenshot({path:path+'/mobile-driving.jpg',type:'jpeg',quality:76});
  await page.getByRole('button',{name:'BAJAR / E'}).click();
  assert.equal((await state()).driving,false);
  const parked=await page.evaluate(()=>{const g=window.__neonBloomGame;return {empty:g.parkedVehicle.root.visible,occupied:g.vehicle.root.visible,interaction:g.interaction()?.id};});
  assert.equal(parked.empty,true);assert.equal(parked.occupied,false);assert.equal(parked.interaction,'city-vehicle');
  await page.evaluate(()=>window.__neonBloomGame.interact());
  assert.equal((await state()).driving,true);assert.equal((await state()).wave,2);
  await page.setViewportSize({width:1280,height:720});
  await page.evaluate(()=>window.__neonBloomGame.resize());
  const runover=await page.evaluate(()=>{
    const g=window.__neonBloomGame;
    // The vehicle's new wave must finish materializing before a collision can hit it.
    for(let i=0;i<23;i++)g.frame(.1);
    const e=g.enemies.find(e=>e.wave===g.state.wave&&e.hp>0);
    e.root.position.set(20,0,-39);e.awake=true;
    g.hero.root.position.set(20,0,-37.6);g.hero.heading=0;g.vehicleSpeed=12;g.keys.add('KeyW');
    const before=g.state.score;g.frame(.05);g.keys.delete('KeyW');g.emit();g.renderer.render(g.scene,g.camera);
    return {score:g.state.score,before,hp:e.hp,runovers:g.runovers};
  });
  assert.equal(runover.hp,0);assert.ok(runover.score>runover.before);assert.ok(runover.runovers>=1);
  await page.screenshot({path:path+'/driving.jpg',type:'jpeg',quality:76});
  for(let wave=2;wave<5;wave++)assert.equal((await finish()).wave,wave+1);
  assert.equal((await finish()).step,'city-exit');
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.hero.root.position.set(20,0,-215);g.vehicle.root.position.copy(g.hero.root.position);g.interact();});
  assert.equal((await state()).phase,'clear');
  assert.equal(errors.length,0,errors.join('\n'));
  console.log(JSON.stringify({result:'ok',runover,final:await state(),screenshots:path}));
}finally{await browser.close();}
