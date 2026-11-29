import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1365,height:768}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try {
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/09.*7 LAGOS/i}).click();await page.getByRole('button',{name:/INICIAR CARRERA/i}).click({timeout:90000});
  await page.evaluate(async()=>{
    const n=document.querySelector('main.neonkart');let f=n[Object.keys(n).find(k=>k.startsWith('__reactFiber$'))],g;
    while(f&&!g){for(let h=f.memoizedState;h&&typeof h==='object';h=h.next)if(h.memoizedState?.current?.player?.root)g=h.memoizedState.current;f=f.return;}
    cancelAnimationFrame(g.frame);await g.modelPromise;await g.track.ready;window.g=g;
    window.track=await import(performance.getEntriesByType('resource').find(r=>r.name.includes('/track.js')).name);
    g.setGraphics({...g.graphics,mode:'high',shadows:'on'});g.mode='race';g.countdownRemaining=g.goRemaining=0;g.emit();
  });
  await page.addStyleTag({content:'.nk-countdown{display:none!important}'});
  const stats=[];
  for(const name of ['ruta','arbol','ladera','lago']){
    stats.push(await page.evaluate(name=>{
      const g=window.g,at=window.track.sampleTrack(name==='lago'?.06:.32);g.player.root.position.copy(at.position);g.heading=at.heading;g.player.root.rotation.y=at.heading;g.cameraRig.reset(at.heading);g.track.update(20,true,g.player.root.position);g.updateCamera(.016);
      if(name==='arbol'){
        const forest=g.track.root.getObjectByName('Siete Lagos / bosque con ramas y copas en 3D');let tree,best=Infinity;
        forest.traverse(m=>{if(!m.isInstancedMesh||!m.parent.visible||!m.material.map?.image?.src?.includes('cypress'))return;
          const data=m.instanceMatrix.array;for(let i=0;i<m.count;i++){const o=i*16,x=data[o+12],y=data[o+13],z=data[o+14],d=(x-at.position.x)**2+(z-at.position.z)**2;if(d<best){best=d;tree={x,y,z,height:Math.hypot(data[o],data[o+1],data[o+2])};}}
        });
        if(!tree)throw Error('Detailed tree missing');const dx=at.position.x-tree.x,dz=at.position.z-tree.z,d=Math.hypot(dx,dz);
        g.camera.position.set(tree.x+dx/d*tree.height*.95,tree.y+tree.height*.43,tree.z+dz/d*tree.height*.95);g.camera.lookAt(tree.x,tree.y+tree.height*.52,tree.z);
      }
      if(name==='lago'){g.camera.position.set(-170,7,42);g.camera.lookAt(-110,15,0);}
      if(name==='ladera'){g.camera.position.set(10,25,-170);g.camera.lookAt(80,108,-480);}
      g.renderFrame(0);return {name,calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles};
    },name));
    await page.screenshot({path:`tmp/patagonia-v3-${name}.jpg`,type:'jpeg',quality:90});
  }
  const quality=await page.evaluate(()=>{
    const g=window.g,forest=g.track.root.getObjectByName('Siete Lagos / bosque con ramas y copas en 3D');
    const count=()=>{let n=0;for(const child of forest.children)if(child.visible)child.traverse(o=>{if(o.isInstancedMesh)n+=o.geometry.index.count/3*o.count;});return n;};
    const high=count();g.setGraphics({...g.graphics,mode:'low',shadows:'off'});g.track.update(21,true,g.player.root.position);g.renderFrame(0);return {high,low:count()};
  });
  assert.ok(quality.low<quality.high,'Low quality should reduce nearby branch geometry');
  await page.setViewportSize({width:844,height:390});await page.evaluate(()=>{const g=window.g;g.updateCamera(.016);g.renderFrame(0);});
  await page.screenshot({path:'tmp/patagonia-v3-low.jpg',type:'jpeg',quality:85});
  await page.evaluate(()=>window.g.dispose());assert.deepEqual(errors,[]);console.log(JSON.stringify({errors,stats,quality,disposed:true}));
}finally{await browser.close();}
