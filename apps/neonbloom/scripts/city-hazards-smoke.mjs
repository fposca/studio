import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
try{
  await page.goto(process.argv[2]||'http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__neonBloomGame?.spawnEffects);
  await page.getByRole('button',{name:/PROBAR BUENOS AIRES/}).click();
  await page.waitForFunction(()=>['playing','paused','error'].includes(window.__neonBloomGame?.state.phase),null,{timeout:90000});
  if((await page.evaluate(()=>window.__neonBloomGame.state.phase))==='paused')await page.evaluate(()=>window.__neonBloomGame.resume());
  const result=await page.evaluate(()=>{
    const g=window.__neonBloomGame;
    if(g.state.phase!=='playing')throw Error(g.state.notice);
    cancelAnimationFrame(g.frameId);
    g.clearDynamic();for(const coin of g.coins.coins)coin.collected=true;g.step='hazard-smoke';g.hero.root.position.set(20,0,49);g.updateCamera(0,0);
    const hazards=g.city.hazards;hazards.reset();
    for(const bird of hazards.birds)bird.cooldown=100;
    for(const tire of hazards.tires.slice(1))tire.cooldown=100;
    for(let i=0;i<28;i++)g.frame(.1);
    const warningAndFlight={phase:hazards.tires[0].phase,visible:hazards.tires[0].body.visible,fireCount:hazards.fires.length};
    for(let i=0;i<28;i++)g.frame(.1);
    const wheelDamage=100-g.state.hp;
    hazards.reset();for(const tire of hazards.tires)tire.cooldown=100;
    g.hero.root.position.set(16,0,62);hazards.birds[0].cooldown=0;
    for(let i=0;i<30;i++)g.frame(.1);
    const birdDamage=100-g.state.hp-wheelDamage;
    hazards.reset();const tire=hazards.tires[0];tire.phase='flying';tire.body.visible=true;tire.body.position.set(20,2.05,49);
    const before=g.state.score;
    const projectile={x:20,z:49,prevX:19.5,prevZ:49,radius:.4,damage:5,mesh:{position:{y:1.35}},hit:new Set()};
    const shot=hazards.hitProjectile(projectile);
    return {warningAndFlight,wheelDamage,birdDamage,shot,scoreGain:g.state.score-before,phase:g.state.phase};
  });
  assert.equal(result.warningAndFlight.phase,'flying');
  assert.equal(result.warningAndFlight.visible,true);
  assert.equal(result.warningAndFlight.fireCount,6);
  assert.ok(result.wheelDamage>0,`Flying tire must damage Neonboy: ${JSON.stringify(result)}`);
  assert.ok(result.birdDamage>0,`Diving pigeon must damage Neonboy: ${JSON.stringify(result)}`);
  assert.equal(result.shot,true);assert.equal(result.scoreGain,90);
  const freeze=await page.evaluate(()=>{
    const g=window.__neonBloomGame,h=g.city.hazards;g.invincible=999;
    const snapshot=()=>({time:h.time,fire:h.fireArt.time.value,tires:h.tires.map(t=>t.body.position.toArray()),birds:h.birds.map(b=>b.holder.position.toArray())});
    const before=snapshot();g.pause();for(let i=0;i<10;i++)g.frame(.1);const after=snapshot();g.resume();
    return {before,after};
  });
  assert.deepEqual(freeze.before,freeze.after);
  await mkdir('test-results/neonbloom-city',{recursive:true});
  const visual=await page.evaluate(()=>{
    const g=window.__neonBloomGame,h=g.city.hazards;h.reset();g.hero.root.position.set(20,0,29);g.hero.heading=0;
    g.hero.root.rotation.y=0;g.lookPitch=0;g.setView('first');g.state.notice='';g.rewards=[];g.pendingRewards=[];
    for(let i=0;i<42;i++)g.frame(.1);g.emit();g.renderer.render(g.scene,g.camera);
    const fire=h.fireArt;
    return {time:fire.time.value,batches:fire.layers.length,lights:fire.lights.length,instances:fire.layers.map(m=>m.geometry.instanceCount)};
  });
  assert.ok(visual.time>4);assert.equal(visual.batches,4);assert.equal(visual.lights,2);
  await page.screenshot({path:'test-results/neonbloom-city/fire-first-person.jpg',type:'jpeg',quality:90});
  await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.hero.root.visible=false;g.weaponModel.root.visible=false;
    g.camera.position.set(16,2.1,25);g.camera.lookAt(13,1.8,20);g.renderer.render(g.scene,g.camera);
  });
  await page.screenshot({path:'test-results/neonbloom-city/fire-detail.jpg',type:'jpeg',quality:90});
  const driving=await page.evaluate(()=>{
    const g=window.__neonBloomGame,h=g.city.hazards;
    g.hero.root.position.copy(g.parkedVehicle.root.position);g.step='city-vehicle';g.interact();
    for(const enemy of g.enemies){enemy.root.removeFromParent();enemy.mixer.stopAllAction();}g.enemies=[];g.step='hazard-smoke';
    g.hero.root.position.set(20,0,49);g.hero.heading=0;g.state.hp=100;g.invincible=0;h.reset();
    for(const bird of h.birds)bird.cooldown=999;for(const tire of h.tires.slice(1))tire.cooldown=999;
    g.setView('first');for(let i=0;i<56;i++)g.frame(.1);const wheel=100-g.state.hp;
    h.reset();for(const tire of h.tires)tire.cooldown=999;
    g.hero.root.position.set(16,0,62);h.birds[0].cooldown=0;
    for(let i=0;i<30;i++)g.frame(.1);const bird=100-g.state.hp-wheel;
    g.rewards=[];g.pendingRewards=[];g.state.notice='';g.emit();g.renderer.render(g.scene,g.camera);
    return {driving:g.driving,wheel,bird,phase:g.state.phase};
  });
  assert.equal(driving.driving,true);assert.equal(driving.wheel,11);assert.equal(driving.bird,7);
  await page.screenshot({path:'test-results/neonbloom-city/hazards-cockpit.jpg',type:'jpeg',quality:90});
  const lifecycle=await page.evaluate(()=>{
    const g=window.__neonBloomGame,h=g.city.hazards;g.returnToMenu();const time=h.time;g.frame(.2);
    const hidden=!h.root.visible&&!h.active,stopped=h.time===time;
    const resources=[...h.fireArt.layers,...h.fireArt.debris].flatMap(m=>[m.geometry,m.material]);
    let disposed=0;for(const resource of resources)resource.addEventListener('dispose',()=>disposed++);
    g.dispose();return {hidden,stopped,disposed,resources:resources.length};
  });
  assert.equal(lifecycle.hidden,true);assert.equal(lifecycle.stopped,true);assert.equal(lifecycle.disposed,lifecycle.resources);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({onFoot:result,paused:true,visual,driving,lifecycle}));

}finally{await browser.close();}
