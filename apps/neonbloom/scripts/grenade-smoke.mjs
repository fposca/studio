import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const output='test-results/neonbloom-grenade';await mkdir(output,{recursive:true});
try{
 await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
 await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
 const model=await page.evaluate(()=>{
  const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);g.clearDynamic();g.step='inspection';g.invincible=999;
  for(const c of g.coins.coins)c.collected=true;g.coins.hide();for(const b of g.room.barrels.values())b.spent=true;
  g.economy.collect(100);g.pause();g.buyItem('grenade');g.resume();g.hero.root.position.set(0,0,10);g.hero.heading=0;g.hero.root.rotation.y=0;
  g.setView('first');g.frame(.3);g.state.notice='';g.emit();g.renderer.render(g.scene,g.camera);
  window.tick=s=>{for(let t=0;t<s-1e-8;t+=1/60)g.frame(Math.min(1/60,s-t));};
  window.target=(x,z)=>{g.spawnEnemy('andre',0,1,{x,z},false,0,false);const e=g.enemies.at(-1);e.spawning=false;e.hp=e.maxHp=100;e.speed=0;e.cooldown=e.throwCooldown=999;return e;};
  const m=g.weaponModel.models.grenade;let batches=0,vertices=0;m.traverse(o=>{if(o.isMesh){batches++;vertices+=o.geometry.attributes.position.count;}});
  return{batches,vertices,ring:m.getObjectByName('N-G4 / steel pull-ring').visible,lever:m.getObjectByName('N-G4 / safety lever').visible,selected:g.state.weapon};
 });assert.ok(model.batches<18&&model.vertices<65000&&model.ring&&model.lever&&model.selected==='grenade',JSON.stringify(model));
 await page.screenshot({path:output+'/first-person.jpg',type:'jpeg',quality:92});
 await page.evaluate(async()=>{const{renderGrenadePreview}=await import('/scripts/grenade-preview.js');renderGrenadePreview(window.__neonBloomGame);});
 await page.screenshot({path:output+'/model-detail.jpg',type:'jpeg',quality:94});
 const thrown=await page.evaluate(()=>{
  const g=window.__neonBloomGame;g.frame(0);const ammo=g.state.ammo.grenade;g.fire();const p=g.projectiles[0];window.tick(.2);
  const result={spent:ammo-g.state.ammo.grenade,arc:p.y,spin:p.mesh.userData.model.rotation.x,trails:p.mesh.userData.trails.children.length,flash:g.weaponModel.flash.visible,
   heldHidden:!g.weaponModel.models.grenade.visible,pin:p.mesh.userData.model.getObjectByName('N-G4 / steel pull-ring').visible,damage:p.damage,aoe:p.aoe};
  window.tick(.95);const fx=g.ballistics.grenadeBlast;result.detonated=g.projectiles.length===0;result.fire=fx.fire.items.filter(p=>p.life>0).length;result.fragments=fx.fragments.count;
  result.rearmed=g.weaponModel.models.grenade.visible;g.weaponModel.root.visible=false;g.camera.position.set(3.8,2.6,3.7);g.camera.lookAt(0,1,-1.6);g.renderer.render(g.scene,g.camera);return result;
 });assert.equal(thrown.spent,1);assert.ok(thrown.arc>1.6&&thrown.spin>1&&thrown.trails===0&&!thrown.flash&&thrown.heldHidden&&!thrown.pin);
 assert.equal(thrown.damage,14);assert.equal(thrown.aoe,5.2);assert.ok(thrown.detonated&&thrown.rearmed&&thrown.fire>=12&&thrown.fragments===16,JSON.stringify(thrown));
 await page.screenshot({path:output+'/fireball.jpg',type:'jpeg',quality:94});
 const paused=await page.evaluate(()=>{const g=window.__neonBloomGame,fx=g.ballistics.grenadeBlast;g.pause();const before=JSON.stringify([fx.fire.items,fx.smoke.items,fx.bits]);window.tick(.4);const frozen=before===JSON.stringify([fx.fire.items,fx.smoke.items,fx.bits]);g.resume();window.tick(.65);g.camera.position.set(3.8,2.6,3.7);g.camera.lookAt(0,1,-1.6);g.renderer.render(g.scene,g.camera);return frozen;});assert.ok(paused);
 await page.screenshot({path:output+'/smoke-debris.jpg',type:'jpeg',quality:92});
 const area=await page.evaluate(()=>{
  const g=window.__neonBloomGame;g.clearDynamic();g.step='inspection';g.weaponModel.root.visible=true;
  const targets=[window.target(0,4),window.target(2.5,4),window.target(5,4),window.target(6,4)];g.spawnEffects.update(3);
  g.blast(0,4,5.2,14,null,1.1,'grenade');return targets.map(e=>100-e.hp);
 });assert.equal(area[0],14);assert.ok(area[1]>10&&area[2]>7);assert.equal(area[3],0);
 const impact=await page.evaluate(()=>{
  const g=window.__neonBloomGame;g.clearDynamic();g.step='inspection';g.invincible=999;g.hero.root.position.set(0,0,10);g.hero.heading=0;g.hero.root.rotation.y=0;g.lookPitch=0;g.setView('first');g.frame(.2);
  const direct=window.target(0,6),near=window.target(3,6);g.spawnEffects.update(3);g.cooldown=0;g.fire();window.tick(.55);
  return{direct:100-direct.hp,near:100-near.hp,remaining:g.projectiles.length,blasts:g.ballistics.grenadeBlast.blasts.filter(b=>b.life>0).length};
 });assert.equal(impact.direct,14);assert.ok(impact.near>8&&impact.remaining===0&&impact.blasts===1,JSON.stringify(impact));
 const shutter=await page.evaluate(()=>{
  const g=window.__neonBloomGame;g.clearDynamic();g.step='inspection';g.gateOpen=false;const behind=window.target(0,21),front=window.target(0,16);g.spawnEffects.update(3);
  g.blast(0,17,5.2,14,null,1.1,'grenade');return{behind:behind.hp,front:front.hp};
 });assert.equal(shutter.behind,100);assert.ok(shutter.front<90);
 const wallImpact=await page.evaluate(()=>{
  const g=window.__neonBloomGame;g.clearDynamic();g.step='inspection';g.gateOpen=false;g.invincible=999;
  g.hero.root.position.set(0,0,15);g.hero.heading=Math.PI;g.hero.root.rotation.y=Math.PI;g.lookPitch=0;g.setView('first');g.frame(.1);
  const front=window.target(1.6,17.2),behind=window.target(0,21);behind.wave=1;behind.awake=false;g.spawnEffects.update(3);g.state.ammo.grenade=3;g.cooldown=0;g.fire();window.tick(.5);
  return{front:front.hp,behind:behind.hp,explosionZ:g.ballistics.grenadeBlast.blasts.find(b=>b.life>0)?.wave.position.z};
 });assert.ok(wallImpact.front<90&&wallImpact.behind===100&&wallImpact.explosionZ<19,JSON.stringify(wallImpact));
 await page.evaluate(()=>{const g=window.__neonBloomGame;g.clearDynamic();g.step='inspection';g.setView('third');g.frame(.3);g.renderer.render(g.scene,g.camera);});
 await page.screenshot({path:output+'/third-person.jpg',type:'jpeg',quality:90});
 const cleanup=await page.evaluate(()=>{
  const g=window.__neonBloomGame,fx=g.ballistics.grenadeBlast,count=fx.resources.size,geometry=fx.fragments.geometry;
  for(let i=0;i<20;i++){fx.explode(0,.4,0,5.2);fx.update(.05);}const stable=fx.resources.size===count&&fx.fragments.geometry===geometry;
  fx.update(4);const cleared=!fx.fire.mesh.visible&&!fx.smoke.mesh.visible&&!fx.fragments.visible&&fx.blasts.every(b=>!b.wave.visible&&!b.mark.visible)&&fx.lights.every(f=>f.light.intensity===0);
  fx.explode(0,.4,0,5.2);g.returnToMenu();const reset=fx.bits.every(p=>p.life===0)&&fx.blasts.every(b=>b.life===0);g.dispose();
  return{stable,cleared,reset,disposed:fx.resources.size===0&&!fx.root.parent};
 });assert.deepEqual(cleanup,{stable:true,cleared:true,reset:true,disposed:true});assert.deepEqual(errors,[]);
 console.log(JSON.stringify({model,thrown,paused,area,impact,shutter,wallImpact,cleanup,errors},null,2));
}catch(error){console.error('Browser errors:',errors);throw error;}finally{await browser.close();}
