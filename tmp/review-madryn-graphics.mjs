import { chromium } from '@playwright/test';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try{
  await page.addInitScript(()=>localStorage.setItem('neonkart.graphics.v1',JSON.stringify({mode:'high',resolution:100,shadows:'on',driverCamera:false})));
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/11.*PUERTO MADRYN/i}).click();
  await page.getByRole('button',{name:/INICIAR CARRERA/i}).click({timeout:90000});
  await page.evaluate(async()=>{
    const n=document.querySelector('main.neonkart');let f=n[Object.keys(n).find(k=>k.startsWith('__reactFiber$'))],g;
    while(f&&!g){for(let h=f.memoizedState;h&&typeof h==='object';h=h.next)if(h.memoizedState?.current?.player?.root)g=h.memoizedState.current;f=f.return;}
    cancelAnimationFrame(g.frame);await g.track.ready;
    window.reviewTrack=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/track.js')).name);window.reviewGame=g;
    g.mode='race';g.countdownRemaining=g.goRemaining=0;g.emit();
  });
  await page.addStyleTag({content:'.nk-countdown,.nk-driver-camera{display:none!important}'});
  const stats=[];
  for(const shot of [
    {name:'gate',t:.973},
    {name:'gate-side',t:.99,camera:[196,5.4,62],target:[175,5.5,40]},
    {name:'sea',t:.07,camera:[215,5,-65],target:[279,-.1,-102]},
    {name:'shore',t:.07,camera:[237,3,-80],target:[267,-1,-110]},
    {name:'low',t:.99,low:true},
  ]){
    stats.push(await page.evaluate(shot=>{
      const g=window.reviewGame,at=window.reviewTrack.sampleTrack(shot.t);g.player.root.position.copy(at.position);g.heading=at.heading;g.player.root.rotation.y=at.heading;g.cameraRig.reset(at.heading);
      if(shot.low){g.graphics.mode='low';g.graphics.shadows='off';g.applyGraphics();}
      g.track.update(20,true,g.player.root.position);g.updateCamera(.016);
      if(shot.camera){g.camera.position.set(...shot.camera);g.camera.lookAt(...shot.target);}
      g.emit();g.renderFrame(0);
      return {name:shot.name,calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles,tier:g.graphicsTier,aspect:g.camera.aspect};
    },shot));
    await page.screenshot({path:`tmp/madryn-detail-${shot.name}.jpg`,type:'jpeg',quality:88});
  }
  console.log(JSON.stringify({errors,stats}));if(errors.length)process.exitCode=1;
}finally{await browser.close();}
