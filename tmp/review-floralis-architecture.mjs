import { chromium } from '@playwright/test';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1365,height:768},deviceScaleFactor:1}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
await page.getByRole('button',{name:/08.*FLORALIS/i}).click();
await page.getByRole('button',{name:/INICIAR CARRERA/i}).click({timeout:90000});
await page.evaluate(async()=>{
  const n=document.querySelector('main.neonkart');let f=n[Object.keys(n).find(k=>k.startsWith('__reactFiber$'))],g;
  while(f&&!g){for(let h=f.memoizedState;h&&typeof h==='object';h=h.next)if(h.memoizedState?.current?.player?.root)g=h.memoizedState.current;f=f.return;}
  cancelAnimationFrame(g.frame);await g.track.ready;
  const url=performance.getEntriesByType('resource').find(r=>r.name.includes('/track.js'))?.name;
  window.reviewTrack=await import(url);window.reviewGame=g;
  g.mode='race';g.countdownRemaining=g.goRemaining=0;g.emit();
});
await page.addStyleTag({content:'.nk-countdown{display:none!important}'});
const stats=[];
for(const [name,t,detail] of [['largada',.99],['facultad',.22,'faculty'],['edificios',.16,'buildings'],['lateral',.22,'facultySide']]){
  stats.push(await page.evaluate(({name,t,detail})=>{
    const g=window.reviewGame,track=window.reviewTrack,at=track.sampleTrack(t);g.player.root.position.copy(at.position);g.heading=at.heading;g.player.root.rotation.y=at.heading;
    g.cameraRig.reset(at.heading);if(detail==='cockpit')g.cameraRig.setCockpit();g.track.update(14,true,g.player.root.position);g.updateCamera(.016);
    if(detail==='faculty'){g.camera.position.set(0,8,-112);g.camera.lookAt(0,16,-183);}
    if(detail==='buildings'){g.camera.position.set(-118,9,-193);g.camera.lookAt(-155,22,-267);}
    if(detail==='facultySide'){g.camera.position.set(97,8,-162);g.camera.lookAt(69,16,-207);}
    g.emit();
    g.renderFrame(0);return {name,camera:g.camera.position.toArray(),calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles};
  },{name,t,detail}));
  await page.evaluate(async()=>{for(let i=0;i<4;i++){await new Promise(requestAnimationFrame);window.reviewGame.renderFrame(0);}});
  await page.screenshot({path:`tmp/floralis-architecture-final-${name}.jpg`,type:'jpeg',quality:85});
}
await page.setViewportSize({width:844,height:390});
stats.push(await page.evaluate(()=>{
  const g=window.reviewGame;g.setGraphics({...g.graphics,mode:'low',shadows:'off'});const at=window.reviewTrack.sampleTrack(.075);
  g.player.root.position.copy(at.position);g.heading=at.heading;g.cameraRig.reset(at.heading);g.track.update(14,true,g.player.root.position);g.updateCamera(.016);g.renderFrame(0);
  return {name:'low',calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles};
}));
await page.screenshot({path:'tmp/floralis-architecture-final-low.jpg',type:'jpeg',quality:85});
console.log(JSON.stringify({errors,stats}));await browser.close();if(errors.length)process.exitCode=1;
