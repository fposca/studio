import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const output='test-results/neonbloom-death-grounding';await mkdir(output,{recursive:true});
try{
 await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
 await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
 await page.evaluate(async()=>{
  const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);
  const render=g.renderer.render.bind(g.renderer);window.renderGame=()=>render(g.scene,g.camera);g.renderer.render=()=>{};
  const {actorPoseBounds}=await import('/scripts/actor-pose-bounds.js');window.actorPoseBounds=actorPoseBounds;
  window.tick=s=>{for(let t=0;t<s-1e-8;t+=.05)g.frame(Math.min(.05,s-t));};
  window.prepare=(kinds,positions)=>{
   g.clearDynamic();g.step='inspection';g.invincible=999;g.state.hp=100;
   kinds.forEach((kind,i)=>g.spawnEnemy(kind,0,1,positions[i],i===5));g.spawnEffects.update(3);
   window.victims=[...g.enemies];
   for(const [i,e] of window.victims.entries()){e.root.rotation.y=i*.7;e.cooldown=e.throwCooldown=999;}
  };
 });
 const clips=await page.evaluate(()=>{
  const g=window.__neonBloomGame;window.prepare(['andre','woman','fat','brute','andre','andre'],[{x:-3,z:4},{x:0,z:4},{x:3,z:4},{x:-3,z:-2},{x:0,z:-2},{x:3,z:-2}]);
  const result=window.victims.map(e=>{
   const vertical=clip=>Array.from(clip.tracks.find(t=>/(Hips|Root)\.position$/.test(t.name)).values).filter((_,i)=>i%3===1);
   const death=vertical(e.actions.death.getClip()),walk=vertical(e.actions.walk.getClip());
   return{kind:e.kind,boss:e.boss,fall:death[0]-death.at(-1),walkRange:Math.max(...walk)-Math.min(...walk)};
  });
  for(const e of window.victims)g.hitEnemy(e,999,0,-1);window.tick(.7);g.pause();
  const before=window.victims.map(e=>[e.root.position.y,e.actions.death.time]);window.tick(.5);
  const frozen=JSON.stringify(before)===JSON.stringify(window.victims.map(e=>[e.root.position.y,e.actions.death.time]));g.resume();
  window.tick(2.35);return{result,frozen};
 });
 assert.ok(clips.frozen);for(const c of clips.result){assert.ok(c.fall>.1);assert.equal(c.walkRange,0);}
 const resting=await page.evaluate(()=>{
  const g=window.__neonBloomGame;g.camera.position.set(6,5,12);g.camera.lookAt(0,.4,1);window.renderGame();
  return window.victims.map(e=>({kind:e.kind,boss:e.boss,grounded:e.deathGrounded,inScene:!!e.root.parent,...window.actorPoseBounds(e),floor:g.ballistics.blood.groundHeight(e.root.position.x,e.root.position.z),shadow:e.contactShadow.getWorldPosition(g.hero.root.position.clone()).y}));
 });
 for(const e of resting){assert.ok(e.grounded&&e.inScene,JSON.stringify(e));assert.ok(Math.abs(e.minY-e.floor)<.001,JSON.stringify(e));assert.ok(Math.abs(e.shadow-e.floor)<.001);}
 await page.screenshot({path:output+'/restaurant.jpg',type:'jpeg',quality:92});
 const cleanup=await page.evaluate(()=>{window.tick(.25);return window.victims.every(e=>e.removed&&!e.root.parent);});assert.ok(cleanup);
 const cemetery=await page.evaluate(async()=>{
  const g=window.__neonBloomGame;await g.startStage(2);
  window.prepare(['giant','woman','brute'],[{x:-125,z:-12},{x:-125,z:0},{x:-130,z:-6}]);
  for(const e of window.victims)g.hitEnemy(e,999,0,0);window.tick(3.05);
  return window.victims.map(e=>({kind:e.kind,grounded:e.deathGrounded,...window.actorPoseBounds(e),floor:g.ballistics.blood.groundHeight(e.root.position.x,e.root.position.z)}));
 });for(const e of cemetery)assert.ok(e.grounded&&Math.abs(e.minY-e.floor)<.001,JSON.stringify(e));
 const runovers=await page.evaluate(async()=>{
  const g=window.__neonBloomGame;await g.startStage(0);
  window.prepare(['andre','woman','fat','brute','giant'],[{x:-3,z:8},{x:0,z:8},{x:3,z:8},{x:-2,z:4},{x:2,z:4}]);
  for(const e of window.victims)g.runOverEnemy(e,0,-1,12);window.tick(.3);
  const airborne=window.victims.every(e=>e.flight&&!e.flight.landed&&e.root.position.y>2);
  window.tick(1.65);
  const result=window.victims.map(e=>({kind:e.kind,landed:e.flight.landed,...window.actorPoseBounds(e),floor:g.ballistics.blood.groundHeight(e.root.position.x,e.root.position.z),y:e.root.position.y}));
  window.tick(.1);const stable=window.victims.every((e,i)=>e.root.position.y===result[i].y&&Math.abs(window.actorPoseBounds(e).minY-result[i].floor)<.001);
  window.tick(.4);return{airborne,result,stable,removed:window.victims.every(e=>e.removed&&!e.root.parent)};
 });assert.ok(runovers.airborne&&runovers.stable&&runovers.removed,JSON.stringify(runovers));
 for(const e of runovers.result)assert.ok(e.landed&&Math.abs(e.minY-e.floor)<.001,JSON.stringify(e));
 await page.evaluate(()=>window.__neonBloomGame.dispose());assert.deepEqual(errors,[]);
 console.log(JSON.stringify({clips,resting,cemetery,runovers,cleanup,errors},null,2));
}catch(error){console.error('Browser errors:',errors);throw error;}finally{await browser.close();}
