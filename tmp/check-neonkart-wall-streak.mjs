import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try {
 const page=await browser.newPage({viewport:{width:900,height:500}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/wall-streak-review.html',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}#host{width:100vw;height:100vh}</style><div id="host"></div>'}));
 await page.goto('http://127.0.0.1:5177/wall-streak-review.html');
 await page.evaluate(async()=>{const {NeonKartGame}=await import('/NeonKartGame.js');window.g=new NeonKartGame(document.querySelector('#host'),()=>{});cancelAnimationFrame(g.frame);});
 await page.waitForFunction(()=>g.assetsSettled,null,{timeout:90000});
 const report=await page.evaluate(()=>{
  g.reset();g.mode='race';g.time=10;g.muted=false;
  const sounds=[];g.audio={play:(name)=>sounds.push(name),dispose:()=>{}};
  const steps=[];
  const hit=(time)=>{
   g.time=time;g.speed=28;g.heading=Math.PI/2;g.player.root.position.set(-29.9,0,0);
   g.updatePlayer(1/30);
   steps.push({count:g.wallHits.count,stun:g.collisions.remaining,health:g.health,sounds:[...sounds]});
  };
  for(let i=0;i<4;i++){
   g.player.root.position.set(-22,0,0);g.speed=0;g.updatePlayer(1/60);
   hit(11+i);
   for(let j=0;j<4;j++)g.updatePlayer(1/60);
  }
  g.wallHits.rearm(1);g.wallHits.hit(25,20);
  const before=g.wallHits.count;
  g.time=20;g.protection.reset();g.hurtFromRival({label:'DIABLO'},1,0);
  return {steps,before,after:g.wallHits.count,healthAfterRival:g.health};
 });
 console.log(JSON.stringify({report,errors}));
 assert.deepEqual(report.steps.map(s=>s.count),[1,2,3,0]);
 assert.deepEqual(report.steps.map(s=>s.stun>0),[false,false,false,true]);
 assert.equal(report.steps[3].sounds.filter(s=>s==='birds').length,1);
 assert.ok(report.steps.every(s=>s.health===3));
 assert.equal(report.before,1);assert.equal(report.after,0);assert.equal(report.healthAfterRival,2);
 assert.deepEqual(errors,[]);
 await page.evaluate(()=>g.dispose());
} finally {await browser.close();}
