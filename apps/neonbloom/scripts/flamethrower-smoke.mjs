import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await mkdir('test-results/neonbloom-flamethrower',{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
  const model=await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);g.clearDynamic();g.step='inspection';g.invincible=999;
    for(const c of g.coins.coins)c.collected=true;
    g.economy.collect(100);g.pause();g.buyItem('flamethrower');g.resume();
    g.state.damageFlash=0;g.hero.root.position.set(0,0,11);g.hero.heading=0;g.hero.root.rotation.y=0;
    g.setView('first');g.frame(.22);g.state.notice='';g.emit();g.renderer.render(g.scene,g.camera);
    window.tick=s=>{for(let t=0;t<s;t+=1/60)g.frame(Math.min(1/60,s-t));};
    return {type:g.weaponModel.type,ammo:g.state.ammo.flamethrower,
      gauge:!!g.weaponModel.models.flamethrower.getObjectByName('Pressure needle'),
      pilot:!!g.weaponModel.models.flamethrower.getObjectByName('Pilot / blue ignition flame')};
  });
  assert.deepEqual(model,{type:'flamethrower',ammo:70,gauge:true,pilot:true});
  await page.screenshot({path:'test-results/neonbloom-flamethrower/first-person-idle.jpg',type:'jpeg',quality:90});
  const firing=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.spawnEnemy('brute',0,1,{x:0,z:7.8},false,0,false);g.spawnEffects.update(2.3);
    const enemy=g.enemies.at(-1);enemy.speed=0;enemy.hp=enemy.maxHp=100;enemy.cooldown=999;
    g.cooldown=0;g.fire();const damage=100-enemy.hp;g.keys.add('KeyJ');window.tick(.8);g.keys.clear();
    const f=g.flameStream;g.renderer.render(g.scene,g.camera);
    const muzzle=g.weaponModel.root.position.clone().fromArray(g.weaponModel.style.muzzle).applyMatrix4(g.weaponModel.body.matrixWorld);
    return {damage,ammo:g.state.ammo.flamethrower,hot:f.hot.geometry.instanceCount,smoke:f.smoke.geometry.instanceCount,
      embers:f.embers.geometry.instanceCount,light:f.light.intensity,muzzleError:muzzle.distanceTo(f.muzzle),flash:g.weaponModel.flash.visible};
  });
  assert.ok(Math.abs(firing.damage-.58)<.001);assert.ok(firing.ammo<69);
  assert.ok(firing.hot>25&&firing.smoke>0&&firing.embers>0);assert.ok(firing.light>5);
  assert.ok(firing.muzzleError<.001);assert.equal(firing.flash,false);
  await page.screenshot({path:'test-results/neonbloom-flamethrower/first-person-fire.jpg',type:'jpeg',quality:90});
  const paused=await page.evaluate(()=>{
    const g=window.__neonBloomGame,f=g.flameStream;
    const before={time:f.time.value,hot:f.hot.geometry.instanceCount,remaining:f.remaining};g.pause();window.tick(.7);
    const after={time:f.time.value,hot:f.hot.geometry.instanceCount,remaining:f.remaining};g.resume();return {before,after};
  });
  assert.deepEqual(paused.before,paused.after);
  await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.setView('third');g.orbitDistance=5.7;g.orbitYaw=.72;g.lookPitch=-.12;
    g.keys.add('KeyJ');window.tick(.8);g.keys.clear();g.renderer.render(g.scene,g.camera);
  });
  await page.screenshot({path:'test-results/neonbloom-flamethrower/third-person-fire.jpg',type:'jpeg',quality:90});
  const lifetime=await page.evaluate(()=>{
    const g=window.__neonBloomGame,f=g.flameStream,layers=[f.hot,f.smoke,f.embers];
    const geometry=layers.map(l=>l.geometry.uuid),buffers=layers.map(l=>l.geometry.attributes.offset.array),resources=g.weaponModel.resources.size;
    g.state.ammo.flamethrower=400;g.keys.add('KeyJ');window.tick(10);g.keys.clear();
    const stable=layers.every((l,i)=>l.geometry.uuid===geometry[i]&&l.geometry.attributes.offset.array===buffers[i]);
    const bounded=layers.every(l=>l.geometry.instanceCount<=l.items.length);
    g.selectWeapon('pistol');window.tick(1.5);
    return {stable,bounded,resourcesStable:g.weaponModel.resources.size===resources,counts:layers.map(l=>l.geometry.instanceCount),light:f.light.intensity,remaining:f.remaining};
  });
  assert.deepEqual(lifetime,{stable:true,bounded:true,resourcesStable:true,counts:[0,0,0],light:0,remaining:0});
  const profiles=[];
  for(const id of ['fast','zombie','icecream']){
    profiles.push(await page.evaluate(async id=>{
      const g=window.__neonBloomGame;g.returnToMenu();await g.loadGame(id);g.clearDynamic();g.step='inspection';g.invincible=999;
      g.economy.collect(100);g.pause();g.buyItem('flamethrower');g.resume();g.hero.root.position.set(0,0,11);g.hero.heading=0;
      g.frame(.2);g.keys.add('KeyJ');window.tick(.4);g.keys.clear();g.renderer.render(g.scene,g.camera);
      const muzzle=g.weaponModel.root.position.clone().fromArray(g.weaponModel.style.muzzle).applyMatrix4(g.weaponModel.body.matrixWorld);
      return {id,hand:!!g.hero.hand,hot:g.flameStream.hot.geometry.instanceCount,muzzleError:muzzle.distanceTo(g.flameStream.muzzle)};
    },id));
  }
  for(const p of profiles){assert.ok(p.hand&&p.hot>0);assert.ok(p.muzzleError<.001,JSON.stringify(p));}
  await page.setViewportSize({width:844,height:390});
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.setView('first');g.resize();g.keys.add('KeyJ');window.tick(.6);g.keys.clear();g.renderer.render(g.scene,g.camera);});
  await page.screenshot({path:'test-results/neonbloom-flamethrower/mobile-fire.jpg',type:'jpeg',quality:88});
  const reset=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.clearDynamic();const f=g.flameStream;
    const counts=[f.hot,f.smoke,f.embers].map(l=>l.geometry.instanceCount),light=f.light.intensity;
    g.dispose();return {counts,light,removed:!f.root.parent};
  });
  assert.deepEqual(reset,{counts:[0,0,0],light:0,removed:true});assert.deepEqual(errors,[]);
  console.log(JSON.stringify({model,firing,paused,lifetime,profiles,reset,errors},null,2));
}finally{await browser.close();}
