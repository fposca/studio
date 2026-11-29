import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const reports = [];
try {
 for (const mobile of [false, true]) {
  const width = mobile ? 800 : 1440, height = mobile ? 360 : 810;
  const page = await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
  const errors=[]; page.on('pageerror', e=>errors.push(e.message));
  page.on('console', m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
  await page.route('**/NeonKartGame.js*',async route=>{
   const response = await route.fetch();
   const body = (await response.text()).replace('this.container = container; this.onState = onState;', 'this.container = container; this.onState = onState; window.g = this;');
   await route.fulfill({response,body});
  });
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/iniciar carrera/i}).click({timeout:60000});
  await page.evaluate(()=>{cancelAnimationFrame(g.frame); g.reset();g.mode='race';g.updateCamera(1/60);g.emit();});
  await page.waitForSelector('.nk-driver-camera');
  await page.evaluate(()=>{g.driverCamera.resize();g.renderFrame(.05);});
  await page.screenshot({path:`tmp/neonkart-driver-chase-${mobile?'mobile':'desktop'}.png`});
  assert.equal(await page.evaluate(()=>g.cameraRig.mode),'chase');
  await page.getByRole('button',{name:/cambiar vista/i}).click();
  const interior=await page.evaluate(()=>{
   g.player.root.position.z = 17;
   for(let i=0;i<60;i++)g.updateCamera(1/60);
   g.renderFrame(.05);
   g.camera.updateMatrixWorld(true);g.cockpit.root.updateMatrixWorld(true);
   const screenTop = g.cockpit.screen.position.clone();screenTop.y+=.147;
   const projected=g.cockpit.root.localToWorld(screenTop).project(g.camera);
   const bytes=new Uint8Array(g.driverCamera.target.width*g.driverCamera.target.height*4);
   g.renderer.readRenderTargetPixels(g.driverCamera.target,0,0,g.driverCamera.target.width,g.driverCamera.target.height,bytes);
   let lit=0;for(let i=0;i<bytes.length;i+=4)if(bytes[i]+bytes[i+1]+bytes[i+2]>70)lit++;
   return {mode:g.cameraRig.mode,playerVisible:g.player.root.visible,cockpitVisible:g.cockpit.root.visible,
    screenTopFraction:(1-projected.y)/2,insetLitFraction:lit/(bytes.length/4),insetFrames:g.driverCamera.frames,
    scissor:g.renderer.getScissorTest(),autoClear:g.renderer.autoClear,target:g.renderer.getRenderTarget(),
    viewport:g.renderer.getViewport(g.driverCamera.savedViewport).toArray()};
  });
  assert.equal(interior.mode,'cockpit'); assert.equal(interior.playerVisible,false);assert.equal(interior.cockpitVisible,true);
  assert.ok(interior.screenTopFraction>.59,'dashboard must leave most of the vertical view open');
  assert.ok(interior.insetLitFraction>.1,'inset must contain rendered geometry, not an empty frame');
  assert.equal(interior.scissor,false);assert.equal(interior.autoClear,true);assert.equal(interior.target,null);
  assert.deepEqual(interior.viewport,[0,0,width,height]);
  await page.screenshot({path:`tmp/neonkart-driver-interior-${mobile?'mobile':'desktop'}.png`});
  const ledReview=await page.evaluate(()=>{
   const cockpit=g.cockpit, leds=cockpit.wheelLeds;
   const colors=()=>Array.from(leds.lights.instanceColor.array);
   const idle=colors(), timeIdle=leds.time;
   g.speed=30; g.accelerating=true;
   for(let i=0;i<60;i++)g.updateCamera(1/60);
   const throttle=colors(), timeThrottle=leds.time;
   g.items.inventory.boostRemaining=5;
   for(let i=0;i<24;i++)g.updateCamera(1/60);
   const turboA=colors();
   for(let i=0;i<24;i++)g.updateCamera(1/60);
   const turboB=colors(), phase=leds.time;
   g.mode='pause';for(let i=0;i<60;i++)g.updateCamera(1/60);
   const paused=colors(), pausedPhase=leds.time;
   g.mode='race';g.items.inventory.boostRemaining=0;g.accelerating=false;g.braking=true;
   for(let i=0;i<15;i++)g.updateCamera(1/60);
   const brake=colors();
   g.braking=false;g.speed=0;for(let i=0;i<60;i++)g.updateCamera(1/60);
   let meshes=0,triangles=0;cockpit.root.traverse(m=>{if(m.isMesh){meshes++;triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1);}});
   let detached=leds.lights;while(detached.parent)detached=detached.parent;
   return {idle,throttle,turboA,turboB,paused,brake,timeIdle,timeThrottle,phase,pausedPhase,attached:detached===g.scene,meshes,triangles,metal:cockpit.materials.metal.color.getHexString(),carbon:cockpit.materials.carbon.color.getHexString()};
  });
  assert.notDeepEqual(ledReview.idle,ledReview.throttle,'LEDs must respond to actual acceleration');
  assert.notDeepEqual(ledReview.turboA,ledReview.turboB,'turbo must animate');
  assert.notDeepEqual(ledReview.throttle,ledReview.brake,'braking has its own state');
  assert.deepEqual(ledReview.turboB,ledReview.paused);assert.equal(ledReview.phase,ledReview.pausedPhase);
  assert.equal(ledReview.attached,true,'animated mesh must survive static batching');
  assert.ok(ledReview.meshes<30,'details must remain batched');
  await page.evaluate(()=>{g.speed=30;g.accelerating=true;g.items.inventory.boostRemaining=5;for(let i=0;i<24;i++)g.updateCamera(1/60);g.renderFrame(.05);g.emit();});
  await page.screenshot({path:`tmp/neonkart-black-turbo-${mobile?'mobile':'desktop'}.png`});
  await page.evaluate(()=>{g.speed=0;g.accelerating=false;g.items.inventory.boostRemaining=0;for(let i=0;i<60;i++)g.updateCamera(1/60);g.renderFrame(.05);g.emit();});
  const hud=await page.locator('.nk-driver-camera,.nk-item-card,.nk-stats,.nk-hud-actions').evaluateAll(els=>els.map(el=>{
   const r=el.getBoundingClientRect();return {name:el.className,x:r.x,y:r.y,right:r.right,bottom:r.bottom};
  }));
  const pip=hud[0]; // DOM order may place stats first; compare by class instead.
  const frame=hud.find(r=>r.name==='nk-driver-camera');
  for(const b of hud){assert.ok(b.x>=0&&b.y>=0&&b.right<=width&&b.bottom<=height);if(b!==frame)assert.ok(frame.x>=b.right||frame.right<=b.x||frame.y>=b.bottom||frame.bottom<=b.y);}
  const motion=await page.evaluate(()=>{
   g.speed=20;g.steering=.8;for(let i=0;i<30;i++)g.updateCamera(1/60);
   const right=g.cockpit.wheel.rotation.z,kmh=g.cockpit.readout.speed;
   g.steering=-.8;for(let i=0;i<30;i++)g.updateCamera(1/60);
   const left=g.cockpit.wheel.rotation.z;
   const old=g.driverCamera.frames;g.renderFrame(0);g.renderFrame(0);const paused=g.driverCamera.frames;
   g.renderFrame(.05);
   return {right,left,kmh,old,paused,refreshed:g.driverCamera.frames};
  });
  assert.ok(motion.right<-.5&&motion.left>.5);assert.equal(motion.kmh,72);assert.equal(motion.old,motion.paused);assert.equal(motion.refreshed,motion.old+1);
  // The real V shortcut must go directly behind, with no frontal intermediate state.
  await page.keyboard.press('v');
  const rear=await page.evaluate(()=>{
   g.updateCamera(1/60);g.renderFrame(.05);
   return {mode:g.cameraRig.mode,z:g.camera.position.z-g.player.root.position.z,playerVisible:g.player.root.visible,cockpitVisible:g.cockpit.root.visible};
  });
  assert.equal(rear.mode,'chase');assert.ok(rear.z>5);assert.equal(rear.playerVisible,true);assert.equal(rear.cockpitVisible,false);
  await page.getByRole('button',{name:/pausar carrera/i}).click();
  await page.getByRole('button',{name:/reiniciar carrera/i}).click();
  const reset=await page.evaluate(()=>{g.updateCamera(1/60);g.renderFrame(.05);return {mode:g.cameraRig.mode,speed:g.speed};});
  assert.equal(reset.mode,'chase');assert.equal(reset.speed,0);
  reports.push({mobile,interior,hud,motion,rear,ledReview,errors}); assert.deepEqual(errors,[]);
  await page.evaluate(()=>g.dispose());await page.close();
 }
 await writeFile('tmp/neonkart-black-cockpit-review.json',JSON.stringify(reports,null,2));
 console.log(JSON.stringify(reports.map(({ledReview,...r})=>({...r,ledReview:{attached:ledReview.attached,meshes:ledReview.meshes,triangles:ledReview.triangles,phase:ledReview.phase,pausedPhase:ledReview.pausedPhase,metal:ledReview.metal,carbon:ledReview.carbon}})),null,2));
} finally { await browser.close(); }
