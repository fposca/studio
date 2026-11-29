import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const reports=[];
for(const mobile of [true]){
 const width=mobile?800:1365,height=mobile?360:768;
 const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
 // Expose the real instance only in the test response; production code is untouched.
 await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();let body=await response.text();body=body.replace('this.container = container; this.onState = onState;', 'this.container = container; this.onState = onState; window.g = this;');await route.fulfill({response,body});});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/iniciar carrera/i}).click({timeout:60000});
 await page.evaluate(()=>{
  cancelAnimationFrame(g.frame);g.reset();g.mode='race';g.items.inventory.bag=['water'];const box=g.items.crates[1];
  g.player.root.position.set(box.x,0,box.z+2);g.speed=16;g.setControl('gas',true);g.setControl('jump',true);
  for(let i=0;i<9;i++){g.time+=1/60;g.items.tick(1/60);g.updatePlayer(1/60);g.updateItems(1/60);g.updateCamera(1/60);}
  g.setControl('gas',false);g.setControl('jump',false);
  g.emit();g.renderer.render(g.scene,g.camera);
 });
 await page.waitForFunction(()=>document.querySelector('.nk-item-card')?.textContent.includes('3 disparos'));
 assert.equal(await page.locator('.nk-item-ready').count(),1);
 if(mobile){
  const fire=page.getByRole('button',{name:'Disparar arma',exact:true});const box=await fire.boundingBox();assert.ok(box);
  const controls=await page.locator('.nk-touch-right .nk-control:not(.nk-fire)').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}}));
  for(const c of controls)assert.ok(box.y+box.height<=c.y||box.x+box.width<=c.x||box.x>=c.right);
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
  await page.evaluate(()=>g.updateItems(1/60));
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.evaluate(()=>g.updateItems(1/60));
 }else await page.getByRole('button',{name:'Disparar PULSO DE AGUA',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.nk-item-card')?.textContent.includes('2 disparos'));
 await page.evaluate(()=>{
  const reward=g.items.inventory.award('boost',g.health);g.receiveItem(reward);g.items.tick(.5);g.updateCamera(.05);g.updateItems(.05);g.emit();g.renderer.render(g.scene,g.camera);
 });
 await page.waitForFunction(()=>document.querySelector('.nk-boost')?.textContent.includes('5.5'));
 const boxes=await page.locator('.nk-item-card,.nk-boost').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}}));
 for(const b of boxes)assert.ok(b.x>=0&&b.y>=0&&b.right<=width&&b.bottom<=height);
 const notice=await page.locator('.nk-flash').boundingBox();for(const b of boxes)assert.ok(notice.y>=b.bottom||notice.y+notice.height<=b.y||notice.x>=b.right||notice.x+notice.width<=b.x);
 await page.screenshot({path:`tmp/neonkart-items-ui-${mobile?'mobile':'desktop'}.png`});
 await page.getByRole('button',{name:/pausar carrera/i}).click();
 const paused=await page.evaluate(()=>{const before=g.items.inventory.weapon.ammo;const fired=g.fireWeapon();return {before,after:g.items.inventory.weapon.ammo,fired,boost:g.items.inventory.boostRemaining};});
 assert.equal(paused.before,paused.after);assert.equal(paused.fired,false);assert.equal(paused.boost,5.5);
 await page.getByRole('button',{name:/continuar/i}).click();
 await page.getByRole('button',{name:/cambiar vista/i}).click();
 await page.evaluate(()=>{for(let i=0;i<80;i++)g.updateCamera(1/60);g.renderer.render(g.scene,g.camera);});
 assert.equal(await page.evaluate(()=>g.cameraRig.mode),'cockpit');
 assert.equal(await page.locator('.nk-speed').isVisible(),false);
 await page.screenshot({path:`tmp/neonkart-items-cockpit-${mobile?'mobile':'desktop'}.png`});
 reports.push({mobile,ammo:await page.evaluate(()=>g.items.inventory.weapon.ammo),boxes,paused,errors});assert.deepEqual(errors,[]);
 await page.evaluate(()=>g.dispose());await page.close();
}
const page=await browser.newPage();await page.goto('http://127.0.0.1:5177/');
const sounds=await page.evaluate(async()=>{
 const {KartAudio}=await import('/KartAudio.js');const results={};
 for(const event of ['pickup','boost','fire','water','shrapnel','weaponHit']){
  const context=new OfflineAudioContext(1,22050,22050),sound=new KartAudio(context);
  sound.update({enabled:true,running:false});sound.play(event);const buffer=await context.startRendering(),samples=buffer.getChannelData(0);
  let peak=0,energy=0;for(const value of samples){peak=Math.max(peak,Math.abs(value));energy+=value*value;}
  results[event]={peak,rms:Math.sqrt(energy/samples.length)};sound.dispose();
 }
 return results;
});for(const sound of Object.values(sounds)){assert.ok(sound.peak>.005);assert.ok(sound.peak<1);}
await writeFile('tmp/neonkart-items-ui-review.json',JSON.stringify({reports,sounds},null,2));console.log(JSON.stringify({reports,sounds},null,2));await browser.close();
