import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await mkdir('test-results/neonbloom-cemetery',{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/PROBAR RECOLETA/}).click();
  await page.waitForSelector('.bloom-hud',{timeout:90000});
  const init=await page.evaluate(async()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);
    await new Promise(r=>setTimeout(r,900));g.frame(.016);g.renderer.render(g.scene,g.camera);g.emit();
    const sky=g.scene.getObjectByName('Cielo / luna llena entre nubes');
    return {stage:g.state.stage,wave:g.state.wave,step:g.step,position:g.hero.root.position.toArray(),roomVisible:g.room.root.visible,scenery:g.cemetery.root.visible,objects:g.cemetery.objects.size,barrels:g.cemetery.barrels.size,skyRadius:sky.geometry.parameters.radius*sky.scale.x,cameraFar:g.camera.far,render:{...g.renderer.info.render}};
  });
  assert.equal(init.stage,2);assert.equal(init.scenery,true);assert.equal(init.roomVisible,false);assert.ok(init.objects>=5);
  assert.ok(init.skyRadius<init.cameraFar-10,'Cemetery sky must fit inside the camera range');
  await page.screenshot({path:'test-results/neonbloom-cemetery/entrance.jpg',type:'jpeg',quality:82});
  const stage2=await page.evaluate(()=>{
    const g=window.__neonBloomGame;
    const snapshots=[];
    const finish=()=>{
      g.frame(.016);
      g.spawnEffects.update(2.3);
      for(const e of g.enemies)if(e.hp>0&&e.wave===g.state.wave)g.hitEnemy(e,999,1,0);
      g.waveDelay=2.51;g.frame(.016);
      snapshots.push({wave:g.state.wave,step:g.step,phase:g.state.phase,remaining:g.enemies.filter(e=>e.hp>0&&e.wave===g.state.wave).length});
    };
    finish();finish();
    const rowsPending=g.step==='walkToRows';
    g.hero.root.position.set(-125,0,-36);g.frame(.016);
    finish();finish();
    const cryptPending=g.step==='walkToCrypt';
    g.hero.root.position.set(-125,0,-78);g.frame(.016);
    finish();finish();
    return {rowsPending,cryptPending,snapshots,finalStep:g.step,phase:g.state.phase,goal:g.objective()};
  });
  assert.equal(stage2.rowsPending,true);assert.equal(stage2.cryptPending,true);
  assert.equal(stage2.finalStep,'grave-exit');assert.equal(stage2.phase,'playing');
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.hero.root.position.set(-125,0,-97);g.hero.heading=0;g.state.notice='';g.frame(.016);g.renderer.render(g.scene,g.camera);});
  await page.screenshot({path:'test-results/neonbloom-cemetery/crypt.jpg',type:'jpeg',quality:82});
  const result=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.hero.root.position.set(-125,0,-103);g.interact();
    return {phase:g.state.phase,score:g.state.score,exitSpent:g.room.objects.get('grave-exit').spent};
  });
  assert.equal(result.phase,'clear');assert.equal(result.exitSpent,true);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({init,stage2,result,errors},null,2));
}finally{await browser.close();}
