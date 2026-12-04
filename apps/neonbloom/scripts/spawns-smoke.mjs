import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const path='test-results/neonbloom-spawns';await mkdir(path,{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__neonBloomGame);
  await page.evaluate(async()=>{const g=window.__neonBloomGame;await g.loadGame('original',0);cancelAnimationFrame(g.frameId);});
  for(const stage of [0,1,2,3]){
    const initial=await page.evaluate(async stage=>{
      const g=window.__neonBloomGame;await g.startStage(stage);
      window.spawnActors=[...g.enemies];window.spawnRecords=g.spawnEffects.entries.filter(Boolean);
      window.spawnMaterials=window.spawnRecords.flatMap(e=>e.originals.map(o=>({...o})));
      const target=g.enemies[0],hp=target.hp,score=g.state.score;
      g.hitEnemy(target,999,0,1);g.runOverEnemy(target,0,-1,12);
      const isolated=window.spawnRecords.every(entry=>entry.originals.every(o=>o.mesh.material!==o.material));
      g.frame(.2);g.emit();g.renderer.render(g.scene,g.camera);
      return {stage:g.state.stage,hidden:g.enemies.every(e=>e.spawning&&!e.orientation.visible&&!e.contactShadow.visible),
        immune:target.hp===hp&&g.state.score===score&&g.runovers===0,isolated,entries:window.spawnRecords.length,
        rings:g.spawnEffects.rings.visible,particles:g.spawnEffects.particles.visible,wave:g.state.wave};
    },stage);
    assert.equal(initial.stage,stage);assert.equal(initial.hidden,true);assert.equal(initial.immune,true);
    assert.equal(initial.isolated,true);assert.equal(initial.rings,true);assert.equal(initial.particles,true);assert.equal(initial.wave,0);
    if(stage===0)await page.screenshot({path:path+'/01-warning.jpg',type:'jpeg',quality:84});
    const paused=await page.evaluate(()=>{
      const g=window.__neonBloomGame,entry=window.spawnRecords[0];const before=entry.age;
      g.pause();g.frame(.5);const after=entry.age;g.resume();return {before,after};
    });
    assert.equal(paused.before,paused.after);
    const reveal=await page.evaluate(()=>{
      const g=window.__neonBloomGame;for(let i=0;i<6;i++)g.frame(.1);
      g.renderer.render(g.scene,g.camera);g.emit();
      const entry=window.spawnRecords[0];
      return {visible:entry.actor.orientation.visible,spawning:entry.actor.spawning,reveal:entry.reveal.value,
        stationary:window.spawnRecords.every(e=>e.actor.root.position.x===e.x&&e.actor.root.position.z===e.z),
        noAttacks:g.stones.stones.length===0&&g.fireBombs.bombs.length===0&&g.enemies.every(e=>e.attackWindup===0)};
    });
    assert.equal(reveal.visible,true);assert.equal(reveal.spawning,true);assert.ok(reveal.reveal>0&&reveal.reveal<1);
    assert.equal(reveal.stationary,true);assert.equal(reveal.noAttacks,true);
    await page.screenshot({path:path+`/02-materialize-stage-${stage}.jpg`,type:'jpeg',quality:84});
    const ready=await page.evaluate(()=>{
      const g=window.__neonBloomGame;for(let i=0;i<16;i++)g.frame(.1);
      const actors=window.spawnActors;
      const future=actors.filter(e=>e.wave!==g.state.wave);
      const restored=window.spawnMaterials.every(o=>o.mesh.material===o.material&&o.mesh.castShadow===o.castShadow);
      const target=actors[0],hp=target.hp;g.hitEnemy(target,1,0,1);
      return {visible:actors.every(e=>!e.spawning&&e.orientation.visible&&e.contactShadow.visible),restored,
        noTemporaryMaterials:window.spawnRecords.every(e=>e.materials.size===0),entries:g.spawnEffects.entries.filter(Boolean).length,
        particles:g.spawnEffects.particles.visible,rings:g.spawnEffects.rings.visible,damage:hp-target.hp,futureIdle:future.every(e=>!e.awake)};
    });
    assert.equal(ready.visible,true);assert.equal(ready.restored,true);assert.equal(ready.noTemporaryMaterials,true);
    assert.equal(ready.entries,0);assert.equal(ready.particles,false);assert.equal(ready.rings,false);
    assert.equal(ready.damage,1);assert.equal(ready.futureIdle,true);
    console.log(JSON.stringify({initial,reveal,ready}));
  }
  const boss=await page.evaluate(async()=>{
    const g=window.__neonBloomGame;await g.startStage(2);g.clearDynamic();g.placedWaves.clear();
    g.state.wave=5;g.hero.root.position.set(-125,0,-84);g.spawnWave();
    const boss=g.enemies.find(e=>e.kind==='giant');const entry=g.spawnEffects.entries.find(e=>e?.actor===boss);
    g.frame(.2);g.castEarthSpell(boss);
    const early={hidden:!boss.orientation.visible,spawning:boss.spawning,casts:g.earthSpells.casts.length};
    for(let i=0;i<6;i++)g.frame(.1);g.updateCamera(0,0);g.renderer.render(g.scene,g.camera);g.emit();
    window.spawnBoss=boss;window.spawnBossEntry=entry;
    return {early,radius:entry.radius,height:entry.height,visible:boss.orientation.visible};
  });
  assert.deepEqual(boss.early,{hidden:true,spawning:true,casts:0});assert.ok(boss.radius>2);assert.ok(boss.height>4);assert.equal(boss.visible,true);
  await page.screenshot({path:path+'/03-giant.jpg',type:'jpeg',quality:84});
  const reset=await page.evaluate(()=>{
    const g=window.__neonBloomGame,entry=window.spawnBossEntry;
    g.returnToMenu();return {phase:g.state.phase,entries:g.spawnEffects.entries.filter(Boolean).length,
      cleared:entry.materials.size===0,spawning:window.spawnBoss.spawning,visible:g.spawnEffects.rings.visible};
  });
  assert.deepEqual(reset,{phase:'menu',entries:0,cleared:true,spawning:false,visible:false});
  const crowd=await page.evaluate(async()=>{
    const g=window.__neonBloomGame;await g.loadGame('original',3);g.clearDynamic();g.placedWaves.clear();
    g.state.wave=5;g.hero.root.position.set(17,0,-180);g.spawnWave();g.frame(.8);
    g.updateCamera(0,0);g.renderer.render(g.scene,g.camera);g.emit();
    return {enemies:g.enemies.length,entries:g.spawnEffects.entries.filter(Boolean).length,
      materializing:g.enemies.filter(e=>e.spawning).length,capacity:g.spawnEffects.rings.count};
  });
  assert.equal(crowd.enemies,12);assert.equal(crowd.entries,12);assert.equal(crowd.materializing,12);assert.ok(crowd.capacity>=12);
  await page.screenshot({path:path+'/04-city-horde.jpg',type:'jpeg',quality:84});
  const disposal=await page.evaluate(()=>{
    const g=window.__neonBloomGame,effects=g.spawnEffects;g.dispose();
    return {entries:effects.entries.filter(Boolean).length,ringsRemoved:!effects.rings.parent,particlesRemoved:!effects.particles.parent};
  });
  assert.deepEqual(disposal,{entries:0,ringsRemoved:true,particlesRemoved:true});assert.deepEqual(errors,[]);
  console.log(JSON.stringify({result:'ok',boss,crowd,reset,disposal,screenshots:path}));
}finally{await browser.close();}
