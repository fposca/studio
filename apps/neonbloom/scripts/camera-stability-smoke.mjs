import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1366,height:768},deviceScaleFactor:1});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
  await page.goto(process.argv[2]||'http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__neonBloomGame?.updateCamera);
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForFunction(()=>window.__neonBloomGame?.state.phase==='playing',null,{timeout:90000});
  const result=await page.evaluate(()=>{
    const g=window.__neonBloomGame;
    cancelAnimationFrame(g.frameId);
    g.state.view='third';g.driving=false;g.orbitDistance=11.5;
    const measure=({x,z,yaw=0,pitch=0,gateOpen=false,frames=240})=>{
      g.gateOpen=gateOpen;g.hero.heading=0;g.orbitYaw=yaw;g.lookPitch=pitch;
      g.hero.root.position.set(x,0,z);g.cameraArmLength=null;g.updateCamera(0,0);
      let prev=g.camera.position.clone(),prevFov=g.camera.fov,maxStep=0,maxFovStep=0,maxZ=-Infinity;
      for(let i=0;i<frames;i++){
        g.hero.root.position.z=z+i*.025;g.updateCamera(1/60,0);
        maxStep=Math.max(maxStep,g.camera.position.distanceTo(prev));
        maxFovStep=Math.max(maxFovStep,Math.abs(g.camera.fov-prevFov));
        maxZ=Math.max(maxZ,g.camera.position.z);
        prev.copy(g.camera.position);prevFov=g.camera.fov;
      }
      return {maxStep,maxFovStep,maxZ,arm:g.cameraArmLength};
    };
    return {
      dining:measure({x:0,z:13,frames:200}),
      wall:measure({x:0,z:32,gateOpen:true}),
      doorway:measure({x:3,z:13,yaw:.5,pitch:-.2,gateOpen:true})
    };
  });
  assert.ok(result.dining.maxStep<.09,`Far camera must not hop inside NeonBurguer: ${JSON.stringify(result.dining)}`);
  assert.ok(result.dining.maxFovStep<.5,`Dining room must not cause FOV flicker: ${JSON.stringify(result.dining)}`);
  assert.ok(result.wall.maxStep<.09,`Far camera must not hop along the wall: ${JSON.stringify(result.wall)}`);
  assert.ok(result.wall.maxFovStep<.5,`Wall must not cause FOV flicker: ${JSON.stringify(result.wall)}`);
  assert.ok(result.doorway.maxStep<.2,`Camera must ease out through the doorway: ${JSON.stringify(result.doorway)}`);
  assert.ok(result.doorway.maxFovStep<1.3,`Doorway must not cause FOV flash: ${JSON.stringify(result.doorway)}`);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(result,null,2));
}finally{await browser.close();}



