import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
for(const mobile of [true]){
 const page=await browser.newPage({viewport:mobile?{width:800,height:360}:{width:1365,height:768},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/iniciar carrera/i}).click({timeout:60000});
 await page.getByRole('button',{name:/cambiar vista/i}).click();
 await page.waitForFunction(()=>document.querySelector('.neonkart.nk-cockpit'));
 assert.equal(await page.locator('.nk-speed').isVisible(),false);
 const buttons=await page.locator('.nk-hud-actions button').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};}));
 for(const b of buttons)assert.ok(b.x>=0&&b.y>=0&&b.right<=(mobile?800:1365)&&b.bottom<=(mobile?360:768));
 if(mobile){
  const cdp=await page.context().newCDPSession(page);
  const gas=await page.getByRole('button',{name:'Acelerar',exact:true}).boundingBox();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:gas.x+gas.width/2,y:gas.y+gas.height/2}]});
  await page.waitForFunction(()=>Number(document.querySelector('.nk-speed strong').textContent)>10);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:420,y:110}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:500,y:110}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.ok(await page.locator('.neonkart.nk-cockpit').count());
  await page.getByRole('button',{name:/centrar/i}).click();await page.waitForTimeout(1500);
 }else{
  await page.keyboard.down('KeyW');await page.waitForFunction(()=>Number(document.querySelector('.nk-speed strong').textContent)>25);await page.keyboard.up('KeyW');
 }
 await page.screenshot({path:`tmp/neonkart-cockpit-ui-${mobile?'mobile':'desktop'}.png`});
 await page.getByRole('button',{name:/pausa/i}).click();assert.ok(await page.getByRole('button',{name:'CONTINUAR',exact:false}).isVisible());
 await page.getByRole('button',{name:'CONTINUAR',exact:false}).click();
 assert.ok(await page.locator('.neonkart.nk-cockpit').count());
 await page.getByRole('button',{name:/cambiar vista/i}).click();
 await page.waitForFunction(()=>document.querySelector('.nk-camera-button')?.textContent.includes('FRONTAL'));
 assert.equal(await page.locator('.nk-speed').isVisible(),true);
 await page.getByRole('button',{name:/cambiar vista/i}).click();
 await page.waitForFunction(()=>document.querySelector('.nk-camera-button')?.textContent.includes('CÁMARA'));
 console.log(JSON.stringify({mobile,buttons:buttons.length,touchControls:await page.locator('.nk-touch:visible .nk-control').count(),errors}));
 assert.deepEqual(errors,[]);await page.close();
}
await browser.close();
