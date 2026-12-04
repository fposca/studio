import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
await mkdir('test-results/neonbloom-coins',{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ARMERIA Y MEJORAS/}).click();
  assert.equal(await page.getByRole('dialog',{name:/EQUIPATE PARA LA NOCHE/}).count(),1);
  await page.screenshot({path:'test-results/neonbloom-coins/shop-menu.jpg',type:'jpeg',quality:82});
  await page.getByRole('button',{name:'Cerrar tienda'}).click();
  await page.screenshot({path:'test-results/neonbloom-coins/menu.jpg',type:'jpeg',quality:82});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
  const collected=await page.evaluate(()=>{
    const game=window.__neonBloomGame;cancelAnimationFrame(game.frameId);
    const first=game.coins.coins[0];game.hero.root.position.set(first.x,0,first.z);game.frame(.016);
    const afterFirst={balance:game.economy.balance,score:game.state.score,collected:first.collected};
    for(const coin of game.coins.coins)if(!coin.collected){
      game.coins.collect({x:coin.x,y:0,z:coin.z},{x:coin.x,y:0,z:coin.z},item=>game.collectCoin(item));
    }
    return {afterFirst,balance:game.economy.balance,total:game.coins.coins.length};
  });
  assert.equal(collected.afterFirst.collected,true);
  assert.ok(collected.afterFirst.balance>=1);
  assert.equal(collected.afterFirst.score,collected.afterFirst.balance*100);
  assert.equal(collected.balance,collected.total);
  await page.evaluate(async()=>{const game=window.__neonBloomGame;await game.startStage(1);cancelAnimationFrame(game.frameId);
    for(const coin of game.coins.coins)game.coins.collect({x:coin.x,y:0,z:coin.z},{x:coin.x,y:0,z:coin.z},item=>game.collectCoin(item));
    game.pause();
  });
  await page.getByRole('button',{name:/ARMERIA/}).click();
  await page.getByRole('tab',{name:/MEJORAS/}).click();
  const purchase=page.getByRole('article').filter({has:page.getByRole('heading',{name:'ESCOPETA REFORZADA'})});
  await purchase.getByRole('button',{name:/COMPRAR/}).click();
  const saved=await page.evaluate(()=>{const game=window.__neonBloomGame;return {balance:game.economy.balance,upgrade:game.economy.upgrades.original.shotgunPower,ammo:game.state.ammo.shotgun};});
  assert.equal(saved.upgrade,true);assert.equal(saved.balance,collected.total+20-38);
  await page.screenshot({path:'test-results/neonbloom-coins/shop-upgraded.jpg',type:'jpeg',quality:82});
  await page.getByRole('button',{name:'Cerrar tienda'}).click();
  await page.getByRole('button',{name:/ARMERIA/}).click();
  await page.getByRole('tab',{name:/SUMINISTROS/}).click();
  const shells=page.getByRole('article').filter({has:page.getByRole('heading',{name:'8 CARTUCHOS'})});
  await shells.getByRole('button',{name:/COMPRAR/}).click();
  assert.equal(await page.evaluate(()=>window.__neonBloomGame.state.ammo.shotgun),saved.ammo+8);
  await page.getByRole('button',{name:'Cerrar tienda'}).click();
  const laterLevels=await page.evaluate(async()=>{
    const game=window.__neonBloomGame,results=[];
    for(const stage of [2,3]){
      await game.startStage(stage);cancelAnimationFrame(game.frameId);
      const coin=game.coins.coins[0];
      game.hero.root.position.set(coin.x,0,coin.z);game.frame(.016);
      results.push({stage:game.state.stage,collected:coin.collected,balance:game.economy.balance});
    }
    return results;
  });
  assert.deepEqual(laterLevels.map(item=>item.stage),[2,3]);
  assert.ok(laterLevels.every(item=>item.collected));
  const beforeReload=await page.evaluate(()=>window.__neonBloomGame.economy.balance);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__neonBloomGame?.economy);
  const afterReload=await page.evaluate(()=>({balance:window.__neonBloomGame.economy.balance,upgrade:window.__neonBloomGame.economy.upgrades.original.shotgunPower}));
  assert.equal(afterReload.balance,beforeReload);assert.equal(afterReload.upgrade,true);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({result:'ok',collected,saved,afterReload,screenshots:'test-results/neonbloom-coins'}));
}finally{await browser.close();}
