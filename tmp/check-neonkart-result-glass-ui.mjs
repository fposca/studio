import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
 const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/__scene-city.png',r=>r.fulfill({path:'tmp/neonkart-jacarandas-avenue.png'}));
 await page.route('**/__scene-infernal.png',r=>r.fulfill({path:'tmp/neonkart-glass-infernal.png'}));
 await page.route('**/main.jsx*',async r=>{const response=await r.fetch();const original=await response.text();await r.fulfill({contentType:'application/javascript',body:original.slice(0,original.indexOf('import NeonKartApp'))+`
import {RaceResultPanel} from '/RacePanels.jsx';import '/neonkart.css';import '/race-panels.css';
const root=createRoot(document.getElementById('root'));
window.review=(circuit='city',mode='over')=>root.render(React.createElement('main',{className:'neonkart'+(circuit==='infernal'?' nk-infernal':''),style:{backgroundImage:'url(/__scene-'+circuit+'.png)',backgroundSize:'cover',backgroundPosition:'center'}},React.createElement('section',{className:'nk-overlay nk-end'},React.createElement('div',{className:'nk-overlay-scrim'}),React.createElement(RaceResultPanel,{state:{circuit,mode,time:91.3,score:2000,lap:2,lapsTotal:3,finish:'Sin energia. Volve a intentarlo.'},onRestart:()=>window.action='restart',onResume:()=>window.action='resume',onNextCircuit:()=>window.action='next'}))));window.review();
`});});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'networkidle'});
 console.log('diagnostic',JSON.stringify(await page.locator('.nk-race-panel').evaluate(p=>{const b=p.getBoundingClientRect(),s=getComputedStyle(p);return{rect:b.toJSON(),opacity:s.opacity,display:s.display,z:s.zIndex,visibility:s.visibility,center:document.elementsFromPoint(innerWidth/2,innerHeight/2).slice(0,6).map(e=>e.className)}})));
 for(const circuit of ['city','infernal']){
  await page.evaluate(circuit=>review(circuit,'over'),circuit);await page.screenshot({path:`tmp/neonkart-result-glass-${circuit}.png`,animations:'disabled'});
  for(const [width,height] of [[1280,800],[844,390],[740,360],[390,844],[360,640]]){
   await page.setViewportSize({width,height});
   for(const mode of ['over','win','pause']){
    await page.evaluate(({circuit,mode})=>review(circuit,mode),{circuit,mode});
    await page.waitForFunction(({circuit,mode})=>{const p=document.querySelector('.nk-race-panel');return p?.dataset.circuit===circuit&&p.classList.contains(mode==='pause'?'nk-race-paused':mode==='win'?'nk-race-won':'nk-race-over')},{circuit,mode});await page.locator('.nk-race-panel').evaluate(p=>p.getAnimations().forEach(a=>a.finish()));
    const actual=await page.locator('.nk-race-panel').evaluate(p=>{const s=getComputedStyle(p),b=p.getBoundingClientRect(),g=getComputedStyle(p.querySelector('.nk-race-glass'));return{width:b.width,height:b.height,x:b.x,y:b.y,right:b.right,bottom:b.bottom,overflow:p.scrollWidth>p.clientWidth,opacity:s.opacity,accent:s.getPropertyValue('--race-accent').trim(),blur:g.backdropFilter,label:p.querySelector('.nk-race-topline b').textContent};});
    assert.ok(actual.width>300&&actual.height>200&&actual.x>=0&&actual.y>=0&&actual.right<=width&&actual.bottom<=height&&!actual.overflow,JSON.stringify({circuit,mode,width,height,actual}));assert.equal(actual.opacity,'1');assert.equal(actual.accent,circuit==='city'?'#c59aff':'#ff7078');assert.ok(actual.blur.includes('16px'));
    await page.getByRole('button',{name:mode==='pause'?/^CONTINUAR/:/^REINICIAR CARRERA/}).evaluate(button=>{const r=button.getBoundingClientRect();const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(!button.contains(target))throw new Error('Button obstructed');button.click();});assert.equal(await page.evaluate(()=>action),mode==='pause'?'resume':'restart');
   }
  }
  await page.setViewportSize({width:1280,height:800});
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({states:30,actions:'restart/resume',errors}));
}finally{await browser.close();}
