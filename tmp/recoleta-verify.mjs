import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1});
const errors=[],results=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
await page.addInitScript(()=>localStorage.setItem('neonkart.graphics.v1',JSON.stringify({mode:'high',resolution:100,shadows:'auto',frameLimit:60})));
await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
await page.getByRole('button',{name:/04.*RECOLETA/i}).click();
await page.getByRole('button',{name:/INICIAR CARRERA/i}).waitFor({timeout:90000});
await page.screenshot({path:'tmp/recoleta-menu.jpg',type:'jpeg',quality:85});
await page.getByRole('button',{name:/INICIAR CARRERA/i}).click({timeout:90000});
await page.evaluate(()=>{
 const n=document.querySelector('main.neonkart');let f=n[Object.keys(n).find(k=>k.startsWith('__reactFiber$'))];
 while(f&&!window.reviewGame){for(let h=f.memoizedState;h&&typeof h==='object';h=h.next)if(h.memoizedState?.current?.player?.root)window.reviewGame=h.memoizedState.current;f=f.return;}
 cancelAnimationFrame(window.reviewGame.frame);
});
for(const shot of [{name:'entrada',t:.982,view:'chase'},{name:'mausoleos',t:.055,view:'chase'},{name:'interior',t:.235,view:'cockpit'},{name:'peligros',t:.101,view:'chase'},{name:'baja',t:.055,view:'chase',low:true}]){
 if(shot.low)await page.setViewportSize({width:915,height:412});
 const state=await page.evaluate(async shot=>{
  const g=window.reviewGame,t=await import('/track.js');t.setActiveTrack('cemetery');const at=t.sampleTrack(shot.t);
  if(shot.low)g.setGraphics({...g.graphics,mode:'low'});
  g.mode='race';g.countdownRemaining=g.goRemaining=0;g.time=6;g.speed=0;g.player.root.position.copy(at.position);g.player.root.rotation.y=at.heading;g.heading=at.heading;
  g.cameraRig.reset(at.heading);if(shot.view==='cockpit')g.cameraRig.setCockpit();g.updateCamera(.016);
  g.hazards.reset();g.hazards.update(1.4,[]);g.track.update(g.time,true,at.position);g.scene.updateMatrixWorld(true);g.renderFrame(0);g.emit();
  const lamps=[];g.track.root.traverse(o=>{if(o.userData.index!==undefined&&o.material?.color)lamps.push(o.material.color.getHexString());});
  let totalVertices=0;g.track.root.traverse(o=>{if(o.geometry)totalVertices+=o.geometry.attributes.position.count;});
  return{calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles,vertices:totalVertices,scene:g.track.root.name,lamps};
 },shot);await page.waitForTimeout(250);await page.screenshot({path:`tmp/recoleta-${shot.name}.jpg`,type:'jpeg',quality:88});
 results.push({...shot,...state});console.log(JSON.stringify(results.at(-1)));
}
const drive=await page.evaluate(async()=>{
 const g=window.reviewGame,t=await import('/track.js'),at=t.sampleTrack(.055);g.player.root.position.copy(at.position);g.heading=at.heading;g.speed=0;
 g.keys.add('KeyW');const before=g.player.root.position.clone();
 for(let i=0;i<120;i++){g.time+=1/60;g.updatePlayer(1/60);g.updateRivals(1/60);g.updateItems(1/60);}
 g.keys.delete('KeyW');g.track.update(g.time,true,g.player.root.position);g.updateCamera(.016);g.renderFrame(0);
 return{distance:before.distanceTo(g.player.root.position),speed:g.speed,finite:g.player.root.position.toArray().every(Number.isFinite)};
});
results.push({drive});console.log(JSON.stringify({drive,errors}));
await writeFile('tmp/recoleta-verification.json',JSON.stringify({results,errors},null,2));
await browser.close();if(errors.length||!drive.finite||drive.distance<1)process.exitCode=1;
