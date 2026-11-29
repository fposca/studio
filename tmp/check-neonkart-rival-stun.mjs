import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const reports=[];
try {
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:{width:mobile?800:1440,height:mobile?360:810},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();const body=(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState; window.g = this;');await route.fulfill({response,body});});
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  const cover=await page.locator('.nk-overlay').evaluate(async el=>{const css=getComputedStyle(el).backgroundImage;const url=css.slice(css.indexOf('\"')+1,css.lastIndexOf('\"'));const image=new Image();image.src=url;await image.decode();return {url,width:image.naturalWidth,height:image.naturalHeight};});
  assert.ok(cover.url.includes('menuBack.png'));assert.ok(cover.width>500&&cover.height>300);
  if(!mobile)await page.screenshot({path:'tmp/neonkart-new-cover.png'});
  await page.getByRole('button',{name:/iniciar carrera/i}).click({timeout:60000});
  await page.evaluate(()=>{cancelAnimationFrame(g.frame);});
  const collisions=await page.evaluate(async()=>{
   const {canDrive,sampleTrack}=await import('/track.js');
   const snapshot=()=>({health:g.health,stun:g.collisions.remaining,speed:g.speed,score:g.score});
   const fresh=()=>{g.reset();g.mode='race';g.time=4;g.player.root.position.set(-22,0,17);};
   let edge=-22;while(canDrive(edge-.01,17))edge-=.01;
   const wall=(speed,heading=Math.PI/2)=>{fresh();g.player.root.position.x=edge+.005;g.heading=heading;g.speed=speed;g.updatePlayer(1/60);return snapshot();};
   const soft=wall(2),medium=wall(12),hard=wall(31),turbo=wall(44);
   const graze=wall(31,.04);
   wall(31);const before=g.player.root.position.clone();
   g.items.inventory.boostRemaining=6;g.setControl('gas',true);g.setControl('brake',true);g.setControl('jump',true);
   for(let i=0;i<30;i++)g.updatePlayer(1/60);
   const locked={...snapshot(),distance:g.player.root.position.distanceTo(before),height:g.jumpY,accelerating:g.accelerating};
   g.mode='pause';const pausedBefore=g.collisions.remaining;g.updatePlayer(2);const pausedAfter=g.collisions.remaining;
   g.mode='race';g.player.root.position.set(-22,0,17);g.heading=0;g.items.inventory.boostRemaining=0;
   for(const key in g.touch)g.touch[key]=false;
   for(let i=0;i<270;i++)g.updatePlayer(1/60);
   g.setControl('gas',true);g.updatePlayer(.05);const recovered=snapshot();
   const rival=(ahead,playerSpeed)=>{
    fresh();g.karts[1].progress=.12;g.karts[2].progress=.5;g.karts[3].progress=.7;
    const {position,heading}=sampleTrack(.12,-2.6);
    g.player.root.position.copy(position);g.player.root.position.x-=Math.sin(heading)*ahead;g.player.root.position.z-=Math.cos(heading)*ahead;
    g.heading=heading;g.speed=playerSpeed;g.updateRivals(0);
    const first={...snapshot(),rivalStun:g.karts[1].collisions.remaining};for(let i=0;i<5;i++){g.time+=2;g.updateRivals(0);}
    return {first,held:snapshot()};
   };
   const incoming=rival(2.4,0),ownRearEnd=rival(-2.4,31),softRival=rival(2.4,20);
   const pedestrians=[];
   for(const speed of [2,31]){fresh();g.speed=speed;g.hitPedestrian(g.pedestrians[0],true);pedestrians.push(snapshot());}
   // Keep a real collision's stun for the visual review, on an unobstructed section.
   wall(31);g.player.root.position.set(-22,0,17);g.heading=0;g.player.root.rotation.y=0;
   g.updateCamera(1/60);g.emit();g.driverCamera.resize();g.renderFrame(.05);
   return {soft,medium,hard,turbo,graze,locked,pausedBefore,pausedAfter,recovered,incoming,ownRearEnd,softRival,pedestrians};
  });
  assert.equal(collisions.soft.health,3);assert.equal(collisions.soft.stun,0);
  assert.equal(collisions.graze.health,3);assert.equal(collisions.graze.stun,0);
  assert.ok(collisions.medium.stun>0&&collisions.medium.stun<collisions.hard.stun&&collisions.hard.stun<collisions.turbo.stun);
  for(const key of ['medium','hard','turbo'])assert.equal(collisions[key].health,3);
  assert.equal(collisions.locked.speed,0);assert.equal(collisions.locked.distance,0);assert.equal(collisions.locked.height,0);assert.equal(collisions.locked.accelerating,false);
  assert.equal(collisions.pausedBefore,collisions.pausedAfter);
  assert.equal(collisions.recovered.stun,0);assert.ok(collisions.recovered.speed>0);
  assert.equal(collisions.incoming.first.health,2);assert.equal(collisions.incoming.held.health,2);assert.equal(collisions.incoming.first.stun,0);
  assert.equal(collisions.ownRearEnd.first.health,3);assert.equal(collisions.ownRearEnd.held.health,3);assert.equal(collisions.ownRearEnd.first.stun,0);assert.ok(collisions.ownRearEnd.first.speed<31);assert.ok(collisions.ownRearEnd.first.rivalStun>0);
  assert.equal(collisions.softRival.first.health,3);assert.equal(collisions.softRival.first.stun,0);
  for(const ped of collisions.pedestrians){assert.equal(ped.health,3);assert.equal(ped.score,100);assert.equal(ped.stun,0);}
  await page.waitForSelector('.nk-stun-status');
  await page.screenshot({path:`tmp/neonkart-stun-chase-${mobile?'mobile':'desktop'}.png`});
  await page.getByRole('button',{name:/cambiar vista/i}).click();
  const visuals=await page.evaluate(()=>{
   for(let i=0;i<30;i++){g.time+=1/60;g.updateCamera(1/60);}g.renderFrame(.05);
   return {mode:g.cameraRig.mode,birds:g.stunEffect.root.visible,count:g.stunEffect.birds.length,player:g.player.root.visible,insetFrames:g.driverCamera.frames};
  });
  assert.equal(visuals.mode,'cockpit');assert.equal(visuals.birds,true);assert.equal(visuals.count,3);assert.equal(visuals.player,false);assert.ok(visuals.insetFrames>0);
  await page.screenshot({path:`tmp/neonkart-stun-cockpit-${mobile?'mobile':'desktop'}.png`});
  const boxes=await page.locator('.nk-stun-status,.nk-driver-camera,.nk-touch-right .nk-control,.nk-touch-left .nk-control').evaluateAll(els=>els.filter(e=>e.getBoundingClientRect().width).map(el=>{const r=el.getBoundingClientRect();return {name:el.className,x:r.x,y:r.y,right:r.right,bottom:r.bottom}}));
  const stun=boxes.find(b=>b.name==='nk-stun-status');for(const b of boxes){if(b!==stun)assert.ok(stun.x>=b.right||stun.right<=b.x||stun.y>=b.bottom||stun.bottom<=b.y);}
  const reset=await page.evaluate(()=>{g.reset();g.updateCamera(0);return {stun:g.collisions.remaining,birds:g.stunEffect.root.visible,voices:g.audio.voices.size};});
  assert.equal(reset.stun,0);assert.equal(reset.birds,false);
  const audio=await page.evaluate(async()=>{
   const {KartAudio}=await import('/KartAudio.js');const output=[];
   for(const muted of [false,true]){
    const context=new OfflineAudioContext(1,44100,44100),sound=new KartAudio(context);
    sound.update({running:false,enabled:true,muted});sound.play('birds');
    const buffer=await context.startRendering(),samples=buffer.getChannelData(0);let peak=0,energy=0,tail=0;
    for(let i=0;i<samples.length;i++){peak=Math.max(peak,Math.abs(samples[i]));energy+=samples[i]**2;if(i>22050)tail+=samples[i]**2;}
    output.push({muted,peak,rms:Math.sqrt(energy/samples.length),tail});sound.dispose();
   }return output;
  });
  assert.ok(audio[0].peak>.01&&audio[0].peak<1);assert.ok(audio[0].tail<.000001);assert.equal(audio[1].peak,0);
  reports.push({mobile,cover,collisions,visuals,boxes,reset,audio,errors});assert.deepEqual(errors,[]);
  await page.evaluate(()=>g.dispose());await page.close();
 }
 await writeFile('tmp/neonkart-rival-stun-review.json',JSON.stringify(reports,null,2));console.log(JSON.stringify(reports,null,2));
}finally{await browser.close();}
