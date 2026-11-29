import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const baseline = process.argv.includes('--baseline');
const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const report=[];
try {
 for(const [name,width,height,mobile] of (baseline ? [['desktop',1440,810,false]] : [['desktop',1440,810,false],['mobile',800,360,true]])){
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState; window.g=this;')});});
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:90000});
  await page.getByRole('button',{name:/iniciar carrera/i}).click();
  await page.evaluate(()=>{cancelAnimationFrame(g.frame);g.countdownTrack.stop();g.mode='race';g.time=8;g.countdownRemaining=0;g.goRemaining=0;g.emit();});
  const views=[];
  for(const [label,position,target] of [['original',[-23,2.8,54],[-47,11,18]],['extended',[-28,3.4,144],[-52,13,109]],['cockpit',[-22,0,130],null]]){
   views.push(await page.evaluate(({position,target})=>{
    g.player.root.position.set(position[0],0,position[2]+(target?12:0));g.heading=0;g.player.root.rotation.y=0;g.cameraRig.reset(0);
    g.city.update(0,g.player.root.position);g.track.update(8,true,g.player.root.position);
    if(target){g.cockpit.root.visible=false;g.camera.position.set(...position);g.camera.lookAt(...target);}else{g.cameraRig.setCockpit();g.updateCamera(.1);}
    g.scene.updateMatrixWorld(true);g.renderFrame(.06);
    g.renderer.info.reset();g.renderer.render(g.scene,g.camera);
    return{draws:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles,textures:g.renderer.info.memory.textures};
   },{position,target}));
   await page.screenshot({path:`tmp/neonkart-buildings-${baseline?'before':'after'}-${label}-${name}.png`});
  }
  const architecture=await page.evaluate(()=>{
   const a=g.architecture;if(!a)return null;
   let instances=0,draws=0;const materials=new Set();a.root.traverse(o=>{if(o.isMesh){draws++;instances+=o.count??1;materials.add(o.material.name);}});
   return{instances,draws,materials:[...materials],buildings:a.buildingCount,colliders:g.cameraObstacles.length};
  });
  if(!baseline){assert.ok(architecture?.buildings>=40);assert.ok(architecture.instances>10000);assert.ok(architecture.draws<=24);}
  assert.deepEqual(errors,[]);report.push({name,views,architecture,errors});console.log(JSON.stringify(report.at(-1)));await page.close();
 }
 await writeFile(`tmp/neonkart-buildings-${baseline?'before':'after'}-review.json`,JSON.stringify(report,null,2));
}finally{await browser.close();}
