import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { ENEMIES, STAGES } from '../NeonBloomData.js';

const rosters=STAGES.map(stage=>stage.waves.map(wave=>wave.map(e=>typeof e==='string'?e:e.kind)));
const rareCount=rosters.flat(2).filter(kind=>kind==='brute').length;
assert.equal(rareCount,5);
assert.ok(rareCount/rosters.flat(2).length<.06);
for(const waves of rosters){
  assert.ok(waves.some(w=>w.includes('brute')));
  assert.ok(!waves[0].includes('brute'));
  assert.ok(waves.every(w=>w.filter(k=>k==='brute').length<=1));
}
for(const key of ['woman','fat','brute']){
  assert.ok(ENEMIES.andre.hp>ENEMIES[key].hp);
  assert.ok(ENEMIES.andre.damage>ENEMIES[key].damage);
}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[],bindings=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(/PropertyBinding|No target node/.test(m.text()))bindings.push(m.text());});
await mkdir('test-results/neonbloom-brute',{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
  const lifecycle=await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);
    g.clearDynamic();g.step='inspection';g.invincible=999;
    for(const c of g.coins.coins??[])c.collected=true;
    g.hero.root.position.set(0,0,13);g.hero.heading=0;
    g.spawnEnemy('brute',0,1,{x:0,z:3},false,0,false);
    const e=g.enemies.at(-1);g.spawnEffects.update(2.3);g.frame(.02);
    const idle=e.current==='idle'&&!e.awake;
    const actionTracks=Object.fromEntries(Object.entries(e.actions).map(([name,a])=>[name,a.getClip().tracks.length]));
    const before=e.root.position.z;g.fire();g.frame(.15);
    const walking=e.awake&&e.current==='walk'&&e.root.position.z>before;
    g.hitEnemy(e,1,0,0);const reaction=e.current;
    g.frame(.72);g.frame(.02);const recovered=e.current==='walk';
    g.comboTimer=0;const score=g.state.score;g.hitEnemy(e,999,0,0);
    const death=e.current,points=g.state.score-score;g.hitEnemy(e,999,0,0);
    const duplicate=g.state.score-score-points;
    return {idle,actionTracks,walking,reaction,recovered,death,points,duplicate,height:e.visualHeight};
  });
  assert.equal(lifecycle.idle,true);assert.equal(lifecycle.walking,true);
  assert.ok(Object.values(lifecycle.actionTracks).every(n=>n>20));
  assert.equal(lifecycle.reaction,'reaction');assert.equal(lifecycle.recovered,true);
  assert.equal(lifecycle.death,'death');assert.equal(lifecycle.points,200);assert.equal(lifecycle.duplicate,0);
  assert.ok(lifecycle.height>2&&lifecycle.height<2.85);
  const combat=await page.evaluate(()=>{
    const g=window.__neonBloomGame,render=g.renderer.render;
    g.renderer.render=()=>{};
    const samples=[];
    try{
      for(const [kind,boss] of [['woman',false],['fat',false],['brute',false],['andre',false],['andre',true]]){
        g.clearDynamic();g.step='inspection';g.state.phase='playing';g.state.hp=100;g.invincible=0;g.state.score=0;
        g.hero.root.position.set(0,0,11);g.hero.heading=0;
        g.spawnEnemy(kind,0,1,{x:0,z:10},boss,0,true);g.spawnEffects.update(2.3);
        const e=g.enemies.at(-1);e.cooldown=0;const hits=[];
        for(let i=0;i<175;i++){
          const hp=g.state.hp;g.frame(.02);
          if(g.state.hp<hp)hits.push({time:Number(((i+1)*.02).toFixed(2)),damage:hp-g.state.hp});
        }
        samples.push({kind,boss,hits,hp:g.state.hp,enemyHp:e.maxHp,interval:e.attackInterval});
      }
      g.clearDynamic();g.step='inspection';g.state.hp=100;g.invincible=0;
      g.hero.root.position.set(0,0,11);g.spawnEnemy('brute',0,1,{x:0,z:10},false,0,true);g.spawnEffects.update(2.3);
      const e=g.enemies.at(-1);e.cooldown=0;g.frame(.02);
      const warning=e.attackRing.visible,windup=e.attackWindup;
      g.state.phase='paused';g.frame(.4);const preserved=e.attackWindup===windup;
      g.state.phase='playing';g.hero.root.position.z=15;
      for(let i=0;i<40;i++)g.frame(.02);
      return {samples,dodge:{warning,preserved,hp:g.state.hp}};
    }finally{g.renderer.render=render;}
  });
  for(const s of combat.samples){
    assert.ok(s.hits.length>=2,JSON.stringify(s));
    assert.ok(s.hits.every(h=>h.damage===(s.boss?30:ENEMIES[s.kind].damage)),JSON.stringify(s));
  }
  const andre=combat.samples.find(s=>s.kind==='andre'&&!s.boss),brute=combat.samples.find(s=>s.kind==='brute');
  assert.ok(andre.hits.length>brute.hits.length);
  assert.ok(andre.hits[1].time-andre.hits[0].time<1.3);
  assert.deepEqual(combat.dodge,{warning:true,preserved:true,hp:100});
  const rareWave=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.clearDynamic();g.placedWaves.clear();g.state.wave=2;g.hero.root.position.set(0,0,26);
    g.spawnWave();g.spawnEffects.update(2.3);
    const active=g.enemies.filter(e=>e.wave===2),future=g.enemies.filter(e=>e.wave===3);
    const waiting=active.every(e=>!e.awake);g.alertWave();
    const result={count:active.filter(e=>e.kind==='brute').length,total:active.length,waiting,alerted:active.every(e=>e.awake),futureIdle:future.every(e=>!e.awake)};
    g.clearDynamic();g.step='inspection';g.state.wave=0;g.invincible=999;g.hero.root.position.set(0,0,13);g.hero.heading=0;
    g.spawnEnemy('brute',0,2,{x:-1.8,z:8},false,0,false);
    g.spawnEnemy('andre',1,2,{x:1.8,z:8},false,0,false);g.spawnEffects.update(2.3);
    for(const e of g.enemies){e.root.rotation.y=Math.PI;e.mixer.update(.5);}
    g.orbitDistance=6;g.updateCamera(0,0);g.state.notice='';g.emit();g.renderer.render(g.scene,g.camera);
    return result;
  });
  assert.deepEqual(rareWave,{count:1,total:5,waiting:true,alerted:true,futureIdle:true});
  await page.screenshot({path:'test-results/neonbloom-brute/new-zombie-and-andre.jpg',type:'jpeg',quality:88});
  await page.evaluate(()=>{
    const g=window.__neonBloomGame,e=g.enemies.find(e=>e.kind==='brute');
    for(const a of Object.values(e.actions))a.stop();e.actions.attack.reset().play();e.mixer.update(.68/1.3*e.actions.attack.getClip().duration);
    g.renderer.render(g.scene,g.camera);
  });
  await page.screenshot({path:'test-results/neonbloom-brute/kick.jpg',type:'jpeg',quality:88});
  assert.deepEqual(errors,[]);assert.deepEqual(bindings,[]);
  console.log(JSON.stringify({rareCount,lifecycle,combat,rareWave,errors,bindings},null,2));
}finally{await browser.close();}
