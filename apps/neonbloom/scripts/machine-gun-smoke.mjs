import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const output='test-results/neonbloom-machine-gun';await mkdir(output,{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
  const model=await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);g.clearDynamic();g.step='inspection';g.invincible=999;
    for(const coin of g.coins.coins)coin.collected=true;g.coins.hide();g.economy.collect(100);g.pause();g.buyItem('machineGun');g.resume();
    g.hero.root.position.set(0,0,10);g.hero.heading=0;g.hero.root.rotation.y=0;g.setView('first');g.frame(.2);g.state.notice='';g.emit();g.renderer.render(g.scene,g.camera);
    window.tick=s=>{for(let t=0;t<s;t+=1/60)g.frame(Math.min(1/60,s-t));};
    const root=g.weaponModel.models.machineGun;let batches=0,vertices=0;
    root.traverse(o=>{if(o.isMesh){batches++;vertices+=o.geometry.attributes.position.count;}});
    return {selected:g.state.weapon,name:root.name,batches,vertices,muzzle:g.weaponModel.style.muzzle,modelMuzzle:root.userData.muzzle};
  });
  assert.equal(model.selected,'machineGun');assert.ok(model.batches<=34&&model.vertices<110000);assert.deepEqual(model.muzzle,model.modelMuzzle);
  await page.screenshot({path:output+'/first-person.jpg',type:'jpeg',quality:92});
  const firing=await page.evaluate(()=>{
    const g=window.__neonBloomGame,w=g.weaponModel,model=w.models.machineGun;g.cooldown=0;
    const ammo=g.state.ammo.machineGun;g.fire();const muzzle=w.root.position.clone().fromArray(w.style.muzzle).applyMatrix4(w.body.matrixWorld);
    const aligned=g.projectiles.every(p=>p.mesh.position.distanceTo(muzzle)<.001),bullets=g.projectiles.length;
    window.tick(.04);const bolt=model.getObjectByName('RAPTOR / cycling bolt'),belt=model.getObjectByName('RAPTOR / moving ammunition belt');
    g.renderer.render(g.scene,g.camera);
    return {bullets,spent:ammo-g.state.ammo.machineGun,aligned,bolt:bolt.position.z,belt:belt.position.x,
      casings:model.children.filter(o=>o.name.startsWith('RAPTOR / spent casing')&&o.visible).length};
  });
  assert.equal(firing.bullets,1);assert.equal(firing.spent,1);assert.equal(firing.aligned,true);assert.ok(firing.bolt>.035&&firing.belt>.003);assert.equal(firing.casings,1);
  await page.screenshot({path:output+'/firing.jpg',type:'jpeg',quality:92});
  const burst=await page.evaluate(()=>{
    const g=window.__neonBloomGame,w=g.weaponModel,m=w.models.machineGun;
    const resources=w.resources.size,ammo=g.state.ammo.machineGun;
    g.keys.add('KeyJ');window.tick(.5);g.keys.clear();
    const casings=m.children.filter(o=>o.name.startsWith('RAPTOR / spent casing')&&o.visible).length;
    const before=m.getObjectByName('RAPTOR / cycling bolt').position.z;
    g.pause();window.tick(.3);const frozen=before===m.getObjectByName('RAPTOR / cycling bolt').position.z;g.resume();
    window.tick(.5);return {shots:ammo-g.state.ammo.machineGun,casings,frozen,stable:resources===w.resources.size,
      stopped:m.getObjectByName('RAPTOR / cycling bolt').position.z===0&&m.children.filter(o=>o.name.startsWith('RAPTOR / spent casing')).every(o=>!o.visible)};
  });
  assert.ok(burst.shots>=4&&burst.casings>=2&&burst.casings<=4&&burst.frozen&&burst.stable&&burst.stopped);
  for(const side of[-1,1]){
    await page.evaluate(async side=>{const{renderMachineGunPreview}=await import('/scripts/machine-gun-preview.js');renderMachineGunPreview(window.__neonBloomGame,side);},side);
    await page.screenshot({path:output+(side<0?'/model-left.jpg':'/model-right.jpg'),type:'jpeg',quality:94});
  }
  const heroes=[];
  for(const hero of['original','fast','zombie','icecream']){
    const result=await page.evaluate(async hero=>{
      const g=window.__neonBloomGame;if(g.state.hero!==hero){g.returnToMenu();await g.loadGame(hero);}
      g.clearDynamic();g.step='inspection';g.invincible=999;g.economy.collect(100);g.pause();g.buyItem('machineGun');g.resume();
      g.hero.root.position.set(0,0,10);g.hero.heading=0;g.hero.root.rotation.y=0;g.setView('third');g.selectWeapon('machineGun');g.orbitYaw=.7;g.lookPitch=-.12;
      g.frame(.2);g.renderer.render(g.scene,g.camera);
      return {hero:g.state.hero,hand:!!g.hero.hand,visible:g.weaponModel.models.machineGun.visible,finite:g.weaponModel.root.position.toArray().every(Number.isFinite)};
    },hero);
    assert.ok(result.hand&&result.visible&&result.finite);heroes.push(result);
    if(hero==='original')await page.screenshot({path:output+'/third-person.jpg',type:'jpeg',quality:90});
  }
  await page.setViewportSize({width:844,height:390});
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.setView('first');g.frame(.2);g.renderer.render(g.scene,g.camera);});
  await page.screenshot({path:output+'/mobile.jpg',type:'jpeg',quality:90});
  const cleanup=await page.evaluate(()=>{
    const g=window.__neonBloomGame,w=g.weaponModel,resources=w.resources.size;
    for(let i=0;i<40;i++){w.shoot();w.update(.035);w.update(.065);}
    const stable=w.resources.size===resources;w.setType('pistol');const hidden=!w.models.machineGun.visible;
    const cleared=w.models.machineGun.children.filter(o=>o.name.startsWith('RAPTOR / spent casing')).every(o=>!o.visible);
    g.dispose();return{stable,hidden,cleared,disposed:w.resources.size===0};
  });
  assert.deepEqual(cleanup,{stable:true,hidden:true,cleared:true,disposed:true});assert.deepEqual(errors,[]);
  console.log(JSON.stringify({model,firing,burst,heroes,cleanup,errors},null,2));
}finally{await browser.close();}
