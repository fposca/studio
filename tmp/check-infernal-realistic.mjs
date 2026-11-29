import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const reports=[];
try {
  for(const [name,width,height,mobile] of [['desktop',1440,810,false],['mobile',800,360,true]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;window.sampleTrackGame=sampleTrack;')});});
    await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:/02 INFRAMUNDO/i}).click();
    await page.waitForFunction(()=>window.g?.circuit==='infernal'&&g.assetsSettled,null,{timeout:120000});
    await page.getByRole('button',{name:/iniciar carrera/i}).click();
    const state=await page.evaluate(()=>{
      cancelAnimationFrame(g.frame);g.reset();g.mode='race';g.countdownRemaining=0;g.time=12;
      window.place=(p,cockpit=false)=>{
        const at=sampleTrackGame(p);g.player.root.position.copy(at.position);g.heading=at.heading;g.player.root.rotation.y=g.heading;
        g.cameraRig.reset(g.heading);if(cockpit)g.cameraRig.setCockpit();
        g.track.update(g.time+3,true,g.player.root.position);g.updateCamera(.05);g.emit();g.renderFrame(.05);
      };
      place(.117);
      return {exposure:g.renderer.toneMappingExposure,sky:g.scene.backgroundIntensity,env:g.scene.environmentIntensity,
        field:g.track.volcanic.field.image.width,materials:g.track.volcanic.lavaMaterials.length,road:g.track.root.getObjectByName('Pista ancha / piedra del Inframundo').material.name,
        programs:g.renderer.info.programs.map(p=>p.diagnostics?.runnable).filter(x=>x===false).length,karts:g.karts.length,peds:g.pedestrians.length};
    });
    assert.equal(state.programs,0);assert.equal(state.materials,2);assert.equal(state.karts,4);assert.equal(state.peds,12);
    await page.screenshot({path:`tmp/infernal-realistic-${name}-exterior.png`});
    await page.evaluate(()=>place(.345,true));
    await page.screenshot({path:`tmp/infernal-realistic-${name}-interior.png`});
    await page.evaluate(()=>{
      place(.117);g.cameraRig.mode='orbit';g.cameraRig.yaw=.9;g.cameraRig.pitch=.65;g.cameraRig.distance=14;
      for(let i=0;i<40;i++)g.updateCamera(.05);g.renderFrame(.05);
    });
    await page.screenshot({path:`tmp/infernal-realistic-${name}-lava.png`});
    const pause=await page.evaluate(()=>{
      g.mode='pause';const before=g.track.volcanic.time.value;
      for(let i=0;i<3;i++){g.loop();cancelAnimationFrame(g.frame);}
      const after=g.track.volcanic.time.value;g.mode='race';g.loop();cancelAnimationFrame(g.frame);
      return {before,after,resumed:g.track.volcanic.time.value};
    });
    assert.equal(pause.before,pause.after);assert.ok(pause.resumed>pause.after);
    await page.evaluate(()=>{g.mode='menu';g.emit();});
    await page.getByRole('button',{name:/01 9 DE JULIO/i}).click();
    await page.waitForFunction(()=>window.g?.circuit==='city'&&g.assetsSettled,null,{timeout:90000});
    const city=await page.evaluate(()=>({exposure:g.renderer.toneMappingExposure,colliders:g.city.colliders.length,environment:!!g.scene.environment}));
    assert.equal(city.exposure,1.5);assert.ok(city.colliders>0);assert.deepEqual(errors,[]);
    reports.push({name,state,pause,city,errors});console.log(JSON.stringify(reports.at(-1)));await page.close();
  }
  await writeFile('tmp/infernal-realistic-review.json',JSON.stringify(reports,null,2));
} finally {await browser.close();}
