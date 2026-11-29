import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try {
 const page=await browser.newPage({viewport:{width:1280,height:720}}), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400) errors.push(`${r.status()} ${r.url()}`)});
 await page.route('**/wide-track-review.html',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}#host{width:100vw;height:100vh}</style><div id="host"></div>'}));
 await page.goto('http://127.0.0.1:5177/wide-track-review.html');
 await page.evaluate(async()=>{
  localStorage.setItem('neonkart.graphics.v1',JSON.stringify({mode:'medium',shadows:'off',resolution:1,frameLimit:30,driverCamera:false}));
  const {NeonKartGame}=await import('/NeonKartGame.js');
  window.track=await import('/track.js');window.THREE=await import('/node_modules/.vite/deps/three.js');
  window.g=new NeonKartGame(document.querySelector('#host'),()=>{});
  cancelAnimationFrame(g.frame);g.setMuted(true);
 });
 await page.waitForFunction(()=>g.assetsSettled,null,{timeout:90000});
 console.log('Assets ready');
 const geometry=await page.evaluate(()=>{
  g.scene.updateMatrixWorld(true);
  const solids=[...g.city.colliders,...g.track.cameraSolids].map(m=>({name:m.name,box:new THREE.Box3().setFromObject(m, true)})).filter(({box})=>box.min.y<2 && box.max.y>.1);
  const hits=[];
  for(let i=0;i<1600;i++)for(const lane of [-8.2,0,8.2]){
   const p=track.sampleTrack(i/1600,lane).position;
   for(const {name,box:b} of solids){
    const dx=Math.max(b.min.x-p.x,0,p.x-b.max.x),dz=Math.max(b.min.z-p.z,0,p.z-b.max.z);
    if(dx*dx+dz*dz<1.35**2){hits.push({i,lane,name,x:p.x,z:p.z,min:b.min.toArray(),max:b.max.toArray()});break;}
   }
  }
  return {width:track.TRACK_WIDTH,solids:solids.length,hits:hits.slice(0,12),hitCount:hits.length,karts:g.karts.map(k=>k.loaded)};
 });
 console.log(JSON.stringify({geometry,errors}));
 for(const [name,progress,view] of [['start',0,'chase'],['north',.24,'chase'],['south',.75,'chase'],['cockpit',.05,'cockpit']]){
  await page.evaluate(({progress,view})=>{
   const p=track.sampleTrack(progress);g.mode='race';g.countdownRemaining=0;g.time=10;g.goRemaining=0;
   g.player.root.position.copy(p.position);g.heading=p.heading;g.player.root.rotation.y=p.heading;
   g.cameraRig.reset(p.heading);if(view==='cockpit')g.cameraRig.setCockpit();g.updateCamera(0);g.city.update(.1,p.position);g.track.update(10,true,p.position);
   g.underglow.position.set(p.position.x,.065,p.position.z);g.renderFrame(0);
  },{progress,view});
  await page.screenshot({path:`tmp/neonkart-wide-${name}.png`});
 }
 await writeFile('tmp/neonkart-wide-review.json',JSON.stringify({geometry,errors},null,2));
 assert.equal(geometry.width,20);assert.equal(geometry.hitCount,0);assert.deepEqual(errors,[]);
 await page.evaluate(()=>g.dispose());
} finally {await browser.close();}
