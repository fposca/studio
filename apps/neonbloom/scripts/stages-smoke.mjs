import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const destination='test-results/neonbloom-expanded';
await mkdir(destination,{recursive:true});
const render=async()=>page.evaluate(async()=>{await new Promise(requestAnimationFrame);const g=window.__neonBloomGame;g.resize();g.room.update(1,g.hero.root.position,g.step);g.updateCamera(0,0);g.emit();g.renderer.render(g.scene,g.camera);});
const finishWave=async()=>page.evaluate(()=>{
  const g=window.__neonBloomGame;g.frame(.016);
  g.spawnEffects.update(2.3);
  for(const e of g.enemies)if(e.hp>0&&e.wave===g.state.wave)g.hitEnemy(e,999,1,0);
  g.waveDelay=2.51;g.frame(.016);
  return {stage:g.state.stage,wave:g.state.wave,step:g.step,phase:g.state.phase};
});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForSelector('.bloom-hud',{timeout:90000});
  const pauseCheck=await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);g.startStage(0);
    const before=g.enemies.map(e=>e.root.position.toArray());g.pause();g.frame(1);
    const after=g.enemies.map(e=>e.root.position.toArray());g.resume();return {before,after,waiting:g.enemies.filter(e=>!e.awake).length,live:g.enemies.length};
  });
  assert.deepEqual(pauseCheck.before,pauseCheck.after);assert.equal(pauseCheck.waiting,7);assert.equal(pauseCheck.live,7);
  const supplies=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.hero.root.position.set(3.8,0,12);g.interact();
    const preserved=!g.room.objects.get('dining-health').spent;
    g.state.hp=50;g.interact();const healed=g.state.hp;g.interact();const again=g.state.hp;
    g.hero.root.position.set(-3.8,0,2.5);const before={...g.state.ammo};g.interact();g.interact();
    return {preserved,healed,again,before,after:{...g.state.ammo}};
  });
  assert.equal(supplies.preserved,true);assert.equal(supplies.healed,80);assert.equal(supplies.again,80);
  assert.equal(supplies.after.shotgun,supplies.before.shotgun+10);assert.equal(supplies.after.rocketLauncher,supplies.before.rocketLauncher+2);
  const barrel=await page.evaluate(()=>{
    const g=window.__neonBloomGame;
    g.frame(.016);
    for(const e of g.enemies){e.speed=0;e.cooldown=999;e.root.position.set(3,0,16);}
    const enemy=g.enemies[0];enemy.root.position.set(-3.7,0,5);const before=enemy.hp;
    g.hero.root.position.set(-3.7,0,11);g.hero.heading=0;g.mouseAim=null;g.selectWeapon('pistol');
    for(let shot=0;shot<2;shot++){g.cooldown=0;g.fire();for(let i=0;i<8;i++)g.frame(.04);}
    const score=g.state.score;g.hitBarrel(g.room.barrels.get('d1'),9);
    return {before,after:enemy.hp,spent:g.room.barrels.get('d1').spent,score,afterScore:g.state.score};
  });
  assert.equal(barrel.spent,true);assert.ok(barrel.after<barrel.before);assert.equal(barrel.score,barrel.afterScore);
  assert.equal((await finishWave()).wave,1);
  assert.equal((await finishWave()).step,'gate');
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.hero.root.position.set(2.8,0,16.6);g.hero.heading=Math.PI;g.frame(.016);g.state.notice='';g.emit();});
  await render();await page.screenshot({path:destination+'/gate.jpg',type:'jpeg',quality:80});
  await page.keyboard.press('KeyE');
  assert.equal(await page.evaluate(()=>window.__neonBloomGame.step),'travel');
  const gate=await page.evaluate(()=>{const g=window.__neonBloomGame;g.frame(1);return {gate:g.gateOpen,ring:g.room.objects.get('gate').ring.visible};});
  assert.equal(gate.gate,true);assert.equal(gate.ring,false);
  const arcade=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.hero.root.position.set(0,0,25);g.hero.heading=Math.PI;g.frame(.016);g.state.notice='';g.emit();
    return {wave:g.state.wave,step:g.step};
  });
  assert.equal(arcade.wave,2);assert.equal(arcade.step,'fight');
  await render();await page.screenshot({path:destination+'/arcade.jpg',type:'jpeg',quality:80});
  const blockedPower=await page.evaluate(()=>{const g=window.__neonBloomGame;g.hero.root.position.set(-7.6,0,37.4);g.interact();return g.state.phase;});
  assert.equal(blockedPower,'playing');
  assert.equal((await finishWave()).wave,3);assert.equal((await finishWave()).step,'power');
  await render();await page.locator('.bloom-interact').click();
  await page.waitForSelector('.bloom-overlay');
  await page.getByRole('button',{name:/IR A/}).click();
  const depot=await page.evaluate(()=>{const g=window.__neonBloomGame;g.state.notice='';g.emit();return {z:g.hero.root.position.z,stage:g.state.stage,phase:g.state.phase};});
  assert.deepEqual(depot,{z:46,stage:1,phase:'playing'});
  await render();await page.screenshot({path:destination+'/depot.jpg',type:'jpeg',quality:80});
  await finishWave();await finishWave();
  const attack=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.frame(.016);
    const boss=g.enemies.find(e=>e.boss&&e.hp>0);
    g.spawnEffects.update(2.3);
    for(const e of g.enemies)if(e!==boss&&e.hp>0)g.hitEnemy(e,999,1,0);
    boss.root.position.set(0,0,55);boss.cooldown=0;boss.stun=0;
    g.hero.root.position.set(0,0,53.1);g.invincible=0;g.frame(.01);
    const warning=boss.attackRing.visible,hp=g.state.hp;
    g.hero.root.position.set(0,0,50);g.frame(.96);const dodged=g.state.hp;
    g.hero.root.position.set(0,0,53.1);boss.cooldown=0;g.frame(.01);g.frame(.96);
    const hit=g.state.hp;
    g.hero.root.position.set(0,0,49);g.hero.heading=Math.PI;g.state.notice='';g.emit();
    return {warning,hp,dodged,hit,bossHp:boss.hp,bossMax:boss.maxHp};
  });
  assert.equal(attack.warning,true);assert.equal(attack.hp,attack.dodged);assert.equal(attack.hit,attack.hp-22);
  assert.equal(attack.bossMax,36);assert.equal(await page.locator('.bloom-boss').count(),1);
  await render();await page.screenshot({path:destination+'/boss.jpg',type:'jpeg',quality:80});
  await page.setViewportSize({width:844,height:390});await render();
  await page.screenshot({path:destination+'/mobile.jpg',type:'jpeg',quality:80});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.setViewportSize({width:1280,height:720});
  const end=await finishWave();assert.equal(end.step,'exit');assert.equal(end.phase,'playing');
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.hero.root.position.set(0,0,62.5);g.emit();});
  await page.keyboard.press('KeyE');
  await page.waitForSelector('.bloom-overlay');
  const final=await page.locator('.bloom-card h2').innerText();assert.match(final,/DEPÓSITO DESPEJADO/);
  await page.getByRole('button',{name:/IR A CEMENTERIO DE LA RECOLETA/}).click();
  const transition=await page.evaluate(()=>{const g=window.__neonBloomGame;return {stage:g.state.stage,phase:g.state.phase,scenery:g.cemetery?.root.visible,restaurant:g.room.root.visible,z:g.hero.root.position.z};});
  assert.deepEqual(transition,{stage:2,phase:'playing',scenery:true,restaurant:false,z:12});
  const reset=await page.evaluate(()=>{const g=window.__neonBloomGame;g.state.phase='dead';g.retry();return {wave:g.state.wave,step:g.step,waiting:g.enemies.filter(e=>!e.awake).length,spent:g.room.objects.get('grave-ammo-1').spent,z:g.hero.root.position.z};});
  assert.deepEqual(reset,{wave:0,step:'fight',waiting:7,spent:false,z:12});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({pauseCheck,supplies,barrel,gate,arcade,depot,attack,final,transition,reset,errors},null,2));
}finally{await browser.close();}
