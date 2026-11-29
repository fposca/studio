import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try {
 const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/NeonKartGame.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;window.nearest=nearestTrack;').replace('antialias: true, powerPreference:', 'antialias: true, preserveDrawingBuffer: true, powerPreference:')});});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:120000});
 await page.getByRole('button',{name:/iniciar carrera/i}).click();
 await page.evaluate(()=>{cancelAnimationFrame(g.frame);g.reset();g.mode='race';g.time=8;g.countdownRemaining=0;g.goRemaining=0;g.emit();});
 const report=await page.evaluate(()=>{
  const j=g.track.jacarandas,meshes=[];j.root.traverse(o=>{if(o.isInstancedMesh)meshes.push({name:o.name,count:o.count});});
  return{count:j.trees.length,meshes,minDistance:Math.min(...j.trees.map(t=>nearest(t.x,t.z).distance)),solids:j.solids.length};
 });
 assert.equal(report.count,20);assert.ok(report.minDistance>10);assert.equal(report.meshes.length,6);
 for(const [label,position,target] of [['avenue',[-22,0,60],null],['cockpit',[-22,0,18],null],['tree',[-28,3.4,23],[-35.6,5,12]],['garden',[-17,3,62],[0,5,43]]]){
  await page.evaluate(({label,position,target})=>{
   g.player.root.position.set(position[0],0,position[2]);g.heading=0;g.player.root.rotation.y=0;g.cameraRig.reset(0);
   g.city.update(.016,g.player.root.position);g.track.update(8,true,g.player.root.position);
   if(target){g.cockpit.root.visible=false;g.camera.position.set(...position);g.camera.lookAt(...target);}else{if(label==='cockpit')g.cameraRig.setCockpit();g.updateCamera(.1);}
   g.scene.updateMatrixWorld(true);g.renderFrame(.1);g.emit();
  },{label,position,target});
  await page.screenshot({path:`tmp/neonkart-jacarandas-${label}.png`});
 }
 await page.setViewportSize({width:844,height:390});
 await page.evaluate(()=>{g.player.root.position.set(-22,0,55);g.cameraRig.reset(0);g.updateCamera(.1);g.scene.updateMatrixWorld(true);g.renderFrame(.1);g.emit();});
 await page.screenshot({path:'tmp/neonkart-jacarandas-mobile.png'});
 report.render=await page.evaluate(()=>{g.renderer.info.reset();g.renderer.render(g.scene,g.camera);const withTrees={calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles};g.track.jacarandas.root.visible=false;g.renderer.info.reset();g.renderer.render(g.scene,g.camera);const without={calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles};g.track.jacarandas.root.visible=true;return{withTrees,without};});
 report.errors=errors;assert.deepEqual(errors,[]);await writeFile('tmp/neonkart-jacarandas-review.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await browser.close();}
