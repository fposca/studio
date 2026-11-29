import { chromium } from '@playwright/test';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1365,height:768},deviceScaleFactor:1}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try{
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/11.*PUERTO MADRYN/i}).click();
  await page.screenshot({path:'tmp/puerto-madryn-menu.jpg',type:'jpeg',quality:84});
  await page.getByRole('button',{name:/INICIAR CARRERA/i}).click({timeout:90000});
  const data=await page.evaluate(async()=>{
    const n=document.querySelector('main.neonkart');let f=n[Object.keys(n).find(k=>k.startsWith('__reactFiber$'))],g;
    while(f&&!g){for(let h=f.memoizedState;h&&typeof h==='object';h=h.next)if(h.memoizedState?.current?.player?.root)g=h.memoizedState.current;f=f.return;}
    cancelAnimationFrame(g.frame);await g.track.ready;
    const url=performance.getEntriesByType('resource').find(r=>r.name.includes('/track.js'))?.name;
    window.reviewTrack=await import(url);window.reviewGame=g;
    g.mode='race';g.countdownRemaining=g.goRemaining=0;g.emit();
    const names=[];g.track.root.traverse(o=>{if(o.name&&/Ballena|Pingüino|Lobo marino|Golfo|Meta de largada/.test(o.name))names.push(o.name);});
    return {circuit:g.circuit,trackLength:window.reviewTrack.TRACK_LENGTH,sceneObjects:names.slice(0,30)};
  });
  await page.addStyleTag({content:'.nk-countdown{display:none!important}'});
  const stats=[];
  for(const [name,t] of [['start',.99],['coast',.05],['wildlife',.14],['town',.68]]){
    stats.push(await page.evaluate(({name,t})=>{
      const g=window.reviewGame,at=window.reviewTrack.sampleTrack(t);g.player.root.position.copy(at.position);g.heading=at.heading;g.player.root.rotation.y=at.heading;g.cameraRig.reset(at.heading);g.track.update(15,true,g.player.root.position);g.updateCamera(.016);g.emit();g.renderFrame(0);
      return {name,calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles};
    },{name,t}));
    await page.screenshot({path:`tmp/puerto-madryn-${name}.jpg`,type:'jpeg',quality:83});
  }
  console.log(JSON.stringify({errors,data,stats}));if(errors.length)process.exitCode=1;
}finally{await browser.close();}
