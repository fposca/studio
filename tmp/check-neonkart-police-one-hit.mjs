import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try {
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;window.path=sampleTrack;window.metrics=()=>({length:TRACK_LENGTH,width:TRACK_WIDTH});')});});
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:120000});
  await page.getByRole('button',{name:/iniciar carrera/i}).click();
  const prepared=await page.evaluate(()=>{
    cancelAnimationFrame(g.frame);g.reset();g.mode='race';g.time=10;
    g.police.state.phase='chase';g.police.actor.gone=false;g.police.root.visible=true;
    const p=path(.08);g.player.root.position.copy(p.position);g.heading=p.heading;
    g.police.progress=.08;g.police.lane=0;const a=path(.08);
    g.police.root.position.copy(a.position);g.police.root.rotation.y=a.heading;
    g.police.speed=0;g.police.state.phase='recover';g.police.state.recover=2;
    g.police.contactCooldown=0;g.police.touching=false;
    const from=path(.08-4/metrics().length).position,to=path(.08-1/metrics().length).position;
    g.player.root.position.copy(to);g.heading=a.heading;g.speed=30;window.collisionFrom=from;
    g.emit();return{health:g.police.state.health,score:g.score};
  });
  assert.equal(prepared.health,1);assert.equal(await page.locator('.nk-pursuit-bars .full').count(),1);
  assert.equal(await page.locator('.nk-pursuit-integrity strong').last().textContent(),'1/1');
  const collision=await page.evaluate(()=>{
    g.police.update(.05,{player:g.player.root.position,from:window.collisionFrom,speed:30,heading:g.heading});
    return {health:g.police.state.health,phase:g.police.state.phase,mode:g.police.actor.mode,score:g.score,notice:g.policeNotice?.kind};
  });
  assert.deepEqual(collision,{health:0,phase:'down',mode:'fall',score:300,notice:'defeated'});
  await page.getByRole('heading',{name:'PATRULLA NEUTRALIZADA'}).waitFor();
  assert.equal(await page.locator('.nk-pursuit-detail').textContent(),'1 IMPACTO \u00b7 AMENAZA ELIMINADA');
  const gone=await page.evaluate(()=>{for(let i=0;i<36;i++)g.police.update(.05,{player:g.player.root.position,from:g.player.root.position,speed:0,heading:g.heading});return{gone:g.police.actor.gone,cooldown:g.police.state.cooldown};});
  assert.equal(gone.gone,true);assert.ok(gone.cooldown>20);
  const weapon=await page.evaluate(()=>{
    g.reset();g.mode='race';g.time=10;g.police.state.phase='chase';g.police.actor.gone=false;g.police.root.visible=true;
    const p=path(.08),cop=path(.08+8/metrics().length);g.player.root.position.copy(p.position);g.heading=p.heading;g.police.root.position.copy(cop.position);g.police.root.rotation.y=cop.heading;
    g.items.inventory.weapon={type:'shrapnel',ammo:3};g.fireWeapon();for(let i=0;i<8;i++)g.items.updateProjectiles(.05,[g.police.actor]);
    return{health:g.police.state.health,mode:g.police.actor.mode,score:g.score,notice:g.policeNotice?.kind};
  });
  assert.deepEqual(weapon,{health:0,mode:'fall',score:300,notice:'defeated'});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({prepared,collision,gone,weapon,errors}));
} finally {await browser.close();}
