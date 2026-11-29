import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true, args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl'] });
const reports=[];
try {
 for (const [name,width,height,mobile] of [['desktop',1440,810,false],['mobile',800,360,true],['portrait',390,844,true],['compact',360,640,true]]) {
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState; window.g = this;')});});
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.g?.assetsSettled,{timeout:60000});
  await page.screenshot({path:`tmp/neonkart-intro-new-${name}.png`,animations:'disabled'});
  const menu=await page.evaluate(()=>{
    const box=el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
    const panel=document.querySelector('.nk-intro-panel'),button=panel.querySelector('button');
    return {panel:box(panel),button:box(button),pageOverflow:document.documentElement.scrollHeight>innerHeight,inside:panel.scrollWidth<=panel.clientWidth,ready:!button.disabled,
      animations:document.getAnimations().map(a=>a.animationName),colors:['--intro-pink','--intro-yellow','--intro-green'].map(n=>getComputedStyle(document.querySelector('.nk-intro')).getPropertyValue(n))};
  });
  assert.ok(menu.ready && menu.inside && !menu.pageOverflow); assert.ok(menu.panel.y>=0 && menu.panel.bottom<=height); assert.ok(menu.button.bottom<=height);
  assert.ok(menu.animations.includes('nk-intro-drift') && menu.animations.includes('nk-intro-particle'));
  await page.emulateMedia({reducedMotion:'reduce'});
  const reduced=await page.evaluate(()=>document.getAnimations().filter(a=>a.animationName?.startsWith('nk-intro')).length);
  assert.equal(reduced,0); await page.emulateMedia({reducedMotion:'no-preference'});
  if(name==='desktop'||name==='mobile'){
   await page.getByRole('button',{name:/iniciar carrera/i}).click();
   await page.evaluate(()=>{cancelAnimationFrame(g.frame);g.mode='race';g.countdownRemaining=0;g.goRemaining=0;g.time=5;g.player.root.position.set(-22,0,74);g.heading=0;g.player.root.rotation.y=0;g.cameraRig.reset(0);g.updateCamera(.05);g.track.update(8,true,g.player.root.position);g.renderFrame(.05);g.emit()});
   await page.screenshot({path:`tmp/neonkart-curbs-new-${name}.png`,animations:'disabled'});
   const scene=await page.evaluate(async()=>{
    const Box3=g.cameraObstacles[0].constructor;const {nearestTrack}=await import('/track.js');
    const root=g.track.root.getObjectByName('NeonKart / cordones de hormigon y LED'),meshes=[];root.traverse(o=>{if(o.isMesh)meshes.push(o)});
    const leds=meshes.find(m=>m.material.name==='Cordon / difusores LED animados');const m=g.player.root.matrix.clone();let maximumLedDistance=0;
    for(let i=0;i<leds.count;i++){leds.getMatrixAt(i,m);maximumLedDistance=Math.max(maximumLedDistance,nearestTrack(m.elements[12],m.elements[14]).distance);}
    const before=leds.material.userData.time.value;g.track.update(8.25,true,g.player.root.position);
    const letters=[];g.track.root.traverse(o=>{if(o.name==='BA vegetal / A'||o.name==='BA vegetal / B')letters.push(o)});
    const bounds=letters.map(o=>{const b=new Box3().setFromObject(o);return{min:b.min.toArray(),max:b.max.toArray()}});
    const aura={uniforms:Object.fromEntries(Object.entries(g.underglow.material.uniforms).map(([k,v])=>[k,v.value])),groundY:g.underglow.position.y,visible:g.underglow.visible};
    g.items.inventory.boostRemaining=6;g.collisions.remaining=1;g.jumpY=1;g.updateCamera(.05);
    const reaction=Object.fromEntries(Object.entries(g.underglow.material.uniforms).map(([k,v])=>[k,v.value]));
    g.mode='pause';const frozen=g.underglow.material.uniforms.uTime.value;g.updateCamera(2);const afterPause=g.underglow.material.uniforms.uTime.value;
    g.mode='race';g.items.inventory.boostRemaining=0;g.collisions.remaining=0;g.jumpY=0;g.updateCamera(.05);g.renderFrame(.05);
    return{maximumLedDistance,curbDraws:meshes.length,curbPieces:meshes.reduce((n,m)=>n+(m.count||1),0),textured:meshes.filter(m=>m.material.map).map(m=>m.material.name),before,after:leds.material.userData.time.value,letters:letters.map(o=>o.name),bounds,aura,reaction,frozen,afterPause};
   });
   assert.equal(scene.letters.length,2);assert.ok(scene.maximumLedDistance<8.3,"LEDs face the roadway, not the sidewalk");assert.ok(scene.curbDraws<12&&scene.curbPieces>4000);assert.ok(scene.textured.length>=2&&scene.after>scene.before);assert.equal(scene.aura.groundY,.065);assert.equal(scene.reaction.uBoost,1);assert.equal(scene.reaction.uStun,1);assert.equal(scene.reaction.uJump,1);assert.equal(scene.frozen,scene.afterPause);
   // Inspect the real BA geometry from the plaza-facing shoulder and the bevelled curb at driving distance.
   await page.evaluate(()=>{g.camera.position.set(-14,6.3,58);g.camera.lookAt(0,2.4,30);g.renderFrame(.05)});
   await page.screenshot({path:`tmp/neonkart-ba-new-${name}.png`,animations:'disabled'});
   await page.evaluate(()=>{g.camera.position.set(-27.1,1.5,71);g.camera.lookAt(-30.1,.3,65);g.renderFrame(.05)});
   await page.screenshot({path:`tmp/neonkart-curb-detail-${name}.png`,animations:'disabled'});
   await page.evaluate(()=>{g.cameraRig.setCockpit();g.updateCamera(.05);g.emit();g.renderFrame(.05)});
   assert.equal(await page.evaluate(()=>g.underglow.visible),false);
   await page.screenshot({path:`tmp/neonkart-curb-interior-${name}.png`,animations:'disabled'});
   reports.push({name,menu,reduced,scene,errors});
  } else reports.push({name,menu,reduced,errors});
  assert.deepEqual(errors,[]);console.log(name+': intro fits, animation/reduced motion and rendered graphics OK');await page.close();
 }
 await writeFile('tmp/neonkart-curbs-intro-review.json',JSON.stringify(reports,null,2));
}finally{await browser.close()}
