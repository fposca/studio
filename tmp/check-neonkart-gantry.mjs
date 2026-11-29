import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const report={circuits:[],events:[],errors:[]};
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
 page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,500));});
 await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;window.path=sampleTrack;window.THREE=THREE;window.metrics=()=>({length:TRACK_LENGTH,width:TRACK_WIDTH});')});});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:120000});
 for(const circuit of ['city','infernal']){
  if(circuit==='infernal'){
   await page.evaluate(()=>{g.mode='menu';g.emit();});
   await page.getByRole('button',{name:/02.*INFRAMUNDO/i}).click();
   await page.waitForFunction(()=>window.g?.circuit==='infernal'&&g.assetsSettled,null,{timeout:120000});
  }
  await page.getByRole('button',{name:/INICIAR CARRERA/i}).click();
  const gate=await page.evaluate(()=>{
   cancelAnimationFrame(g.frame);g.reset();g.mode='race';g.time=10;g.goRemaining=0;g.cameraRig.reset(g.heading);
   window.render=()=>{g.track.update(g.time,true,g.player.root.position);g.updateCamera(.05);g.emit();g.renderFrame(.05);};
   const root=g.track.root.getObjectByName(g.circuit==='infernal'?'NeonKart / portal de largada infernal':'NeonKart / arco de largada');
   root.updateMatrixWorld(true);const lights=[],solids=[],geometryCount=new Set();let batches=0,meshes=0;
   root.traverse(o=>{if(o.name.startsWith('Largada / luz'))lights.push(o);if(o.userData.gantryKeep&&!o.name.startsWith('Largada / luz'))solids.push(new THREE.Box3().setFromObject(o));if(o.isInstancedMesh)batches++;if(o.isMesh){meshes++;geometryCount.add(o.geometry);}});
   const lamps=[];for(const n of [3,2,1,null]){g.track.update(10,n===null,g.player.root.position,n);lamps.push(lights.filter(l=>l.userData.lit).length);}
   let obstructed=0;for(let z=-4;z<=4;z++)for(const x of [-metrics().width/2+1.5,0,metrics().width/2-1.5]){const point=root.localToWorld(new THREE.Vector3(x,3.4,z));if(solids.some(box=>box.containsPoint(point)))obstructed++;}
   render();return{circuit:g.circuit,lamps,obstructed,meshes,batches,geometries:geometryCount.size,position:root.position.toArray(),drawCalls:g.renderer.info.render.calls};
  });
  assert.deepEqual(gate.lamps,[2,4,6,6]);assert.equal(gate.obstructed,0);report.circuits.push(gate);
  await page.waitForTimeout(350);await page.screenshot({path:`tmp/neonkart-gate-${circuit}.png`,animations:'disabled'});
  await page.evaluate(()=>{g.cameraRig.setCockpit();render();});await page.waitForTimeout(100);await page.screenshot({path:`tmp/neonkart-gate-${circuit}-inside.png`});
  await page.evaluate(()=>{const at=path(14/metrics().length);g.player.root.position.copy(at.position);g.heading=at.heading+Math.PI;g.player.root.rotation.y=g.heading;g.cameraRig.reset(g.heading);render();});await page.waitForTimeout(100);await page.screenshot({path:`tmp/neonkart-gate-${circuit}-reverse.png`});
 }
 await page.evaluate(()=>{g.reset();g.mode='race';g.time=10;g.goRemaining=0;g.police.state.phase='chase';g.police.state.health=3;g.police.actor.gone=false;g.police.actor.mode='walk';g.police.root.visible=true;g.showPoliceNotice('detected');render();});
 await page.waitForTimeout(400);assert.equal(await page.getByRole('heading',{name:'EN PERSECUCIÓN',exact:true}).count(),1);
 assert.equal(await page.locator('.nk-pursuit-bars .full').count(),3);assert.equal(await page.locator('.nk-flash').count(),0);
 await page.screenshot({path:'tmp/neonkart-pursuit-desktop.png'});
 for(let i=0;i<3;i++){
  await page.evaluate(i=>{g.hitPedestrian(g.police.actor,true,null,`visual:${i}`);render();},i);
  await page.waitForTimeout(80);
  const state=await page.evaluate(()=>({health:g.police.state.health,kind:g.policeNotice.kind,flash:g.flash}));report.events.push(state);
  assert.equal(state.health,2-i);assert.equal(state.kind,i===2?'defeated':'hit');
 }
 await page.waitForTimeout(350);await page.screenshot({path:'tmp/neonkart-pursuit-neutralized.png'});
 assert.equal(await page.getByRole('heading',{name:'PATRULLA NEUTRALIZADA'}).count(),1);
 await page.evaluate(()=>{g.time+=3.1;g.emit();});assert.equal(await page.locator('.nk-pursuit-panel').count(),0);
 await page.evaluate(()=>{g.reset();g.mode='race';g.time=20;g.showPoliceNotice('escaped');render();});
 assert.equal(await page.getByRole('heading',{name:'PERSECUCIÓN EVADIDA'}).count(),1);
 await page.evaluate(()=>{g.reset();g.mode='race';g.time=20;g.police.state.phase='chase';g.police.state.health=2;g.police.actor.gone=false;g.police.actor.mode='walk';g.police.root.visible=true;g.curse.hit();g.showPoliceNotice('ram');g.flash='TURBO ACTIVADO';g.flashUntil=30;g.items.inventory.boostRemaining=5;render();});
 await page.evaluate(()=>{window.preview=()=>{g.track.update(g.time,true,g.player.root.position);g.updateCamera(.016);g.renderFrame(.016);window.previewFrame=requestAnimationFrame(preview);};preview();});
 for(const [width,height] of [[844,390],[390,844]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(100);await page.evaluate(()=>render());await page.waitForTimeout(400);
  await page.screenshot({path:`tmp/neonkart-pursuit-${width}.png`,animations:'disabled'});
  const layout=await page.evaluate(()=>{const b=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};return {viewport:[innerWidth,innerHeight],panel:b('.nk-pursuit-panel'),stats:b('.nk-stats'),curse:b('.nk-curse-strip'),flash:b('.nk-flash'),items:b('.nk-item-card'),mirror:b('.nk-driver-camera'),boost:b('.nk-boost')};});
  assert.ok(Math.abs(layout.panel.x+layout.panel.w/2-width/2)<1);assert.ok(layout.panel.x>=0&&layout.panel.right<=width);assert.ok(layout.panel.y>=layout.stats.bottom-1);
  assert.ok(layout.curse.y>=layout.panel.bottom);assert.ok(layout.flash.y>=layout.curse.bottom);report.events.push(layout);
 }
 await page.evaluate(()=>{cancelAnimationFrame(window.previewFrame);g.reset();g.mode='race';g.emit();});assert.equal(await page.locator('.nk-pursuit-panel').count(),0);
 assert.deepEqual(report.errors,[]);
 console.log(JSON.stringify(report,null,2));await writeFile('tmp/neonkart-gantry-review.json',JSON.stringify(report,null,2));
}finally{await browser.close();}
