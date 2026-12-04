import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
const errors=[],bindingWarnings=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(/PropertyBinding|No target node/.test(m.text()))bindingWarnings.push(m.text());});
await mkdir('test-results/neonbloom-giant',{recursive:true});
try {
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/PROBAR RECOLETA/}).click();
  await page.waitForSelector('.bloom-hud',{timeout:90000});
  const progression=await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);
    g.clearDynamic();g.placedWaves.clear();g.state.wave=4;g.hero.root.position.set(-125,0,-78);g.spawnWave();g.spawnEffects.update(2.3);
    const giant=g.enemies.find(e=>e.kind==='giant');
    const waiting={wave:giant.wave,awake:giant.awake,position:giant.root.position.toArray()};
    for(const e of g.enemies)if(e.wave===4)g.hitEnemy(e,999,0,0);
    g.waveDelay=2.51;g.frame(.016);
    for(const e of g.enemies)if(e!==giant&&e.hp>0)g.hitEnemy(e,999,0,0);
    window.boss=giant;
    window.tick=(seconds)=>{for(let t=0;t<seconds;t+=.02)g.frame(Math.min(.02,seconds-t));};
    window.resetBoss=()=>{
      g.state.hp=100;g.invincible=0;g.earthSpells.reset();
      giant.root.position.set(-125,0,-100);g.hero.root.position.set(-125,0,-90);g.hero.heading=0;
      giant.castTime=giant.attackWindup=giant.attackRecovery=giant.stun=giant.reactionTime=0;
      giant.cooldown=0;giant.spellCooldown=0;giant.awake=true;
    };
    window.tick(3.3);g.rewards=[];g.pendingRewards=[];g.comboTimer=0;g.comboKills=0;
    window.resetBoss();g.orbitDistance=7.5;g.frame(.016);g.emit();
    return {waiting,wave:g.state.wave,awake:giant.awake,actions:Object.keys(giant.actions),maxHp:giant.maxHp,height:giant.visualHeight,step:g.step,casts:g.earthSpells.casts.length,hp:g.state.hp};
  });
  assert.equal(progression.waiting.wave,5);assert.equal(progression.waiting.awake,false);assert.ok(progression.waiting.position[2]>=-98,'Giant must wait in front of the exit arch');
  assert.equal(progression.wave,5);assert.equal(progression.awake,true);assert.equal(progression.step,'fight');
  assert.equal(progression.maxHp,96);assert.ok(progression.height>4,JSON.stringify(progression));assert.ok(progression.actions.includes('spell'));
  assert.equal(progression.casts,1);assert.equal(progression.hp,100);
  await page.evaluate(()=>{const g=window.__neonBloomGame;window.tick(.75);g.state.notice='';g.emit();g.renderer.render(g.scene,g.camera);});
  await page.screenshot({path:'test-results/neonbloom-giant/telegraph.jpg',type:'jpeg',quality:86});
  const pause=await page.evaluate(()=>{const g=window.__neonBloomGame,age=g.earthSpells.casts[0].age;g.pause();window.tick(2);const result={age,after:g.earthSpells.casts[0].age,hp:g.state.hp};g.resume();return result;});
  assert.equal(pause.age,pause.after);assert.equal(pause.hp,100);
  const impact=await page.evaluate(()=>{const g=window.__neonBloomGame;window.tick(.98);const hp=g.state.hp;g.renderer.render(g.scene,g.camera);return {hp,erupted:g.earthSpells.casts[0]?.erupted,bossHp:window.boss.hp};});
  assert.equal(impact.hp,76);assert.equal(impact.erupted,true);
  await page.screenshot({path:'test-results/neonbloom-giant/eruption.jpg',type:'jpeg',quality:86});
  const dodge=await page.evaluate(()=>{const g=window.__neonBloomGame;window.tick(.5);const singleHit=g.state.hp;window.resetBoss();g.frame(.016);const target={x:g.earthSpells.casts[0].x,z:g.earthSpells.casts[0].z};g.hero.root.position.x+=4;window.tick(1.7);return {singleHit,hp:g.state.hp,target,remaining:g.earthSpells.casts.length};});
  assert.equal(dodge.singleHit,76);assert.equal(dodge.hp,100);assert.deepEqual(dodge.target,{x:-125,z:-90});
  const weapons=await page.evaluate(()=>{
    const g=window.__neonBloomGame,b=window.boss;window.resetBoss();b.spellCooldown=100;g.cooldown=0;g.selectWeapon('pistol');g.fire();window.tick(.55);
    const bulletHp=b.hp;g.castEarthSpell(b);const casting=b.castTime;
    for(let i=0;i<10;i++)g.hitEnemy(b,1,0,1);
    return {bulletHp,hp:b.hp,casting,afterCast:b.castTime,stun:b.stun,position:b.root.position.toArray()};
  });
  assert.equal(weapons.bulletHp,95);assert.equal(weapons.hp,85);assert.equal(weapons.stun,0);assert.equal(weapons.casting,weapons.afterCast);
  const melee=await page.evaluate(()=>{
    const g=window.__neonBloomGame,b=window.boss;window.resetBoss();b.spellCooldown=100;g.hero.root.position.z=-97.8;g.frame(.016);
    const ring=b.attackRing.visible;window.tick(.9);const hp=g.state.hp;
    window.resetBoss();b.spellCooldown=100;g.hero.root.position.z=-97.8;g.frame(.016);g.hero.root.position.z=-94;window.tick(.9);
    return {ring,hp,dodged:g.state.hp};
  });
  assert.equal(melee.ring,true);assert.equal(melee.hp,74);assert.equal(melee.dodged,100);
  const layout=[];
  for(const viewport of [{width:844,height:390},{width:390,height:844}]){
    await page.setViewportSize(viewport);await page.waitForTimeout(200);
    await page.evaluate(()=>{const g=window.__neonBloomGame;g.emit();g.resize();g.updateCamera(0,0);g.renderer.render(g.scene,g.camera);});
    const box=await page.locator('.bloom-boss').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=viewport.width);assert.ok(box.y+box.height<=viewport.height);
    layout.push({viewport,box});await page.screenshot({path:`test-results/neonbloom-giant/boss-${viewport.width}.jpg`,type:'jpeg',quality:80});
  }
  const death=await page.evaluate(()=>{
    const g=window.__neonBloomGame,b=window.boss;window.resetBoss();g.frame(.016);const pending=g.earthSpells.casts.length;
    g.comboTimer=0;const before=g.state.score;g.hitEnemy(b,999,0,0);const score=g.state.score;g.hitEnemy(b,999,0,0);
    const canceled=g.earthSpells.casts.length;window.tick(2.8);g.emit();
    return {pending,canceled,points:score-before,doubleAward:g.state.score-score,hp:g.state.hp,animation:b.current,step:g.step};
  });
  assert.equal(death.pending,1);assert.equal(death.canceled,0);assert.equal(death.points,2000);assert.equal(death.doubleAward,0);assert.equal(death.hp,100);assert.equal(death.animation,'death');assert.equal(death.step,'grave-exit');
  await page.waitForSelector('.bloom-boss',{state:'detached'});
  const reset=await page.evaluate(()=>{const g=window.__neonBloomGame;g.startStage(2);return {casts:g.earthSpells.casts.length,wave:g.state.wave,boss:g.enemies.some(e=>e.kind==='giant'),phase:g.state.phase};});
  assert.deepEqual(reset,{casts:0,wave:0,boss:false,phase:'playing'});
  assert.deepEqual(errors,[]);assert.deepEqual(bindingWarnings,[]);
  console.log(JSON.stringify({progression,pause,impact,dodge,weapons,melee,layout,death,reset,errors,bindingWarnings},null,2));
} finally { await browser.close(); }
