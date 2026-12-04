import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const output='test-results/neonbloom-shotgun';await mkdir(output,{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
  const model=await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);g.clearDynamic();g.step='inspection';g.invincible=999;for(const coin of g.coins.coins)coin.collected=true;g.coins.hide();
    g.hero.root.position.set(0,0,10);g.hero.heading=0;g.hero.root.rotation.y=0;g.setView('first');g.selectWeapon('shotgun');
    g.frame(.2);g.state.notice='';g.emit();g.renderer.render(g.scene,g.camera);
    const root=g.weaponModel.models.shotgun;let batches=0,vertices=0;
    root.traverse(o=>{if(o.isMesh){batches++;vertices+=o.geometry.attributes.position.count;}});
    return {name:root.name,batches,vertices,muzzle:g.weaponModel.style.muzzle,modelMuzzle:root.userData.muzzle};
  });
  assert.ok(model.name.startsWith('BREACH-12'));assert.ok(model.batches<=24);assert.ok(model.vertices<70000);assert.deepEqual(model.muzzle,model.modelMuzzle);
  await page.screenshot({path:output+'/first-person.jpg',type:'jpeg',quality:90});
  const upgrade=await page.evaluate(()=>{
    const g=window.__neonBloomGame,m=g.weaponModel.models.shotgun;
    const standard=!!m.getObjectByName('BREACH / standard stock and grip');
    g.pause();const rejected=g.buyItem('shotgunPower');
    const unchanged=!m.userData.reinforced;g.economy.collect(100);const bought=g.buyItem('shotgunPower');g.resume();
    let batches=0,vertices=0;m.traverse(o=>{if(o.isMesh){batches++;vertices+=o.geometry.attributes.position.count;}});
    const furniture=m.getObjectByName('BREACH / reinforced tactical stock and grip'),resources=g.weaponModel.resources.size;
    g.weaponModel.setUpgrades(g.economy.upgrades.original);
    const cached=resources===g.weaponModel.resources.size&&furniture===m.getObjectByName('BREACH / reinforced tactical stock and grip');
    g.frame(.2);g.renderer.render(g.scene,g.camera);
    return {standard,rejected:!rejected.ok,unchanged,bought:bought.ok,reinforced:m.userData.reinforced,
      oldRemoved:!m.getObjectByName('BREACH / standard stock and grip'),cached,batches,vertices};
  });
  assert.ok(upgrade.standard&&upgrade.rejected&&upgrade.unchanged&&upgrade.bought&&upgrade.reinforced&&upgrade.oldRemoved&&upgrade.cached);
  assert.ok(upgrade.batches<=30&&upgrade.vertices<100000);
  await page.screenshot({path:output+'/reinforced-first-person.jpg',type:'jpeg',quality:92});
  const firing=await page.evaluate(()=>{
    const g=window.__neonBloomGame,w=g.weaponModel,model=w.models.shotgun;g.cooldown=0;
    const ammo=g.state.ammo.shotgun;g.fire();
    const muzzle=w.root.position.clone().fromArray(w.style.muzzle).applyMatrix4(w.body.matrixWorld);
    const aligned=g.projectiles.every(p=>p.mesh.position.distanceTo(muzzle)<.001),pellets=g.projectiles.length;
    g.frame(.3);const pump=model.getObjectByName('BREACH / ribbed sliding fore-end'),bolt=model.getObjectByName('BREACH / moving chamber bolt'),shell=model.getObjectByName('BREACH / ejected spent shell');
    g.renderer.render(g.scene,g.camera);
    return {pellets,spent:ammo-g.state.ammo.shotgun,aligned,pump:pump.position.z,bolt:bolt.position.z,shell:shell.visible};
  });
  assert.equal(firing.pellets,7);assert.equal(firing.spent,1);assert.equal(firing.aligned,true);assert.ok(firing.pump>.09&&firing.bolt>.05);assert.equal(firing.shell,true);
  await page.screenshot({path:output+'/pump-and-ejection.jpg',type:'jpeg',quality:90});
  const cycle=await page.evaluate(()=>{
    const g=window.__neonBloomGame,w=g.weaponModel,m=w.models.shotgun,pump=m.getObjectByName('BREACH / ribbed sliding fore-end');
    g.pause();const before=pump.position.z;g.frame(.4);const frozen=pump.position.z===before;g.resume();g.frame(.45);
    return {frozen,pump:pump.position.z,shell:m.getObjectByName('BREACH / ejected spent shell').visible};
  });assert.deepEqual(cycle,{frozen:true,pump:0,shell:false});
  await page.evaluate(async()=>{const {renderShotgunPreview}=await import('/scripts/shotgun-preview.js');renderShotgunPreview(window.__neonBloomGame);});
  await page.screenshot({path:output+'/model-detail.jpg',type:'jpeg',quality:90});
  const heroes=[];
  for(const hero of ['original','fast','zombie','icecream']){
    const result=await page.evaluate(async hero=>{
      const g=window.__neonBloomGame;
      if(g.state.hero!==hero){g.returnToMenu();await g.loadGame(hero);}
      g.clearDynamic();g.step='inspection';g.invincible=999;g.hero.root.position.set(0,0,10);g.hero.heading=0;g.hero.root.rotation.y=0;
      const before=g.weaponModel.models.shotgun.userData.reinforced;
      if(hero!=='original'){g.economy.collect(100);g.pause();g.buyItem('shotgunPower');g.resume();}
      const upgraded=g.weaponModel.models.shotgun.userData.reinforced;
      g.setView('third');g.selectWeapon('shotgun');g.orbitYaw=.7;g.lookPitch=-.12;g.frame(.2);g.renderer.render(g.scene,g.camera);
      return {hero:g.state.hero,before,upgraded,hand:!!g.hero.hand,shotgun:g.weaponModel.models.shotgun.visible,finite:g.weaponModel.root.position.toArray().every(Number.isFinite)};
    },hero);
    assert.equal(result.before,hero==='original');assert.equal(result.upgraded,true);
    assert.equal(result.hero,hero);assert.ok(result.hand&&result.shotgun&&result.finite);heroes.push(result);
    if(hero==='original')await page.screenshot({path:output+'/third-person.jpg',type:'jpeg',quality:90});
  }
  await page.setViewportSize({width:844,height:390});
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.setView('first');g.frame(.2);g.renderer.render(g.scene,g.camera);});
  await page.screenshot({path:output+'/mobile.jpg',type:'jpeg',quality:88});
  const persisted=await page.evaluate(async()=>{
    const g=window.__neonBloomGame;g.returnToMenu();
    const {NeonBloomEconomy}=await import('/NeonBloomEconomy.js');g.economy=new NeonBloomEconomy();
    await g.loadGame('original');g.clearDynamic();g.step='inspection';g.invincible=999;g.setView('first');g.selectWeapon('shotgun');g.frame(.2);
    return {saved:g.economy.upgrades.original.shotgunPower,equipped:g.weaponModel.models.shotgun.userData.reinforced};
  });assert.deepEqual(persisted,{saved:true,equipped:true});
  const stability=await page.evaluate(()=>{
    const g=window.__neonBloomGame,w=g.weaponModel,resources=w.resources.size;
    for(let i=0;i<15;i++){w.shoot();for(let t=0;t<.8;t+=.04)w.update(.04);}
    const stable=w.resources.size===resources;w.setType('pistol');
    const hidden=!w.models.shotgun.visible;g.dispose();return {stable,hidden,disposed:w.resources.size===0};
  });assert.deepEqual(stability,{stable:true,hidden:true,disposed:true});assert.deepEqual(errors,[]);
  console.log(JSON.stringify({model,upgrade,firing,cycle,heroes,persisted,stability}));
}finally{await browser.close();}
