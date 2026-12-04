import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
await mkdir('test-results/neonbloom-waves',{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__neonBloomGame?.spawnWave);
  await page.evaluate(async()=>{const g=window.__neonBloomGame;await g.loadGame('original',0);cancelAnimationFrame(g.frameId);g.frame(.5);g.updateCamera(0,0);g.renderer.render(g.scene,g.camera);});
  const first=await page.evaluate(()=>{
    const g=window.__neonBloomGame;
    const current=g.enemies.filter(e=>e.wave===0),waiting=g.enemies.filter(e=>e.wave===1);
    return {current:current.map(e=>[e.root.position.x,e.root.position.z]),waiting:waiting.map(e=>[e.root.position.x,e.root.position.z]),prepared:waiting.every(e=>!e.awake),stage:g.state.stage};
  });
  assert.equal(first.stage,0);assert.equal(first.current.length,3);assert.equal(first.waiting.length,4);assert.equal(first.prepared,true);
  const all=[...first.current,...first.waiting];
  assert.ok(all.every((p,i)=>all.slice(0,i).every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>1.5)));
  const preparedActivation=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.spawnEffects.update(2.3);
    g.renderer.render(g.scene,g.camera);
    const positions=g.enemies.filter(e=>e.wave===1).map(e=>[e.root.position.x,e.root.position.z]);
    g.state.wave=1;g.spawnWave();
    return {positions,awake:g.enemies.filter(e=>e.wave===1).every(e=>e.awake)};
  });
  assert.deepEqual(preparedActivation.positions,first.waiting);
  assert.equal(preparedActivation.awake,true);
  await page.screenshot({path:'test-results/neonbloom-waves/local.jpg',type:'jpeg',quality:83});
  const retry=await page.evaluate(async()=>{
    const g=window.__neonBloomGame;g.state.phase='dead';g.retry();
    return g.enemies.filter(e=>e.wave===0).map(e=>[e.root.position.x,e.root.position.z]);
  });
  assert.notDeepEqual(retry,first.current);
  const city=await page.evaluate(async()=>{
    const g=window.__neonBloomGame;await g.startStage(3);
    g.clearDynamic();g.placedWaves.clear();g.state.wave=5;g.hero.root.position.set(20,0,-173);g.spawnWave();
    const enemies=g.enemies.map(e=>({kind:e.kind,x:e.root.position.x,z:e.root.position.z,spawning:e.spawning}));
    g.spawnEffects.update(2.3);g.updateCamera(0,0);g.renderer.render(g.scene,g.camera);
    return {enemies,phase:g.state.phase};
  });
  assert.equal(city.phase,'playing');assert.equal(city.enemies.length,12);
  assert.ok(city.enemies.every(e=>e.spawning));
  assert.ok(city.enemies.every((p,i)=>city.enemies.slice(0,i).every(q=>Math.hypot(p.x-q.x,p.z-q.z)>1.5)));
  await page.screenshot({path:'test-results/neonbloom-waves/city.jpg',type:'jpeg',quality:83});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({result:'ok',first,retry,city,errors}));
}finally{await browser.close();}
