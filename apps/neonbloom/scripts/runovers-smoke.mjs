import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
const path='test-results/neonbloom-runovers';await mkdir(path,{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__neonBloomGame);
  for(const id of ['original','fast','zombie','icecream']){
    const impact=await page.evaluate(async id=>{
      const g=window.__neonBloomGame;await g.loadGame(id,3);cancelAnimationFrame(g.frameId);
      if(g.state.phase!=='playing')throw Error(g.state.notice);
      g.state.wave=1;g.step='city-vehicle';g.hero.root.position.set(20,0,-25);g.interact();
      for(const enemy of g.enemies){enemy.root.removeFromParent();enemy.mixer.stopAllAction();}g.enemies=[];
      for(const [i,kind] of ['woman','fat','andre'].entries())g.spawnEnemy(kind,i,3,{x:19.1+i*.9,z:-39});
      g.spawnEffects.update(2.3);g.runoverEffects.glass.random=()=>.2;
      g.hero.root.position.set(20,0,-37.6);g.hero.heading=0;g.vehicleSpeed=12;g.keys.add('KeyW');g.invincible=100;
      const before=g.state.score;g.frame(.05);g.keys.clear();g.vehicleSpeed=0;
      window.runoverVictims=[...g.enemies];
      const score=g.state.score;for(const e of g.enemies)g.runOverEnemy(e,0,-1,12);
      return {hero:g.state.hero,hits:g.runovers,kinds:g.enemies.map(e=>e.kind),dead:g.enemies.every(e=>e.hp===0),
        flight:g.enemies.every(e=>e.flight&&e.root.position.y>0&&e.flight.vz<0),
        shadow:g.enemies.every(e=>!e.contactShadow.visible),score:g.state.score,before,duplicatePoints:g.state.score!==score,
        drops:g.ballistics.blood.drops.filter(p=>p.life>0).length,
        splashes:g.runoverEffects.glass.splashes.length,thirdVisibility:getComputedStyle(g.runoverEffects.glass.canvas).visibility};
    },id);
    assert.equal(impact.hero,id);assert.equal(impact.hits,3,JSON.stringify(impact));assert.equal(impact.dead,true);
    assert.equal(impact.flight,true);assert.equal(impact.shadow,true);assert.ok(impact.score>impact.before);
    assert.equal(impact.duplicatePoints,false);assert.ok(impact.drops>50);assert.equal(impact.splashes,2);
    assert.equal(impact.thirdVisibility,'hidden');
    const airborne=await page.evaluate(()=>{
      const g=window.__neonBloomGame;for(let i=0;i<6;i++)g.frame(.05);
      g.renderer.render(g.scene,g.camera);g.emit();
      return window.runoverVictims.map(e=>({y:e.root.position.y,travel:e.root.position.z-e.flight.origin.z,pitch:e.flight.pivot.rotation.x}));
    });
    assert.ok(airborne.every(e=>e.y>2&&e.travel< -1&&e.pitch>1),JSON.stringify(airborne));
    if(id==='original')await page.screenshot({path:path+'/airborne.jpg',type:'jpeg',quality:84});
    const paused=await page.evaluate(()=>{
      const g=window.__neonBloomGame;g.setView('first');g.pause();
      const before={age:window.runoverVictims[0].flight.age,glass:g.runoverEffects.glass.splashes[0].age,blood:g.ballistics.blood.drops[0].life};
      g.frame(.5);
      const after={age:window.runoverVictims[0].flight.age,glass:g.runoverEffects.glass.splashes[0].age,blood:g.ballistics.blood.drops[0].life};
      g.resume();g.renderer.render(g.scene,g.camera);
      const canvas=g.runoverEffects.glass.canvas,ctx=canvas.getContext('2d');
      const data=ctx.getImageData(Math.floor(canvas.width*.47),Math.floor(canvas.height*.45),20,20).data;
      return {before,after,visible:getComputedStyle(canvas).visibility,pointer:getComputedStyle(canvas).pointerEvents,
        opacity:canvas.style.opacity,centerClear:Array.from(data).filter((_,i)=>i%4===3).every(a=>a===0)};
    });
    assert.deepEqual(paused.after,paused.before);assert.equal(paused.visible,'visible');assert.equal(paused.pointer,'none');
    assert.equal(paused.opacity,'1');assert.equal(paused.centerClear,true);
    if(id==='original')await page.screenshot({path:path+'/windshield.jpg',type:'jpeg',quality:84});
    const landing=await page.evaluate(()=>{
      const g=window.__neonBloomGame;for(let i=0;i<33;i++)g.frame(.05);
      return window.runoverVictims.map(e=>({landed:e.flight.landed,inScene:!!e.root.parent,finite:Number.isFinite(e.root.position.y)}));
    });
    assert.ok(landing.every(e=>e.landed&&e.inScene&&e.finite),JSON.stringify(landing));
    const cleanup=await page.evaluate(()=>{
      const g=window.__neonBloomGame;for(let i=0;i<15;i++)g.frame(.05);
      return {bodies:window.runoverVictims.every(e=>e.removed&&!e.root.parent),glass:g.runoverEffects.glass.splashes.length,
        marks:g.ballistics.blood.marks.filter(p=>p.life>0).length};
    });
    assert.equal(cleanup.bodies,true);assert.equal(cleanup.glass,0);assert.ok(cleanup.marks>0);
    const reverse=await page.evaluate(()=>{
      const g=window.__neonBloomGame;g.waveDelay=0;
      g.spawnEnemy('fat',0,1,{x:20,z:-35.5});g.spawnEffects.update(2.3);const e=g.enemies.at(-1);
      g.runoverEffects.glass.random=()=>.99;g.hero.root.position.set(20,0,-37.6);g.hero.heading=0;
      g.vehicleSpeed=-6;g.keys.add('KeyS');g.frame(.1);g.keys.clear();g.vehicleSpeed=0;
      const result={dead:e.hp===0,direction:e.flight?.vz,glass:g.runoverEffects.glass.splashes.length};
      g.spawnEffects.update(2.3);g.runoverEffects.glass.random=()=>.2;g.runoverEffects.glass.splash(1);g.frame(.05);
      g.leaveVehicle();result.exit={driving:g.driving,glass:g.runoverEffects.glass.splashes.length,visibility:getComputedStyle(g.runoverEffects.glass.canvas).visibility};
      g.returnToMenu();result.reset={enemies:g.enemies.length,glass:g.runoverEffects.glass.splashes.length,blood:g.ballistics.blood.drops.filter(p=>p.life>0).length};
      return result;
    });
    assert.equal(reverse.dead,true,JSON.stringify(reverse));assert.ok(reverse.direction>0);assert.equal(reverse.glass,0);
    assert.deepEqual(reverse.exit,{driving:false,glass:0,visibility:'hidden'});
    assert.deepEqual(reverse.reset,{enemies:0,glass:0,blood:0});
    console.log(JSON.stringify({impact,airborne,landing,cleanup,reverse}));
  }
  const disposed=await page.evaluate(()=>{const g=window.__neonBloomGame;g.dispose();return document.querySelectorAll('.nk-green-splatter').length;});
  assert.equal(disposed,0);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({result:'ok',vehicles:4,screenshots:path}));
}finally{await browser.close();}
