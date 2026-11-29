import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const report=[],errors=[];
try {
 const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1,reducedMotion:'reduce'});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/NeonKartGame.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;').replace('antialias: true, powerPreference:','antialias: true, preserveDrawingBuffer: true, powerPreference:')});});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:120000});
 for(const circuit of ['city','infernal']){
  if(circuit==='infernal'){
   await page.evaluate(()=>{g.mode='win';g.emit();window.previousGame=g;});
   await page.getByRole('button',{name:/SIGUIENTE NIVEL/}).click();
   await page.waitForFunction(()=>g!==previousGame&&g.assetsSettled,null,{timeout:120000});
  }
  await page.getByRole('button',{name:/iniciar carrera/i}).click();
  await page.evaluate(()=>{cancelAnimationFrame(g.frame);g.countdownTrack.stop();g.mode='over';g.resumeMode='race';g.time=91.3;g.score=2000;g.lap=2;g.countdownRemaining=0;g.goRemaining=0;g.finish='Sin energia. Volve a intentarlo.';g.updateCamera(.1);g.track.update(8,true,g.player.root.position);g.scene.updateMatrixWorld(true);g.renderFrame(.1);g.emit();});
  await page.locator('.nk-race-panel').waitFor();await page.waitForTimeout(450);
  await page.screenshot({path:`tmp/neonkart-glass-${circuit}.png`,timeout:60000,animations:'disabled'});
  for(const mode of ['over','win','pause']){
   await page.evaluate(mode=>{g.mode=mode;g.emit();},mode);
   const state=await page.locator('.nk-race-panel').evaluate(panel=>{const s=getComputedStyle(panel),glass=getComputedStyle(panel.querySelector('.nk-race-glass')),button=getComputedStyle(panel.querySelector('.nk-primary'));return{circuit:panel.dataset.circuit,accent:s.getPropertyValue('--race-accent').trim(),glass:glass.backgroundImage,blur:glass.backdropFilter,button:button.backgroundImage,label:panel.querySelector('.nk-race-topline b').textContent};});
   assert.equal(state.circuit,circuit);assert.equal(state.accent,circuit==='city'?'#c59aff':'#ff7078');assert.ok(state.blur.includes('16px'));assert.ok(state.glass.includes('0.62')||state.glass.includes('0.6'));assert.ok(state.label.includes(circuit==='city'?'BA':'INFRAMUNDO'));report.push({mode,...state});
  }
  for(const [width,height] of []){
   await page.setViewportSize({width,height});
   for(const mode of ['over','win','pause']){
    await page.evaluate(mode=>{g.mode=mode;g.emit();},mode);
    const dimensions=await page.locator('.nk-race-panel').evaluate(p=>{const b=p.getBoundingClientRect(),h=p.querySelector('h2').getBoundingClientRect();return{x:b.x,y:b.y,right:b.right,bottom:b.bottom,width:innerWidth,height:innerHeight,overflow:p.scrollWidth>p.clientWidth,titleRight:h.right};});
    assert.ok(dimensions.x>=0&&dimensions.y>=0&&dimensions.right<=width&&dimensions.bottom<=height&&!dimensions.overflow,JSON.stringify({circuit,mode,dimensions}));
   }
  }
  await page.setViewportSize({width:1280,height:800});
  if(circuit==='city')await page.evaluate(()=>{g.mode='win';g.emit();});
 }
 await page.getByRole('button',{name:/^CONTINUAR/}).click();assert.equal(await page.evaluate(()=>g.mode),'race');
 assert.deepEqual(errors,[]);await writeFile('tmp/neonkart-glass-review.json',JSON.stringify({report,errors},null,2));console.log(JSON.stringify({states:report.map(r=>({mode:r.mode,circuit:r.circuit,accent:r.accent,blur:r.blur,label:r.label})),errors}));
}finally{await browser.close();}
