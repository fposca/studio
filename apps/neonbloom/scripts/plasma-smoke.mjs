import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const output='test-results/neonbloom-plasma';await mkdir(output,{recursive:true});
try{
 await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
 await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
 const model=await page.evaluate(()=>{
  const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);g.clearDynamic();g.step='inspection';g.invincible=999;
  for(const coin of g.coins.coins)coin.collected=true;g.coins.hide();g.economy.collect(100);g.pause();g.buyItem('laser');g.resume();
  g.hero.root.position.set(0,0,10);g.hero.heading=0;g.hero.root.rotation.y=0;g.setView('first');g.frame(.2);g.state.notice='';g.emit();g.renderer.render(g.scene,g.camera);
  window.tick=s=>{for(let t=0;t<s;t+=1/60)g.frame(Math.min(1/60,s-t));};
  window.target=(x,z)=>{g.spawnEnemy('andre',0,1,{x,z},false,0,false);const e=g.enemies.at(-1);e.spawning=false;e.hp=e.maxHp=100;e.speed=0;e.cooldown=e.throwCooldown=999;return e;};
  const root=g.weaponModel.models.laser;let batches=0,vertices=0;root.traverse(o=>{if(o.isMesh){batches++;vertices+=o.geometry.attributes.position.count;}});
  return{name:root.name,selected:g.state.weapon,batches,vertices,muzzle:g.weaponModel.style.muzzle,modelMuzzle:root.userData.muzzle};
 });
 assert.equal(model.selected,'laser');assert.ok(model.batches<=24&&model.vertices<130000);assert.deepEqual(model.muzzle,model.modelMuzzle);
 await page.screenshot({path:output+'/first-person.jpg',type:'jpeg',quality:92});
 const shot=await page.evaluate(()=>{
  const g=window.__neonBloomGame;const targets=[window.target(0,6),window.target(.75,2),window.target(0,-3),window.target(3,5)];g.spawnEffects.update(3);g.frame(0);
  const ammo=g.state.ammo.laser;g.cooldown=0;g.fire();
  const damage=targets.map(e=>100-e.hp),muzzle=g.hero.root.position.clone().fromArray(g.weaponModel.style.muzzle).applyMatrix4(g.weaponModel.body.matrixWorld);
  const aligned=muzzle.distanceTo(g.plasmaBeam.start)<.001;window.tick(.08);g.emit();g.renderer.render(g.scene,g.camera);
  return{damage,spent:ammo-g.state.ammo.laser,projectiles:g.projectiles.length,aligned,visible:g.plasmaBeam.root.visible,
    radius:g.plasmaBeam.radius,length:g.plasmaBeam.span.value,flash:g.weaponModel.flash.visible,cooling:g.weaponModel.models.laser.userData.discharge};
 });
 assert.deepEqual(shot.damage,[26,26,26,0]);assert.equal(shot.spent,1);assert.equal(shot.projectiles,0);assert.ok(shot.aligned&&shot.visible&&shot.radius>.5&&shot.length>15&&!shot.flash&&shot.cooling>.5);
 await page.screenshot({path:output+'/plasma-discharge.jpg',type:'jpeg',quality:94});
 const state=await page.evaluate(()=>{
  const g=window.__neonBloomGame,beam=g.plasmaBeam;g.pause();const life=beam.life;window.tick(.4);const frozen=beam.life===life;g.resume();
  g.selectWeapon('pistol');g.frame(.02);const swapped=!beam.root.visible;g.selectWeapon('laser');g.state.ammo.laser=0;g.cooldown=0;g.fire();const empty=beam.life===0;
  g.state.ammo.laser=2;g.frame(0);g.fire();g.fire();const cooled=g.state.ammo.laser===1;window.tick(.6);const finished=!beam.root.visible;
  return{frozen,swapped,empty,cooled,finished};
 });assert.deepEqual(state,{frozen:true,swapped:true,empty:true,cooled:true,finished:true});
 const wall=await page.evaluate(()=>{
  const g=window.__neonBloomGame;g.clearDynamic();g.step='inspection';g.invincible=999;g.hero.root.position.set(0,0,15);g.hero.heading=Math.PI;g.hero.root.rotation.y=Math.PI;
  g.lookPitch=0;g.gateOpen=false;g.state.ammo.laser=10;g.cooldown=0;g.setView('first');g.frame(0);const behind=window.target(0,22);g.spawnEffects.update(3);
  g.fire();g.renderer.render(g.scene,g.camera);return{behind:behind.hp,end:g.plasmaBeam.end.z,blocked:g.plasmaBeam.blocked};
 });assert.equal(wall.behind,100);assert.ok(wall.blocked&&Math.abs(wall.end-19)<.005);
 await page.screenshot({path:output+'/closed-shutter.jpg',type:'jpeg',quality:90});
 await page.evaluate(async()=>{const g=window.__neonBloomGame;g.clearDynamic();const{renderPlasmaPreview}=await import('/scripts/plasma-preview.js');renderPlasmaPreview(g);});
 await page.screenshot({path:output+'/model-detail.jpg',type:'jpeg',quality:94});
 const heroes=[];
 for(const hero of['original','fast','zombie','icecream']){
  const result=await page.evaluate(async hero=>{
   const g=window.__neonBloomGame;if(g.state.hero!==hero){g.returnToMenu();await g.loadGame(hero);}
   g.clearDynamic();g.step='inspection';g.invincible=999;g.economy.collect(100);g.pause();g.buyItem('laser');g.resume();g.selectWeapon('laser');
   g.hero.root.position.set(0,0,10);g.hero.heading=0;g.hero.root.rotation.y=0;g.lookPitch=-.12;g.orbitYaw=.7;g.setView('third');g.frame(.3);
   const enemy=window.target(0,5);g.spawnEffects.update(3);g.state.ammo.laser=10;g.cooldown=0;g.fire();const damage=100-enemy.hp;window.tick(.05);g.renderer.render(g.scene,g.camera);
   return{hero,damage,expected:26*g.heroProfile.stats.weaponPower/60,visible:g.weaponModel.models.laser.visible,beam:g.plasmaBeam.root.visible,hand:!!g.hero.hand};
  },hero);assert.ok(Math.abs(result.damage-result.expected)<.001&&result.visible&&result.beam&&result.hand);heroes.push(result);
  if(hero==='original')await page.screenshot({path:output+'/third-person-beam.jpg',type:'jpeg',quality:92});
 }
 await page.setViewportSize({width:844,height:390});
 await page.evaluate(()=>{const g=window.__neonBloomGame;g.clearDynamic();g.step='inspection';g.setView('first');g.lookPitch=0;g.frame(.2);g.cooldown=0;g.fire();g.frame(.05);g.renderer.render(g.scene,g.camera);});
 await page.screenshot({path:output+'/mobile.jpg',type:'jpeg',quality:90});
 const cleanup=await page.evaluate(()=>{
  const g=window.__neonBloomGame,w=g.weaponModel,beam=g.plasmaBeam,resources=w.resources.size,beamResources=beam.resources.size,geometry=beam.core.geometry;
  g.state.ammo.laser=40;for(let i=0;i<20;i++){g.cooldown=0;g.fire();g.frame(.06);}
  const stable=w.resources.size===resources&&beam.resources.size===beamResources&&beam.core.geometry===geometry;
  g.returnToMenu();const reset=!beam.root.visible&&beam.life===0;g.dispose();return{stable,reset,disposed:beam.resources.size===0&&!beam.root.parent};
 });assert.deepEqual(cleanup,{stable:true,reset:true,disposed:true});assert.deepEqual(errors,[]);
 console.log(JSON.stringify({model,shot,state,wall,heroes,cleanup,errors},null,2));
}catch(error){console.error('Browser errors:',errors);throw error;}finally{await browser.close();}
