import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
for(const mobile of [true]){
 const page=await browser.newPage({viewport:mobile?{width:800,height:360}:{width:1365,height:768},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/iniciar carrera/i}).click({timeout:60000});
 await page.waitForTimeout(500);
 await page.screenshot({path:`tmp/neonkart-ui-${mobile?'mobile':'desktop'}.png`});
 const buttons=await page.locator('.nk-hud-actions button').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};}));
 for(const b of buttons){assert.ok(b.x>=0&&b.y>=0&&b.right<=(mobile?800:1365)&&b.bottom<=(mobile?360:768));}
 await page.getByRole('button',{name:/cambiar vista/i}).click();
 await page.waitForFunction(()=>document.querySelector('.nk-camera-button')?.getAttribute('aria-pressed')==='true');
 await page.getByRole('button',{name:/centrar/i}).click();
 if(mobile){
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:370,y:180}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:550,y:190}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForFunction(()=>document.querySelector('.nk-camera-button')?.textContent.includes('LIBRE'));
  await page.getByRole('button',{name:/centrar/i}).click();
  const gas=await page.getByRole('button',{name:'Acelerar',exact:true}).boundingBox();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:gas.x+gas.width/2,y:gas.y+gas.height/2}]});
  await page.waitForFunction(()=>Number(document.querySelector('.nk-speed strong').textContent)>0);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 } else {
  await page.mouse.move(650,450);await page.mouse.down();await page.mouse.move(850,450,{steps:6});await page.mouse.up();
  await page.waitForFunction(()=>document.querySelector('.nk-camera-button')?.textContent.includes('LIBRE'));
 }
 console.log(JSON.stringify({mobile,buttons:buttons.length,touchControls:await page.locator('.nk-touch:visible .nk-control').count(),errors}));
 assert.deepEqual(errors,[]);await page.close();
}
await browser.close();
