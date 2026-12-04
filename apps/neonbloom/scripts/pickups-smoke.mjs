import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const dir='test-results/neonbloom-pickups';await mkdir(dir,{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
  const coinArt=await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);g.clearDynamic();g.step='inspection';g.invincible=999;
    g.hero.root.position.set(0,0,13);g.hero.heading=0;g.hero.root.rotation.y=0;
    g.coins.coins.forEach((c,i)=>{c.collected=i>0;});Object.assign(g.coins.coins[0],{x:0,z:9});g.coins.update(.17);
    g.camera.position.set(1.05,1.65,10.9);g.camera.lookAt(0,1.05,9);g.renderer.render(g.scene,g.camera);
    const matrix=g.coins.body.instanceMatrix.array;
    return {size:Math.hypot(matrix[0],matrix[1],matrix[2]),details:g.coins.reliefGeometry.attributes.position.count,coinDraws:g.coins.root.children.length};
  });
  assert.ok(Math.abs(coinArt.size-.5)<.001);assert.ok(coinArt.details>300);assert.equal(coinArt.coinDraws,4);
  await page.screenshot({path:dir+'/coin-detail.jpg',type:'jpeg',quality:88});
  const coin=await page.evaluate(()=>{
    const g=window.__neonBloomGame,balance=g.economy.balance,score=g.state.score;
    g.hero.root.position.set(0,0,9);g.frame(.22);g.camera.position.set(2,2.5,12.2);g.camera.lookAt(0,1,9);g.renderer.render(g.scene,g.camera);
    return {balance:g.economy.balance-balance,score:g.state.score-score,active:g.pickupEffects.particles.filter(p=>p.life>0).length,kind:g.pickupEffects.particles.find(p=>p.life>0)?.kind,oldEffects:g.effects.length,reward:g.rewards[0]?.kind};
  });
  assert.equal(coin.balance,1);assert.equal(coin.score,100);assert.ok(coin.active>10);assert.equal(coin.kind,'coin');assert.equal(coin.oldEffects,0);assert.equal(coin.reward,'coin');
  await page.screenshot({path:dir+'/collect-coin.jpg',type:'jpeg',quality:88});
  const supplies=[];
  for(const type of ['shotgun','rocketLauncher','health']){
    const result=await page.evaluate(type=>{
      const g=window.__neonBloomGame;g.clearDynamic();g.step='inspection';g.state.hp=50;g.hero.root.position.set(0,0,13);
      const before=type==='health'?g.state.hp:g.state.ammo[type],mesh=g.combatProps.pickup(type);
      mesh.position.set(0,.2,13);g.scene.add(mesh);g.pickups.push({mesh,type,age:0});g.frame(.22);
      g.camera.position.set(2.6,2.5,15.7);g.camera.lookAt(0,.8,13);g.renderer.render(g.scene,g.camera);
      return {type,gain:(type==='health'?g.state.hp:g.state.ammo[type])-before,kind:g.pickupEffects.particles.find(p=>p.life>0)?.kind,
        glyph:g.pickupEffects.marks.some(p=>p.life>0&&p.shape===(type==='health'?1:2)),remaining:g.pickups.length,reward:g.rewards[0]?.amount,oldEffects:g.effects.length};
    },type);
    assert.equal(result.gain,{shotgun:7,rocketLauncher:2,health:25}[type]);assert.equal(result.reward,result.gain);assert.equal(result.kind,type==='health'?'health':'ammo');assert.equal(result.glyph,true);assert.equal(result.remaining,0);assert.equal(result.oldEffects,0);supplies.push(result);
    await page.screenshot({path:dir+'/collect-'+type+'.jpg',type:'jpeg',quality:88});
  }
  const crates=await page.evaluate(()=>{
    const g=window.__neonBloomGame,result=[];
    for(const [kind,x,z] of [['ammo',-3.8,2.5],['health',3.8,12]]){
      g.pickupEffects.reset();g.state.hp=50;g.hero.root.position.set(x,0,z);g.interact();
      result.push({kind,shown:g.pickupEffects.particles.find(p=>p.life>0)?.kind});
    }return result;
  });assert.ok(crates.every(c=>c.kind===c.shown));
  const lifecycle=await page.evaluate(()=>{
    const g=window.__neonBloomGame,fx=g.pickupEffects;g.pause();const life=fx.particles.find(p=>p.life>0)?.life;g.frame(.4);
    const paused=fx.particles.find(p=>p.life>0)?.life===life;g.resume();
    const geometries=[fx.trails.geometry,fx.symbols.geometry],materials=[fx.trails.material,fx.symbols.material];
    for(let i=0;i<60;i++){fx.collect({x:0,y:1,z:13},['coin','ammo','health'][i%3],i%2===0);fx.update(.016);}
    const finite=fx.particles.every(p=>p.life<=0||Number.isFinite(p.x+p.y+p.z));
    const stable=geometries[0]===fx.trails.geometry&&geometries[1]===fx.symbols.geometry&&materials[0]===fx.trails.material&&materials[1]===fx.symbols.material;
    fx.update(2);const expired=!fx.trails.visible&&!fx.symbols.visible;
    fx.collect({x:0,y:1,z:13},'health');g.returnToMenu();const reset=fx.particles.every(p=>p.life===0)&&!fx.symbols.visible;
    g.dispose();return {paused,finite,stable,expired,reset,disposed:!fx.trails.parent&&!fx.symbols.parent&&!g.coins.root.parent};
  });
  assert.ok(Object.values(lifecycle).every(Boolean),JSON.stringify(lifecycle));assert.deepEqual(errors,[]);
  console.log(JSON.stringify({result:'ok',coinArt,coin,supplies,crates,lifecycle}));
}finally{await browser.close();}
