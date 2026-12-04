import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const path='test-results/neonbloom-hits';await mkdir(path,{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__neonBloomGame?.hitEffects);
  for(const id of ['original','fast','zombie','icecream']){
    const hit=await page.evaluate(async id=>{
      const g=window.__neonBloomGame;await g.loadGame(id,0);cancelAnimationFrame(g.frameId);
      if(g.state.phase!=='playing')throw Error(g.state.notice);
      g.clearDynamic();g.step='inspection';g.hero.heading=0;g.hero.root.rotation.y=0;
      g.hero.root.position.set(0,0,12);g.invincible=0;g.updateCamera(0,0);
      g.hurtPlayer(18,{x:2,z:12});g.frame(.075);g.renderer.render(g.scene,g.camera);
      const hp=g.state.hp,flash=g.state.damageFlash,cursor=g.hitEffects.cursor;
      g.hurtPlayer(18,{x:-2,z:12});
      return {id:g.state.hero,hp,expected:100-18*65/g.heroProfile.stats.resistance,
        guard:g.state.hp===hp&&g.state.damageFlash===flash&&cursor===g.hitEffects.cursor,
        active:g.hitEffects.sparks.filter(p=>p.life>0).length,oldEffects:g.effects.length,
        side:g.hitEffects.flashes[0].x>0,finite:g.hitEffects.sparks.filter(p=>p.life>0).every(p=>Number.isFinite(p.x+p.y+p.z))};
    },id);
    assert.equal(hit.id,id);assert.ok(Math.abs(hit.hp-hit.expected)<.001);assert.equal(hit.guard,true);
    assert.ok(hit.active>=25);assert.equal(hit.oldEffects,0);assert.equal(hit.side,true);assert.equal(hit.finite,true);
    await page.screenshot({path:path+'/'+id+'-third.jpg',type:'jpeg',quality:87});
    const paused=await page.evaluate(()=>{
      const g=window.__neonBloomGame;g.pause();const before=g.hitEffects.sparks[0].life;
      g.frame(.5);const after=g.hitEffects.sparks[0].life;g.resume();return {before,after};
    });assert.equal(paused.before,paused.after);
    const first=await page.evaluate(()=>{
      const g=window.__neonBloomGame;g.hitEffects.reset();g.invincible=0;g.setView('first');
      g.hurtPlayer(18,{x:-3,z:10});g.frame(.05);g.renderer.render(g.scene,g.camera);
      const a=g.hitEffects.flashes[0];const p=g.hero.root.position.clone().set(a.x,a.y,a.z).project(g.camera);
      return {left:p.x<0,low:p.y<0,visible:Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z<1&&p.z>-1};
    });assert.deepEqual(first,{left:true,low:true,visible:true});
    if(id==='original')await page.screenshot({path:path+'/first-person.jpg',type:'jpeg',quality:87});
    const stable=await page.evaluate(()=>{
      const g=window.__neonBloomGame,fx=g.hitEffects;
      const before=[fx.trails.geometry,fx.glints.geometry,fx.trails.material,fx.glints.material];
      for(let i=0;i<12;i++){g.invincible=0;g.state.hp=100;g.hurtPlayer(12);fx.update(.8);}
      const after=[fx.trails.geometry,fx.glints.geometry,fx.trails.material,fx.glints.material];
      const result={same:before.every((v,i)=>v===after[i]),cleared:!fx.trails.visible&&!fx.glints.visible};
      g.invincible=0;g.state.hp=1;g.hurtPlayer(18);const life=fx.sparks.find(p=>p.life>0).life;
      g.frame(.05);result.death=g.state.phase==='dead'&&fx.sparks.some(p=>p.life>0&&p.life<life);
      g.returnToMenu();result.reset=fx.sparks.every(p=>p.life===0)&&!fx.trails.visible&&!fx.glints.visible;return result;
    });assert.deepEqual(stable,{same:true,cleared:true,death:true,reset:true});
    console.log(JSON.stringify({hit,paused,first,stable}));
  }
  const melee=await page.evaluate(async()=>{
    const g=window.__neonBloomGame;await g.loadGame('original',0);g.clearDynamic();g.step='inspection';
    g.hero.root.position.set(0,0,12);g.hero.heading=0;g.hero.root.rotation.y=0;g.updateCamera(0,0);
    g.spawnEnemy('andre',0,1,{x:0,z:10.8});g.spawnEffects.update(2.3);
    const e=g.enemies[0];e.awake=true;e.attackWindup=.01;e.stun=0;e.reactionTime=0;e.attackRecovery=0;g.invincible=0;
    g.frame(.03);g.renderer.render(g.scene,g.camera);
    return {hp:g.state.hp,active:g.hitEffects.sparks.some(p=>p.life>0),source:g.hitEffects.flashes[0].z<12};
  });assert.ok(melee.hp<100);assert.equal(melee.active,true);assert.equal(melee.source,true);
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.frame(.12);g.renderer.render(g.scene,g.camera);});
  await page.screenshot({path:path+'/melee-front.jpg',type:'jpeg',quality:87});
  const disposal=await page.evaluate(()=>{const g=window.__neonBloomGame,fx=g.hitEffects;g.dispose();return !fx.trails.parent&&!fx.glints.parent;});
  assert.equal(disposal,true);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({result:'ok',heroes:4,melee,screenshots:path}));
}finally{await browser.close();}
