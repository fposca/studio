import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const output='test-results/neonbloom-bird-combat';await mkdir(output,{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/PROBAR BUENOS AIRES/}).click();
  await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
  await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);
    window.tick=s=>{for(let t=0;t<s;t+=1/60)g.frame(Math.min(1/60,s-t));};
    window.prepareBird=(view='first',weapon='pistol',height=8,z=50)=>{
      g.clearDynamic();g.step='inspection';g.invincible=999;g.state.hp=100;g.state.damageFlash=0;
      for(const coin of g.coins.coins)coin.collected=true;
      const h=g.city.hazards;h.reset();for(const tire of h.tires)tire.cooldown=999;for(const bird of h.birds)bird.phase='gone';
      const bird=h.birds[0];bird.phase='patrol';bird.cooldown=999;bird.origin.set(20,height,z);bird.holder.position.copy(bird.origin);
      g.hero.root.position.set(20,0,60);g.hero.heading=0;g.hero.root.rotation.y=0;g.setView(view);
      g.lookPitch=view==='first'?Math.atan2(height-1.52,60-z):.25;g.updateCamera(0,0);
      g.economy.upgrades[g.heroProfile.id][weapon]=true;g.selectWeapon(weapon);g.state.ammo[weapon]=100;g.cooldown=g.orbCooldown=g.kickCooldown=0;
      g.frame(0);g.state.notice='';g.emit();return bird;
    };
  });
  const weapons=[];
  for(const weapon of ['pistol','shotgun','rocketLauncher','grenade','machineGun','laser','orb','flamethrower','chainsaw']){
    const result=await page.evaluate(weapon=>{
      const g=window.__neonBloomGame,near=weapon==='flamethrower'||weapon==='chainsaw';
      const bird=window.prepareBird('first',weapon==='orb'?'pistol':weapon,near?2.2:weapon==='grenade'?5:8,near?58.3:weapon==='grenade'?52:50);
      // Slow rounds target the wind-up before the dive; patrol remains live for bullets.
      if(['rocketLauncher','grenade','orb'].includes(weapon))bird.phase='warning';
      const before=g.state.score;if(weapon==='orb')g.orb();else g.fire();
      const elevation=g.projectiles[0]?.dy??null;window.tick(['orb','rocketLauncher','grenade'].includes(weapon)?1.05:.6);
      const score=g.state.score-before,feathers=g.city.hazards.feathers.mesh.geometry.instanceCount;
      return {weapon,phase:bird.phase,score,feathers,elevation};
    },weapon);
    assert.ok(['down','gone'].includes(result.phase),JSON.stringify(result));assert.equal(result.score,45);assert.ok(result.feathers>0);
    if(result.elevation!==null)assert.ok(result.elevation>.1);weapons.push(result);
  }
  const plasmaTires=await page.evaluate(()=>{
    const g=window.__neonBloomGame;window.prepareBird('first','laser');const h=g.city.hazards;
    for(const bird of h.birds)bird.phase='gone';
    const targets=h.tires.slice(0,2);targets.forEach((tire,i)=>{tire.phase='flying';tire.health=3;tire.body.visible=true;tire.body.position.set(20,2.3+i*1.7,55-i*5);});
    g.lookPitch=.3;g.frame(0);g.fire();
    return{destroyed:targets.every(t=>t.phase==='cooldown'&&!t.body.visible),height:g.plasmaBeam.end.y,bullets:g.projectiles.length};
  });assert.ok(plasmaTires.destroyed&&plasmaTires.height>6&&plasmaTires.bullets===0,JSON.stringify(plasmaTires));
  const click=await page.evaluate(()=>{
    const g=window.__neonBloomGame,bird=window.prepareBird('third');
    g.renderer.render(g.scene,g.camera);const p=bird.holder.position.clone().project(g.camera),rect=g.renderer.domElement.getBoundingClientRect();
    return {x:rect.x+(p.x+1)*rect.width/2,y:rect.y+(1-p.y)*rect.height/2,score:g.state.score};
  });
  await page.mouse.click(click.x,click.y);
  const third=await page.evaluate(()=>{
    const g=window.__neonBloomGame,elevation=g.projectiles[0]?.dy;window.tick(.55);g.state.damageFlash=0;g.emit();g.renderer.render(g.scene,g.camera);
    return {elevation,phase:g.city.hazards.birds[0].phase,score:g.state.score,feathers:g.city.hazards.feathers.mesh.geometry.instanceCount};
  });
  assert.ok(third.elevation>.1,JSON.stringify({click,third}));assert.equal(third.phase,'down');assert.equal(third.score-click.score,45);
  await page.screenshot({path:output+'/pigeon-shot-third.jpg',type:'jpeg',quality:90});
  const hits=[];
  for(const view of ['third','first']){
    const result=await page.evaluate(view=>{
      const g=window.__neonBloomGame;window.prepareBird(view);const h=g.city.hazards;
      for(const bird of h.birds)bird.phase='gone';h.tires[0].cooldown=0;
      g.hero.root.position.set(20,0,49);g.lookPitch=0;g.updateCamera(0,0);g.invincible=0;
      for(let i=0;i<300&&g.state.hp===100;i++)g.frame(1/60);
      g.state.damageFlash=0;g.hitEffects.update(.045);g.emit();g.renderer.render(g.scene,g.camera);
      const fx=g.hitEffects;return {view,damage:100-g.state.hp,sparks:fx.sparks.filter(p=>p.life>0).length,
        chips:fx.wheelDebris.chips.count,dust:fx.wheelDebris.dust.geometry.instanceCount,flash:fx.glints.visible};
    },view);
    assert.equal(result.damage,16);assert.ok(result.sparks>38);assert.equal(result.chips,12);assert.equal(result.dust,6);hits.push(result);
    await page.screenshot({path:output+'/wheel-'+view+'.jpg',type:'jpeg',quality:90});
  }
  const paused=await page.evaluate(()=>{
    const g=window.__neonBloomGame,fx=g.hitEffects;g.pause();const before=JSON.stringify([fx.sparks,fx.wheelDebris.bits,fx.wheelDebris.puffs]);
    window.tick(.6);const same=before===JSON.stringify([fx.sparks,fx.wheelDebris.bits,fx.wheelDebris.puffs]);g.resume();window.tick(2);
    return {same,cleared:!fx.trails.visible&&!fx.wheelDebris.chips.visible&&!fx.wheelDebris.dust.visible};
  });assert.deepEqual(paused,{same:true,cleared:true});
  const cleanup=await page.evaluate(()=>{
    const g=window.__neonBloomGame,fx=g.hitEffects,feathers=g.city.hazards.feathers;g.returnToMenu();
    const reset=fx.wheelDebris.chips.count===0&&!fx.wheelDebris.dust.visible;g.dispose();
    return {reset,disposed:!fx.wheelDebris.chips.parent&&!fx.wheelDebris.dust.parent&&!feathers.mesh.parent};
  });assert.deepEqual(cleanup,{reset:true,disposed:true});assert.deepEqual(errors,[]);
  console.log(JSON.stringify({weapons,plasmaTires,third,hits,paused,cleanup}));
}finally{await browser.close();}
