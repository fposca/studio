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
    await page.screenshot({path:`tmp/puerto-streets-${mode}.jpg`,type:'jpeg',quality:88});
  }
  for(const [name,pos,target] of [
    ['gate',[-132,4.5,50],[-135,6.4,20]],
    ['gate-side',[-111,4.5,44],[-138,5.4,20]],
    ['pavement',[-153,2,69],[-154,1.4,43]],
    ['lantern',[-153,4.6,29],[-155,6.4,14]]
  ]){
    await page.evaluate(({pos,target})=>{const g=window.g;g.camera.position.set(...pos);g.camera.lookAt(...target);g.renderFrame(0);},{pos,target});
    await page.screenshot({path:`tmp/puerto-streets-${name}.jpg`,type:'jpeg',quality:90});
  }
  const sequence=await page.evaluate(()=>{
    const g=window.g,result=[];
    for(const value of [3,2,1,null]){
      g.track.update(0,value===null,g.player.root.position,value);
      const lights=[];g.track.root.traverse(o=>{if(o.name.startsWith('Lente del '))lights.push({color:o.material.color.getHexString(),lit:o.material.emissiveIntensity>0});});
      result.push({countdown:value,lights});
    }return result;
  });
  if(sequence.some((s,i)=>s.lights.length!==3||s.lights.filter(l=>l.lit).length!==Math.min(3,i+1)))throw new Error('Start light sequence is incorrect');
  console.log(JSON.stringify({errors:[...errors],stats,sequence}));
  if(errors.size)process.exitCode=1;
}finally{await browser.close();}
