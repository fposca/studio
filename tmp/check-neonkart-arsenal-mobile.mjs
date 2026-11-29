import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try {
 const page=await browser.newPage({viewport:{width:1143,height:515},hasTouch:true,isMobile:true,deviceScaleFactor:1}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/NeonKartGame.js*',async route=>{
  const response=await route.fetch();
  await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState; window.testKart=this;')});
 });
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.testKart?.items);
 await page.evaluate(()=>{const g=window.testKart;cancelAnimationFrame(g.frame);g.mode='race';g.items.inventory.award('water',3);g.items.inventory.award('bazooka',3);g.emit();});
 const result=await page.evaluate(()=>{
  const selector=document.querySelector('.nk-weapon-selector.is-mobile'),fire=document.querySelector('.nk-fire');
  const a=selector?.getBoundingClientRect(),b=fire?.getBoundingClientRect();
  return {selector:!!selector,buttons:selector?.querySelectorAll('button').length,rect:a&&{x:a.x,y:a.y,right:a.right,bottom:a.bottom},fire:b&&{top:b.top,right:b.right},width:innerWidth};
 });
 await page.screenshot({path:'tmp/neonkart-arsenal-mobile.jpg',type:'jpeg',quality:65});
 assert.equal(result.selector,true);assert.equal(result.buttons,2);assert.ok(result.rect.bottom<result.fire.top);assert.ok(result.rect.right<=result.width);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({result,errors},null,2));
 await page.close();
}finally{await browser.close();}
