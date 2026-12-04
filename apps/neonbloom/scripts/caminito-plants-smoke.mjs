import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {caminitoPoint,nearestCaminito,CAMINITO_WAVES} from '../NeonBloomCaminitoPath.js';
import {moveInArena} from '../NeonBloomRules.js';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await mkdir('test-results/neonbloom-caminito-plants',{recursive:true});
try{
  for(const t of [0,...CAMINITO_WAVES,.36]){
    const p=caminitoPoint(t);
    assert.ok(nearestCaminito(p).distance<.25,'waypoint lies on route');
    const clamped=moveInArena(p,{x:p.x+60,z:p.z+60},{stage:4});
    assert.ok(nearestCaminito(clamped).distance<11,'walkable corridor follows route');
  }
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/PROBAR RECOLETA/}).click();
  await page.waitForSelector('.bloom-hud',{timeout:90000});
  const plants=await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);
    const traps=g.cemetery.plants;
    const first=traps.plants[0];
    const beforeHp=g.state.hp;
    g.hero.root.position.set(first.x,0,first.z);
    g.invincible=0;
    for(let i=0;i<47;i++)traps.update(.1,g.hero.root.position);
    const attacked=g.state.hp<beforeHp;
    const beforeScore=g.state.score;
    traps.hit(first,9);
    g.renderer.render(g.scene,g.camera);
    return {count:traps.plants.length,active:traps.active,attacked,hp:g.state.hp,beforeHp,firstHp:first.hp,scoreGain:g.state.score-beforeScore};
  });
  assert.equal(plants.count,8);assert.equal(plants.active,true);
  assert.equal(plants.firstHp,0);assert.ok(plants.scoreGain>=120);
  assert.equal(plants.attacked,true,'carnivorous plant damages NeonBoy');
  await page.screenshot({path:'test-results/neonbloom-caminito-plants/recoleta.jpg',type:'jpeg',quality:76});
  await page.evaluate(()=>window.__neonBloomGame.returnToMenu());
  await page.getByRole('button',{name:/PROBAR CAMINITO/}).click();
  await page.waitForFunction(()=>['playing','paused','error'].includes(window.__neonBloomGame?.state?.phase),null,{timeout:90000});
  console.log('CAMINITO_LOAD',await page.evaluate(()=>({phase:window.__neonBloomGame?.state?.phase,stage:window.__neonBloomGame?.state?.stage,notice:window.__neonBloomGame?.state?.notice})),errors);
  if(await page.evaluate(()=>window.__neonBloomGame?.state?.phase==='paused'))await page.evaluate(()=>window.__neonBloomGame.resume());
  assert.equal(await page.evaluate(()=>window.__neonBloomGame?.state?.stage),4);
  assert.equal(await page.evaluate(()=>window.__neonBloomGame?.state?.phase),'playing');
  await page.evaluate(async()=>{const g=window.__neonBloomGame;await g.caminito.ready;cancelAnimationFrame(g.frameId);g.frame(.016);g.renderer.render(g.scene,g.camera);g.emit();});
  const entry=await page.evaluate(()=>{
    const g=window.__neonBloomGame;
    return {stage:g.state.stage,phase:g.state.phase,step:g.step,wave:g.state.wave,scene:g.caminito.root.visible,track:g.caminito.scenery.root.visible,otherRoom:g.room.root.visible,coins:g.coins.coins.length,enemies:g.enemies.filter(e=>e.hp>0).length,objects:g.caminito.objects.size,vehicle:g.vehicle?.root.visible};
  });
  assert.equal(entry.stage,4);assert.equal(entry.scene,true);assert.equal(entry.track,true);
  assert.equal(entry.otherRoom,false);assert.ok(entry.enemies>=8);assert.equal(entry.objects,6);
  await page.screenshot({path:'test-results/neonbloom-caminito-plants/caminito-entry.jpg',type:'jpeg',quality:78});
  await page.locator('.bloom-map summary').click();
  assert.equal(await page.locator('.bloom-floorplan .caminito-road').count(),1);
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.invincible=30;for(let i=0;i<24;i++)g.frame(.1);g.renderer.render(g.scene,g.camera);});
  await page.screenshot({path:'test-results/neonbloom-caminito-plants/caminito-horde.jpg',type:'jpeg',quality:78});
  const targets=CAMINITO_WAVES.slice(1).map(t=>{const p=caminitoPoint(t-.025);return [p.x,0,p.z];});
  const waves=await page.evaluate((targets)=>{
    const g=window.__neonBloomGame;
    const states=[];
    for(let wave=0;wave<6;wave++){
      g.spawnEffects.update(2.3);
      for(const e of g.enemies)if(e.hp>0&&e.wave===g.state.wave)g.hitEnemy(e,999,1,0);
      g.waveDelay=2.51;g.frame(.016);
      states.push({wave:g.state.wave,step:g.step,phase:g.state.phase});
      if(wave<5){
        g.hero.root.position.set(...targets[wave]);
        g.frame(.016);
        states.push({wave:g.state.wave,step:g.step,phase:g.state.phase});
      }
    }
    return states;
  },targets);
  assert.equal(waves.length,11);
  assert.equal(waves.at(-1).step,'caminito-exit');
  const final=await page.evaluate(()=>{const g=window.__neonBloomGame;g.hero.root.position.set(85.3,0,-152.2);g.interact();return {phase:g.state.phase,stage:g.state.stage,exitSpent:g.caminito.objects.get('caminito-exit').spent};});
  assert.equal(final.phase,'clear');assert.equal(final.exitSpent,true);
  await page.waitForSelector('.bloom-victory-panel',{timeout:10000});
  assert.match(await page.locator('#bloom-victory-title').innerText(),/CAMINITO/);
  console.log(JSON.stringify({plants,entry,waves,final,errors},null,2));
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
