import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
await mkdir('test-results/neonbloom-rewards',{recursive:true});
try{
  await page.goto(process.argv[2]||'http://127.0.0.1:5178/',{waitUntil:'networkidle'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForSelector('.bloom-hud',{timeout:90000});
  const pickup=await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);g.invincible=999;
    // Isolate ammo feedback from coins collected at the starting position.
    for(const coin of g.coins.coins)coin.collected=true;
    g.rewards=[];g.pendingRewards=[];
    for(const e of g.enemies){e.speed=0;e.cooldown=999;}
    const before=g.state.ammo.shotgun,mesh=g.combatProps.pickup('shotgun');
    mesh.position.copy(g.hero.root.position);mesh.position.y=.2;g.scene.add(mesh);g.pickups.push({mesh,type:'shotgun',age:0});
    g.frame(.016);g.renderer.render(g.scene,g.camera);
    return {gain:g.state.ammo.shotgun-before,reward:g.rewards[0],remaining:g.pickups.length};
  });
  assert.equal(pickup.gain,7);assert.equal(pickup.reward.amount,7);assert.equal(pickup.reward.caption,'CARTUCHOS');assert.equal(pickup.remaining,0);
  await page.waitForFunction(()=>document.querySelector('.bloom-rewards')?.textContent.includes('ESCOPETA'));
  // Pausing must preserve the animation, amount and pending feedback.
  await page.evaluate(()=>window.__neonBloomGame.pause());
  await page.waitForTimeout(2400);
  assert.equal(await page.evaluate(()=>window.__neonBloomGame.rewards[0]?.id),pickup.reward.id);
  assert.equal(await page.locator('.bloom-rewards .nk-score-reward-pop').evaluate(el=>getComputedStyle(el).animationPlayState),'paused');
  await page.evaluate(()=>window.__neonBloomGame.resume());
  await page.waitForFunction(()=>window.__neonBloomGame.rewards.length===0,{},{timeout:5000});

  const crate=await page.evaluate(()=>{
    const g=window.__neonBloomGame,before={...g.state.ammo};g.hero.root.position.set(-3.8,0,2.5);g.interact();
    g.frame(.016);g.renderer.render(g.scene,g.camera);
    return {shotgun:g.state.ammo.shotgun-before.shotgun,rockets:g.state.ammo.rocketLauncher-before.rocketLauncher,rewards:g.rewards};
  });
  assert.equal(crate.shotgun,10);assert.equal(crate.rockets,2);assert.deepEqual(crate.rewards.map(r=>r.amount),[10,2]);
  await page.waitForFunction(()=>document.querySelectorAll('.bloom-rewards .nk-score-reward').length===2);
  await page.waitForTimeout(450);
  const freeze=await page.addStyleTag({content:'.bloom-rewards .nk-score-reward-pop{animation-play-state:paused!important}'});
  const layouts=[];
  for(const [name,width,height] of [['desktop',1440,900],['landscape',844,390],['portrait',390,844]]){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>{const g=window.__neonBloomGame;g.resize();g.updateCamera(0,0);g.renderer.render(g.scene,g.camera);});
    await page.screenshot({path:`test-results/neonbloom-rewards/ammo-${name}.jpg`,type:'jpeg',quality:84});
    const layout=await page.evaluate(()=>{
      const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
      return {arms:rect(document.querySelector('.bloom-arms')),cards:[...document.querySelectorAll('.bloom-rewards .nk-score-reward-plate')].map(rect),buttons:[...document.querySelectorAll('.bloom-touch-actions button')].filter(el=>el.offsetWidth).map(rect)};
    });
    for(const card of layout.cards){
      assert.ok(card.y>=layout.arms.bottom,`${name}: reward overlaps arsenal`);
      assert.ok(card.x>=0&&card.right<=width&&card.bottom<=height,`${name}: reward outside viewport`);
      for(const button of layout.buttons)assert.ok(card.right<=button.x||card.x>=button.right||card.bottom<=button.y||card.y>=button.bottom,`${name}: reward covers touch action`);
    }
    layouts.push({name,...layout});
  }
  await freeze.evaluate(el=>el.remove());await page.setViewportSize({width:1440,height:900});
  await page.waitForTimeout(200);

  const kills=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.clearDynamic();g.step='inspection';g.comboKills=0;g.comboTimer=0;g.state.score=0;
    g.hero.root.position.set(0,0,13);g.hero.heading=0;
    const samples=[];
    for(const [i,kind] of ['andre','woman','fat'].entries()){
      g.spawnEnemy(kind,i,3,{x:(i-1)*2,z:8},false,0,true);const e=g.enemies.at(-1);
      g.spawnEffects.update(2.3);const before=g.state.score;g.hitEnemy(e,.1,0,1);
      if(g.state.score!==before)throw new Error('Nonlethal hit awarded points');
      g.hitEnemy(e,999,0,1);const after=g.state.score;g.hitEnemy(e,999,0,1);
      if(after!==g.state.score)throw new Error('Same death awarded twice');
      samples.push({kind,points:after-before});
    }
    g.frame(.016);g.renderer.render(g.scene,g.camera);
    return {samples,total:g.state.score,rewards:g.rewards,pending:g.pendingRewards};
  });
  assert.deepEqual(kills.samples.map(k=>k.points),[240,100,360]);assert.equal(kills.total,700);
  assert.equal(kills.rewards.length,2);assert.equal(kills.pending.length,1);
  assert.equal(kills.pending[0].amount,360);assert.match(kills.pending[0].caption,/COMBO \u00d72/);
  await page.waitForFunction(()=>document.querySelectorAll('.bloom-rewards .nk-score-reward').length===2);
  await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.resize();g.updateCamera(0,0);g.renderer.render(g.scene,g.camera);
    for(const el of document.querySelectorAll('.bloom-rewards .nk-score-reward-pop'))for(const a of el.getAnimations()){a.currentTime=900;a.pause();}
  });
  await page.screenshot({path:'test-results/neonbloom-rewards/points.jpg',type:'jpeg',quality:84});
  await page.evaluate(()=>{for(const el of document.querySelectorAll('.bloom-rewards .nk-score-reward-pop'))for(const a of el.getAnimations())a.play();});
  await page.waitForFunction(()=>window.__neonBloomGame.rewards.some(r=>r.label==='FAT ZOMBIE'),{},{timeout:5000});
  await page.waitForFunction(()=>window.__neonBloomGame.rewards.length===0,{},{timeout:5000});
  const boss=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.comboTimer=0;g.spawnEnemy('andre',0,1,{x:0,z:7},true,0,true);
    g.spawnEffects.update(2.3);const before=g.state.score;g.hitEnemy(g.enemies.at(-1),999,0,1);
    return {points:g.state.score-before,reward:g.rewards[0]};
  });
  assert.equal(boss.points,700);assert.equal(boss.reward.label,'EL ENCARGADO');assert.equal(boss.reward.amount,700);
  await page.evaluate(()=>window.__neonBloomGame.startStage(1));
  assert.equal(await page.evaluate(()=>window.__neonBloomGame.rewards.length+window.__neonBloomGame.pendingRewards.length),0);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({pickup,crate,kills,boss,layouts,errors},null,2));
}finally{await browser.close();}
