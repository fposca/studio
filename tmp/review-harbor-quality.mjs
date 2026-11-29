import { chromium } from '@playwright/test';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1365,height:768}}),errors=new Set();
page.on('pageerror',e=>errors.add(e.message));
page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|shader error/i.test(m.text()))errors.add(m.text());});
try{
  await page.goto('http://127.0.0.1:5177/');
  await page.getByRole('button',{name:/10.*PUERTO MADERO/i}).click();
  await page.getByRole('button',{name:/INICIAR CARRERA/i}).click({timeout:90000});
  await page.evaluate(async()=>{
    const n=document.querySelector('main.neonkart');let f=n[Object.keys(n).find(k=>k.startsWith('__reactFiber$'))],g;
    while(f&&!g){for(let h=f.memoizedState;h&&typeof h==='object';h=h.next)if(h.memoizedState?.current?.player?.root)g=h.memoizedState.current;f=f.return;}
    cancelAnimationFrame(g.frame);await g.track.ready;window.g=g;
    g.mode='race';g.countdownRemaining=g.goRemaining=0;g.emit();
    window.track=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/track.js')).name);
  });
  await page.addStyleTag({content:'.nk-countdown{display:none!important}'});
  const stats=[];
  for(const mode of ['high','low','high']){
    if(mode==='low')await page.setViewportSize({width:844,height:390});
    else await page.setViewportSize({width:1365,height:768});
    stats.push(await page.evaluate(async mode=>{
      const g=window.g;g.setGraphics({...g.graphics,mode});
      const at=window.track.sampleTrack(.99);g.player.root.position.copy(at.position);g.heading=at.heading;g.player.root.rotation.y=at.heading;
      g.cameraRig.reset(at.heading);g.track.update(15,true,g.player.root.position);g.updateCamera(.016);
      g.renderFrame(0);g.renderFrame(0);g.emit();
      const details=[];g.track.root.traverse(o=>{if(o.userData.sceneryManaged)details.push(o);});
      return {mode,calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles,activeDetails:details.filter(o=>o.visible).length,totalDetails:details.length};
    },mode));
    await page.screenshot({path:`tmp/puerto-madero-${mode}-final.jpg`,type:'jpeg',quality:88});
  }
  await page.evaluate(()=>{const g=window.g;g.track.update(16,true,g.player.root.position);g.camera.position.set(-136,12,-38);g.camera.lookAt(12,15,-86);g.renderFrame(0);});
  await page.screenshot({path:'tmp/puerto-madero-water-final.jpg',type:'jpeg',quality:90});
  console.log(JSON.stringify({errors:[...errors],stats}));
  if(errors.size)process.exitCode=1;
}finally{await browser.close();}
