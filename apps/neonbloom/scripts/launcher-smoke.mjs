import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const output='test-results/neonbloom-launcher';await mkdir(output,{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
  const model=await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);g.clearDynamic();g.step='inspection';g.invincible=999;for(const coin of g.coins.coins)coin.collected=true;g.coins.hide();
    g.hero.root.position.set(0,0,10);g.hero.heading=0;g.hero.root.rotation.y=0;g.setView('first');g.selectWeapon('rocketLauncher');
    g.frame(.2);g.state.notice='';g.emit();g.renderer.render(g.scene,g.camera);
    const root=g.weaponModel.models.rocketLauncher;let batches=0,vertices=0;
    root.traverse(o=>{if(o.isMesh){batches++;vertices+=o.geometry.attributes.position.count;}});
    return {name:root.name,batches,vertices,muzzle:g.weaponModel.style.muzzle,modelMuzzle:root.userData.muzzle};
  });
  assert.ok(model.batches<=24);assert.ok(model.vertices<80000);assert.deepEqual(model.muzzle,model.modelMuzzle);
  await page.screenshot({path:output+'/first-person.jpg',type:'jpeg',quality:90});
  const firing=await page.evaluate(()=>{
    const g=window.__neonBloomGame,w=g.weaponModel;g.cooldown=0;const ammo=g.state.ammo.rocketLauncher;g.fire();
    const muzzle=w.root.position.clone().fromArray(w.style.muzzle).applyMatrix4(w.body.matrixWorld);
    const aligned=g.projectiles.every(p=>p.mesh.position.distanceTo(muzzle)<.001),rounds=g.projectiles.length;
    g.frame(.06);g.renderer.render(g.scene,g.camera);
    return {rounds,aligned,spent:ammo-g.state.ammo.rocketLauncher,trigger:w.models.rocketLauncher.getObjectByName('KRAKEN / launch trigger').rotation.x,casing:w.casing.visible};
  });
  assert.equal(firing.rounds,1);assert.equal(firing.aligned,true);assert.equal(firing.spent,1);assert.ok(firing.trigger<0);assert.equal(firing.casing,false);
  await page.screenshot({path:output+'/launch.jpg',type:'jpeg',quality:90});
  const cycle=await page.evaluate(()=>{
    const g=window.__neonBloomGame,w=g.weaponModel,t=w.models.rocketLauncher.getObjectByName('KRAKEN / launch trigger');
    g.pause();const before=t.rotation.x;g.frame(.4);const frozen=t.rotation.x===before;g.resume();g.frame(.45);
    return {frozen,trigger:Math.abs(t.rotation.x),casing:w.casing.visible};
  });assert.deepEqual(cycle,{frozen:true,trigger:0,casing:false});
  for(const side of[-1,1]){
    await page.evaluate(async side=>{const {renderLauncherPreview}=await import('/scripts/launcher-preview.js');renderLauncherPreview(window.__neonBloomGame,side);},side);
    await page.screenshot({path:output+(side<0?'/model-left.jpg':'/model-right.jpg'),type:'jpeg',quality:90});
  }
  const heroes=[];
  for(const hero of ['original','fast','zombie','icecream']){
    const result=await page.evaluate(async hero=>{
      const g=window.__neonBloomGame;
      if(g.state.hero!==hero){g.returnToMenu();await g.loadGame(hero);}
      g.clearDynamic();g.step='inspection';g.invincible=999;g.hero.root.position.set(0,0,10);g.hero.heading=0;g.hero.root.rotation.y=0;
      g.setView('third');g.selectWeapon('rocketLauncher');g.orbitYaw=.7;g.lookPitch=-.12;g.frame(.2);g.renderer.render(g.scene,g.camera);
      return {hero:g.state.hero,hand:!!g.hero.hand,launcher:g.weaponModel.models.rocketLauncher.visible,finite:g.weaponModel.root.position.toArray().every(Number.isFinite)};
    },hero);
    assert.equal(result.hero,hero);assert.ok(result.hand&&result.launcher&&result.finite);heroes.push(result);
    if(hero==='original')await page.screenshot({path:output+'/third-person.jpg',type:'jpeg',quality:90});
  }
  await page.setViewportSize({width:844,height:390});
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.setView('first');g.frame(.2);g.renderer.render(g.scene,g.camera);});
  await page.screenshot({path:output+'/mobile.jpg',type:'jpeg',quality:88});
  const stability=await page.evaluate(()=>{
    const g=window.__neonBloomGame,w=g.weaponModel,resources=w.resources.size;
    for(let i=0;i<15;i++){w.shoot();for(let t=0;t<.8;t+=.04)w.update(.04);}
    const stable=w.resources.size===resources;w.shoot();w.update(.03);w.setType('shotgun');
    const hidden=!w.models.rocketLauncher.visible,reset=w.models.rocketLauncher.getObjectByName('KRAKEN / launch trigger').rotation.x===0;g.dispose();return {stable,hidden,reset,disposed:w.resources.size===0};
  });assert.deepEqual(stability,{stable:true,hidden:true,reset:true,disposed:true});assert.deepEqual(errors,[]);
  console.log(JSON.stringify({model,firing,cycle,heroes,stability}));
}finally{await browser.close();}
