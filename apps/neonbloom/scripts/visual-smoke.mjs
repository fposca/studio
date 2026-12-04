import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const label=process.argv[2]||'after';
const touch=process.argv.includes('--touch');
const destination='test-results/neonbloom-'+label;
await mkdir(destination,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,hasTouch:touch});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try {
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForSelector('.bloom-hud',{timeout:90000});
  const stats=await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);
    g.state.notice='';g.emit();g.frame(.016);g.renderer.render(g.scene,g.camera);
    const lights=[];g.scene.traverse(o=>{if(o.isLight)lights.push({type:o.type,shadow:o.castShadow,intensity:o.intensity,mapSize:o.castShadow?o.shadow.mapSize.toArray():undefined});});
    return {render:{...g.renderer.info.render},memory:{...g.renderer.info.memory},lights,shadows:g.renderer.shadowMap.enabled};
  });
  await page.screenshot({path:destination+'/third.jpg',type:'jpeg',quality:78});
 await page.evaluate(()=>{const g=window.__neonBloomGame;g.orbitDistance=11.5;g.updateCamera(0,0);g.renderer.render(g.scene,g.camera);});
 await page.screenshot({path:destination+'/zoom-out.jpg',type:'jpeg',quality:78});
 await page.evaluate(()=>{const g=window.__neonBloomGame;g.orbitDistance=4.4;g.updateCamera(0,0);});
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.setView('first');g.frame(.016);g.renderer.render(g.scene,g.camera);});
  await page.screenshot({path:destination+'/first.jpg',type:'jpeg',quality:78});
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.setView('third');g.hero.root.position.set(3.6,0,8);g.hero.heading=-.75;g.frame(.016);g.renderer.render(g.scene,g.camera);});
  await page.screenshot({path:destination+'/furniture.jpg',type:'jpeg',quality:78});
  await page.evaluate(()=>{const g=window.__neonBloomGame;g.startStage(1);g.state.notice='';g.emit();g.frame(.016);g.renderer.render(g.scene,g.camera);});
 await page.screenshot({path:destination+'/storage.jpg',type:'jpeg',quality:78});
 console.log(JSON.stringify({label,touch,stats,errors},null,2));
  if(errors.length)process.exitCode=1;
}finally{await browser.close();}
