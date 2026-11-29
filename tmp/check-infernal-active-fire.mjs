import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:810},deviceScaleFactor:1});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;window.sampleTrackGame=sampleTrack;window.trackMetrics=()=>({length:TRACK_LENGTH,width:TRACK_WIDTH});')});});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/02 INFRAMUNDO/i}).click();
 await page.waitForFunction(()=>window.g?.circuit==='infernal'&&window.g?.assetsSettled,null,{timeout:90000});
 await page.screenshot({path:'tmp/neonkart-level2-menu-final.png'});
 await page.getByRole('button',{name:/iniciar carrera/i}).click();
 const run=await page.evaluate(()=>{
  cancelAnimationFrame(g.frame);g.reset();g.mode='race';g.time=5;
  const length=trackMetrics().length,position=sampleTrackGame(.12-18/length),target=sampleTrackGame(.12);
  g.player.root.position.copy(position.position);g.heading=target.heading;
  g.hazards.time=1.4;g.hazards.balls[0].age=.7;
  for(const b of g.hazards.balls.slice(1))b.age=3;
  for(let i=0;i<8;i++){g.hazards.update(.025,[]);g.items.effects.update(.025);}
  g.track.update(g.time+3,true,g.player.root.position);g.updateCamera(.05);g.emit();g.renderFrame(.05);
  return{circuit:g.circuit,length,width:trackMetrics().width,sky:g.scene.background?.isTexture,citadel:!!g.track.root.getObjectByName('Ciudadela carmesí / escenario original'),jets:g.hazards.geysers.filter(j=>j.active).length,balls:g.hazards.balls.filter(b=>b.root.visible).length};
 });
 assert.ok(run.length>1800);assert.equal(run.width,22);assert.equal(run.citadel,true);assert.ok(run.jets>0&&run.balls>0);
 await page.screenshot({path:'tmp/infernal-realistic-active-fire.png'});
 await page.evaluate(()=>{g.mode='menu';g.emit();});
 await page.getByRole('button',{name:/01 9 DE JULIO/i}).click();
 await page.waitForFunction(()=>window.g?.circuit==='city'&&window.g?.assetsSettled,null,{timeout:90000});
 const back=await page.evaluate(()=>({circuit:g.circuit,length:trackMetrics().length,width:trackMetrics().width,city:g.city.colliders.length}));
 assert.equal(back.circuit,'city');assert.equal(back.width,16);assert.ok(back.length<800&&back.city>0);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({run,back,errors}));await page.close();
}finally{await browser.close();}
