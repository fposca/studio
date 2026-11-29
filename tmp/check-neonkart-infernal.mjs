import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
for(const [name,width,height,mobile] of [['desktop',1440,810,false],['mobile',800,360,true]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;')});});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/02 INFRAMUNDO/i}).click();
 await page.waitForFunction(()=>window.g?.circuit==='infernal'&&window.g?.assetsSettled,null,{timeout:90000});
 console.log(name,'loaded',await page.evaluate(()=>({circuit:g.circuit,length:g.track.root.children.length,trackLength:g.onState?null:null,ready:g.assetsSettled,city:g.track.root.name,background:g.scene.background?.isTexture,ground:g.track.root.getObjectByName('Pista ancha / piedra del Inframundo')?.geometry.attributes.position.count})),errors);
 await page.screenshot({path:`tmp/neonkart-infernal-menu-${name}.png`});
 await page.getByRole('button',{name:/iniciar carrera/i}).click();
 await page.waitForTimeout(800);
 await page.screenshot({path:`tmp/neonkart-infernal-start-${name}.png`});
 console.log(name,'started',await page.evaluate(()=>({mode:g.mode,player:g.player.root.position.toArray(),heading:g.heading,balls:g.hazards.balls.map(b=>b.root.visible),pools:g.hazards.pools.length,geysers:g.hazards.geysers.length,rank:g.karts.length})),errors);
 await page.close();
}
await browser.close();
