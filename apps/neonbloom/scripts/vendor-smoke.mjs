import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
await mkdir('test-results/neonbloom-vendor',{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
  await page.evaluate(()=>{
    const game=window.__neonBloomGame;cancelAnimationFrame(game.frameId);
    game.economy.collect(400);
    game.hero.root.position.set(0,0,-9);game.hero.heading=0;game.hero.root.rotation.y=0;
    game.setView('first');game.frame(.016);game.renderer.render(game.scene,game.camera);
  });
  await page.screenshot({path:'test-results/neonbloom-vendor/vendor-scene.jpg',type:'jpeg',quality:82});
  const vendor=await page.evaluate(()=>{
    const game=window.__neonBloomGame,nearby=game.interaction();game.interact();
    return {nearby:nearby?.id,phase:game.state.phase,model:game.vendor?.root.name,z:game.vendor?.root.position.z};
  });
  assert.equal(vendor.nearby,'vendor');assert.equal(vendor.phase,'paused');
  assert.equal(vendor.model,'NeonBurguer / vendedor');
  await page.screenshot({path:'test-results/neonbloom-vendor/dialogue.jpg',type:'jpeg',quality:80});
  await page.getByRole('button',{name:/SEGUIR/}).click();
  await page.getByRole('button',{name:/SEGUIR/}).click();
  await page.getByRole('button',{name:/VER ARMAMENTO/}).click();
  assert.equal(await page.getByRole('dialog',{name:/EQUIPATE PARA LA NOCHE/}).count(),1);
  await page.screenshot({path:'test-results/neonbloom-vendor/shop.jpg',type:'jpeg',quality:80});
  for(const name of ['GRANADAS','LANZALLAMAS','MOTOSIERRA','AMETRALLADORA','RAYO LÁSER','ARMADURA PESADA','VIDA EXTRA']){
    if(name==='ARMADURA PESADA')await page.getByRole('tab',{name:/MEJORAS/}).click();
    const item=page.getByRole('article').filter({has:page.getByRole('heading',{name,exact:true})});
    await item.getByRole('button',{name:/COMPRAR/}).click();
  }
  const bought=await page.evaluate(()=>{
    const game=window.__neonBloomGame;
    return {maxHp:game.maxHp(),hp:game.state.hp,weapon:game.state.weapon,upgrades:game.economy.snapshot('original').upgrades};
  });
  assert.equal(bought.maxHp,125);assert.equal(bought.hp,125);
  assert.ok(['grenade','flamethrower','chainsaw','machineGun','laser','armorHeavy','extraLife'].every(id=>bought.upgrades[id]));
  await page.getByRole('button',{name:'Cerrar tienda'}).click();
  const fired=await page.evaluate(()=>{
    const game=window.__neonBloomGame;game.invincible=0;
    const checks={};
    for(const type of ['grenade','flamethrower','chainsaw','machineGun','laser']){
      game.cooldown=0;game.selectWeapon(type);
      const before=game.state.ammo[type],count=game.projectiles.length;
      game.fire();
      checks[type]={selected:game.state.weapon===type,ammoUsed:type==='chainsaw'||game.state.ammo[type]===before-1,
        projectile:type==='flamethrower'||type==='chainsaw'||(type==='laser'?game.plasmaBeam.life>0:game.projectiles.length>count)};
    }
    const hp=game.state.hp;game.invincible=0;game.hurtPlayer(20);
    return {checks,hpLoss:hp-game.state.hp,phase:game.state.phase};
  });
  assert.ok(Object.values(fired.checks).every(result=>Object.values(result).every(Boolean)),JSON.stringify(fired.checks));
  assert.ok(fired.hpLoss>0&&fired.hpLoss<20);assert.equal(fired.phase,'playing');
  const combat=await page.evaluate(()=>{
    const game=window.__neonBloomGame;
    for(const projectile of game.projectiles)game.ballistics.remove(projectile.mesh);
    game.projectiles.length=0;
    game.hero.root.position.set(0,0,7);game.hero.heading=0;game.hero.root.rotation.y=0;game.mouseAim=null;game.invincible=100;
    const enemy=game.enemies.find(item=>item.hp>0);
    enemy.hp=100;enemy.maxHp=100;enemy.spawning=false;enemy.root.position.set(0,0,4);
    game.cooldown=0;game.selectWeapon('flamethrower');game.fire();const flame=enemy.hp;
    enemy.root.position.set(0,0,5.2);game.cooldown=0;game.selectWeapon('chainsaw');game.fire();const saw=enemy.hp;
    enemy.root.position.set(0,0,4);
    game.cooldown=0;game.selectWeapon('grenade');game.fire();
    for(let i=0;i<8;i++)game.frame(.1);
    return {flame,saw,grenade:enemy.hp,remainingProjectiles:game.projectiles.length};
  });
  assert.ok(combat.flame<100&&combat.saw<combat.flame&&combat.grenade<combat.saw,JSON.stringify(combat));
  await page.evaluate(()=>{const game=window.__neonBloomGame;game.selectWeapon('flamethrower');game.setView('first');game.frame(.016);game.renderer.render(game.scene,game.camera);});
  await page.screenshot({path:'test-results/neonbloom-vendor/flamethrower.jpg',type:'jpeg',quality:82});
  await page.setViewportSize({width:844,height:390});
  const mobile=await page.evaluate(()=>{const game=window.__neonBloomGame;game.resize();game.renderer.render(game.scene,game.camera);return {overflow:document.documentElement.scrollWidth>innerWidth,weapon:game.state.weapon};});
  assert.equal(mobile.overflow,false);
  await page.screenshot({path:'test-results/neonbloom-vendor/mobile.jpg',type:'jpeg',quality:78});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__neonBloomGame?.economy);
  const saved=await page.evaluate(()=>window.__neonBloomGame.economy.snapshot('original'));
  assert.equal(saved.upgrades.laser,true);assert.equal(saved.upgrades.armorHeavy,true);assert.equal(saved.upgrades.extraLife,true);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({result:'ok',vendor,bought,fired,savedBalance:saved.balance}));
}finally{await browser.close();}
