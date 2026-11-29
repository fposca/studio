import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const report=[],errors=[];
async function setup(mobile){
 const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1440,height:810},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/NeonKartGame.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;').replace('antialias: true, powerPreference:','antialias: true, preserveDrawingBuffer: true, powerPreference:')});});
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.g?.assetsSettled,null,{timeout:120000});
 await page.getByRole('button',{name:/iniciar carrera/i}).click();
 await page.evaluate(()=>{cancelAnimationFrame(g.frame);g.reset();g.mode='race';g.time=8;g.countdownRemaining=0;g.goRemaining=0;g.updateCamera(.1);g.renderFrame(.1);g.emit();});return page;
}
async function award(page,type){await page.evaluate(type=>{g.items.inventory.cooldown=0;g.receiveItem(g.items.inventory.award(type,g.health));g.flash='';g.emit();},type);}
async function count(page,n){await page.waitForFunction(n=>document.querySelector('.nk-ammo-count strong')?.textContent===String(n).padStart(2,'0'),n);assert.equal(await page.locator('.nk-ammo .full').count(),n);}
async function layout(page,label){
 const r=await page.evaluate(()=>{const box=e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,right:b.right,bottom:b.bottom}};const card=document.querySelector('.nk-item-card');return{card:box(card),width:innerWidth,height:innerHeight,overflow:card.scrollWidth>card.clientWidth,others:[...document.querySelectorAll('.nk-driver-camera,.nk-hud,.nk-touch .nk-control,.nk-threat-stack,.nk-boost,.nk-flash')].filter(e=>e.getBoundingClientRect().width&&getComputedStyle(e).display!=='none').map(e=>({name:e.className,...box(e)}))};});
 assert.ok(r.card.x>=0&&r.card.y>=0&&r.card.right<=r.width&&r.card.bottom<=r.height&&!r.overflow,label+JSON.stringify(r));
 for(const b of r.others)assert.ok(r.card.right<=b.x||r.card.x>=b.right||r.card.bottom<=b.y||r.card.y>=b.bottom,label+' overlaps '+b.name+JSON.stringify(r));
 report.push({label,...r});
}
try {
 if(!process.argv.includes('--mobile-only')) {
 const page=await setup(false);await count(page,0);await layout(page,'desktop empty');
 for(const type of ['water','fire','shrapnel','mine']){
  const total=type==='fire'?1:3;await award(page,type);await count(page,total);
  if(type==='water'){await page.screenshot({path:'tmp/neonkart-ammo-desktop.png'});}
  for(let left=total-1;left>=0;left--){await page.evaluate(()=>{g.items.inventory.cooldown=0;});await page.locator('.nk-item-trigger').click();await count(page,left);}
  assert.ok((await page.locator('.nk-item-card').innerText()).includes('SIN ARMA'));
 }
 await award(page,'water');await page.evaluate(()=>{g.fireWeapon();g.cameraRig.setCockpit();g.updateCamera(.1);g.renderFrame(.1);g.emit();});await count(page,2);await layout(page,'cockpit water two');await page.screenshot({path:'tmp/neonkart-ammo-cockpit.png'});
 await page.close();
 }
 const mobile=await setup(true);await award(mobile,'water');await count(mobile,3);assert.equal(await mobile.locator('.nk-fire-ammo').textContent(),'3');
 const button=await mobile.getByRole('button',{name:'Disparar arma',exact:true}).boundingBox();const cdp=await mobile.context().newCDPSession(mobile);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:button.x+button.width/2,y:button.y+button.height/2}]});await mobile.evaluate(()=>g.updateItems(.016));await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await mobile.evaluate(()=>g.updateItems(.016));await count(mobile,2);assert.equal(await mobile.locator('.nk-fire-ammo').textContent(),'2');
 for(const [label,width,height] of [['landscape',844,390],['compact',740,360],['narrow',640,360],['narrowest',621,360],['portrait',390,844],['small',360,640]]){
  await mobile.setViewportSize({width,height});await award(mobile,'mine');
  await mobile.evaluate(()=>{g.police.state.phase='chase';g.police.state.health=1;g.police.root.position.copy(g.player.root.position);g.policeNotice={kind:'detected',id:1};g.policeNoticeUntil=100;g.items.inventory.boostRemaining=5;g.items.targetHint={ready:true,airborne:false,distance:2};g.emit();});
  await mobile.locator('.nk-threat-stack').waitFor();await layout(mobile,label+' mine police boost');console.log(JSON.stringify({layout:label,passed:true}));if(!process.argv.includes('--no-shots'))await mobile.screenshot({path:`tmp/neonkart-ammo-${label}.png`});
 }
 await mobile.evaluate(()=>{g.reset();g.mode='race';g.emit();});await count(mobile,0);assert.equal(await mobile.locator('.nk-fire-ammo').count(),0);
 await mobile.close();assert.deepEqual(errors,[]);await writeFile('tmp/neonkart-ammo-review.json',JSON.stringify({report,errors},null,2));console.log(JSON.stringify({checks:report.map(r=>({label:r.label,card:r.card})),errors}));
} finally {await browser.close();}
