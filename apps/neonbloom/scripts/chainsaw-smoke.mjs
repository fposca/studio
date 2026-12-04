import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await mkdir('test-results/neonbloom-chainsaw',{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
  const idle=await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);g.clearDynamic();g.step='inspection';g.invincible=999;
    for(const coin of g.coins.coins)coin.collected=true;
    g.economy.collect(100);g.pause();g.buyItem('chainsaw');g.resume();
    g.hero.root.position.set(0,0,10);g.hero.heading=0;g.hero.root.rotation.y=0;g.state.damageFlash=0;
    g.setView('first');g.frame(.3);g.state.notice='';g.emit();g.renderer.render(g.scene,g.camera);
    window.tick=s=>{for(let t=0;t<s;t+=1/60)g.frame(Math.min(1/60,s-t));};
    const model=g.weaponModel.models.chainsaw,links=model.getObjectByName('CUT-13 / moving chain links');
    window.chain=links;window.chainBefore=Array.from(links.instanceMatrix.array);
    return {selected:g.state.weapon,speed:model.userData.chainSpeed,links:links.count,batches:model.children.length};
  });
  assert.equal(idle.selected,'chainsaw');assert.equal(idle.speed,0);assert.equal(idle.links,112);assert.ok(idle.batches<=14);
  await page.screenshot({path:'test-results/neonbloom-chainsaw/first-person.jpg',type:'jpeg',quality:90});
  const attack=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.spawnEnemy('brute',0,1,{x:0,z:8},false,0,false);g.spawnEffects.update(2.3);
    const target=g.enemies.at(-1);target.speed=0;target.cooldown=999;target.hp=target.maxHp=100;
    g.cooldown=0;g.fire();const damage=100-target.hp;
    g.keys.add('KeyJ');window.tick(.65);g.keys.clear();g.renderer.render(g.scene,g.camera);
    return {damage,moving:window.chainBefore.some((v,i)=>v!==window.chain.instanceMatrix.array[i]),
      speed:g.weaponModel.models.chainsaw.userData.chainSpeed,flash:g.weaponModel.flash.visible};
  });
  assert.equal(attack.damage,1.5);assert.equal(attack.moving,true);assert.ok(attack.speed>3);assert.equal(attack.flash,false);
  await page.screenshot({path:'test-results/neonbloom-chainsaw/cutting.jpg',type:'jpeg',quality:90});
  const pause=await page.evaluate(()=>{
    const g=window.__neonBloomGame,before=Array.from(window.chain.instanceMatrix.array);
    g.pause();window.tick(1);const same=before.every((v,i)=>v===window.chain.instanceMatrix.array[i]);g.resume();return same;
  });
  assert.equal(pause,true);
  const stopped=await page.evaluate(()=>{
    const g=window.__neonBloomGame;window.tick(2.3);
    const speed=g.weaponModel.models.chainsaw.userData.chainSpeed;
    g.selectWeapon('pistol');g.frame(.1);const hidden=!g.weaponModel.models.chainsaw.visible;
    g.selectWeapon('chainsaw');g.frame(.3);g.setView('third');g.orbitDistance=4.4;g.orbitYaw=.9;g.lookPitch=-.1;
    g.keys.add('KeyJ');window.tick(.35);g.keys.clear();g.renderer.render(g.scene,g.camera);
    return {speed,hidden};
  });
  assert.deepEqual(stopped,{speed:0,hidden:true});
  await page.screenshot({path:'test-results/neonbloom-chainsaw/third-person.jpg',type:'jpeg',quality:90});
  const stable=await page.evaluate(()=>{
    const g=window.__neonBloomGame,chain=window.chain,buffer=chain.instanceMatrix.array,resources=g.weaponModel.resources.size;
    const geometry=chain.geometry.uuid;g.keys.add('KeyJ');window.tick(5);g.keys.clear();
    const fixed=buffer===chain.instanceMatrix.array&&geometry===chain.geometry.uuid&&resources===g.weaponModel.resources.size;
    // A separate lit product view makes both the blade and housing easy to inspect.
    g.clearDynamic();g.hero.orientation.visible=false;g.weaponModel.root.visible=false;
    return fixed;
  });
  assert.equal(stable,true);
  // Display the actual game model in a temporary product scene, without editing the asset.
  await page.evaluate(async()=>{
    const {renderChainsawPreview}=await import('/scripts/chainsaw-preview.js');
    renderChainsawPreview(window.__neonBloomGame);
  });
  await page.screenshot({path:'test-results/neonbloom-chainsaw/model-detail.jpg',type:'jpeg',quality:94});
  const profiles=[];
  for(const id of ['fast','zombie','icecream'])profiles.push(await page.evaluate(async id=>{
    const g=window.__neonBloomGame;g.returnToMenu();await g.loadGame(id);g.clearDynamic();g.step='inspection';g.invincible=999;
    g.economy.collect(100);g.pause();g.buyItem('chainsaw');g.resume();g.hero.root.position.set(0,0,10);g.frame(.3);
    g.keys.add('KeyJ');window.tick(.3);g.keys.clear();g.renderer.render(g.scene,g.camera);
    return {id,hand:!!g.hero.hand,speed:g.weaponModel.models.chainsaw.userData.chainSpeed,visible:g.weaponModel.models.chainsaw.visible};
  },id));
  assert.ok(profiles.every(p=>p.hand&&p.visible&&p.speed>3));
  await page.setViewportSize({width:844,height:390});
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.setView('first');g.resize();g.frame(.3);g.renderer.render(g.scene,g.camera);});
  await page.screenshot({path:'test-results/neonbloom-chainsaw/mobile.jpg',type:'jpeg',quality:88});
  await page.evaluate(()=>window.__neonBloomGame.dispose());
  assert.deepEqual(errors,[]);console.log(JSON.stringify({idle,attack,pause,stopped,stable,profiles,errors},null,2));
}finally{await browser.close();}
