import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1365,height:768},deviceScaleFactor:1}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try {
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/08.*FLORALIS/i}).click();
  await page.getByRole('button',{name:/INICIAR CARRERA/i}).click({timeout:90000});
  await page.evaluate(async()=>{
    const n=document.querySelector('main.neonkart');let f=n[Object.keys(n).find(k=>k.startsWith('__reactFiber$'))],g;
    while(f&&!g){for(let h=f.memoizedState;h&&typeof h==='object';h=h.next)if(h.memoizedState?.current?.player?.root)g=h.memoizedState.current;f=f.return;}
    cancelAnimationFrame(g.frame);await g.track.ready;
    const url=performance.getEntriesByType('resource').find(r=>r.name.includes('/track.js'))?.name;
    window.reviewTrack=await import(url);window.reviewGame=g;
    g.mode='race';g.countdownRemaining=g.goRemaining=0;g.track.reset();g.emit();
    g.setGraphics({...g.graphics,mode:'high'});
  });
  await page.addStyleTag({content:'.nk-countdown{display:none!important}'});
  const stats=[];
  for(const [name,t,detail,time] of [['noche',.99,null,4],['flor',.075,'flower',4.5],['facultad',.22,'faculty',5],['relampago',.075,null,7],['cabina',.075,'cockpit',9]]){
    stats.push(await page.evaluate(({name,t,detail,time})=>{
      const g=window.reviewGame,at=window.reviewTrack.sampleTrack(t);g.player.root.position.copy(at.position);g.heading=at.heading;g.player.root.rotation.y=at.heading;
      g.cameraRig.reset(at.heading);if(detail==='cockpit')g.cameraRig.setCockpit();g.track.update(time,true,g.player.root.position);g.updateCamera(.016);
      if(detail==='faculty'){g.camera.position.set(0,8,-112);g.camera.lookAt(0,16,-183);}
      if(detail==='flower'){g.camera.position.set(-113,8,-111);g.camera.lookAt(-160,12,-160);}
      g.emit();g.renderFrame(0);
      return {name,calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles,flash:g.scene.backgroundIntensity,thunder:g.track.weather.thunderSerial};
    },{name,t,detail,time}));
    await page.evaluate(async()=>{for(let i=0;i<4;i++){await new Promise(requestAnimationFrame);window.reviewGame.renderFrame(0);}});
    await page.screenshot({path:`tmp/floralis-storm-${name}.jpg`,type:'jpeg',quality:85});
  }
  const audio=await page.evaluate(async()=>{
    const g=window.reviewGame;g.setMuted(false);g.setVolume(75);g.windowFocused=true;g.syncAudio();
    const a=g.audio,storm=a.storm;
    const result={context:a.context.state,rain:!!storm.rain,thunderVoices:storm.voices.size};
    const before=storm.voices.size;g.syncAudio();result.noDuplicate=storm.voices.size===before;
    g.setMuted(true);result.mutedStopped=!storm.rain&&storm.voices.size===0;
    g.setMuted(false);result.unmuteNoReplay=!!storm.rain&&storm.voices.size===0;
    g.setVolume(0);result.zeroVolumeStopped=!storm.rain;
    g.setVolume(30);await new Promise(r=>setTimeout(r,180));result.volumeGain=a.master.gain.value;
    g.togglePause();result.pauseStopped=!storm.rain;
    g.togglePause();result.resumed=!!storm.rain;
    g.track.update(9,true,g.player.root.position);result.serial=g.track.weather.thunderSerial;
    g.track.reset();a.reset();g.track.update(0,true,g.player.root.position);g.syncAudio();
    result.reset=g.track.weather.thunderSerial===0&&storm.lastThunder===0&&storm.voices.size===0;
    storm.dispose();a.storm=null;g.setMuted(true);
    g.track.update(7,true,g.player.root.position);g.track.update(9,true,g.player.root.position);g.syncAudio();
    g.setMuted(false);result.initiallyMutedNoReplay=!!a.storm.rain&&a.storm.voices.size===0;
    const activeRain=a.storm.rain;g.onBlur();result.blurStopped=!a.storm.rain;
    g.onFocus();g.togglePause();result.focusResumed=!!a.storm.rain&&a.storm.rain!==activeRain;
    g.mode='menu';g.syncAudio();result.menuStopped=!a.storm.rain;g.mode='race';g.syncAudio();
    g.track.reset();g.track.update(0,true,g.player.root.position);
    g.track.update(7,true,g.player.root.position);g.syncAudio();result.flashBeforeThunder=a.storm.voices.size===0;
    g.track.update(9,true,g.player.root.position);g.syncAudio();result.nextThunder=a.storm.voices.size===1;
    return result;
  });
  assert.equal(audio.context,'running');
  for(const key of ['rain','noDuplicate','mutedStopped','unmuteNoReplay','zeroVolumeStopped','pauseStopped','resumed','reset','initiallyMutedNoReplay','blurStopped','focusResumed','menuStopped','flashBeforeThunder','nextThunder'])assert.equal(audio[key],true,key);
  assert.equal(audio.thunderVoices,1);assert.equal(audio.serial,1);assert.ok(Math.abs(audio.volumeGain-.216)<.01);
  await page.setViewportSize({width:844,height:390});
  stats.push(await page.evaluate(()=>{
    const g=window.reviewGame;g.setGraphics({...g.graphics,mode:'low',shadows:'off'});const at=window.reviewTrack.sampleTrack(.075);
    g.cameraRig.reset(at.heading);g.track.update(4,true,g.player.root.position);g.updateCamera(.016);g.renderFrame(0);
    return {name:'low',calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles,rainVertices:g.track.weather.root.children[0].geometry.drawRange.count};
  }));
  await page.evaluate(async()=>{for(let i=0;i<4;i++){await new Promise(requestAnimationFrame);window.reviewGame.renderFrame(0);}});
  await page.screenshot({path:'tmp/floralis-storm-low.jpg',type:'jpeg',quality:85});
  assert.equal(stats.at(-1).rainVertices,3000);
  await page.evaluate(()=>{const g=window.reviewGame;g.dispose();if(g.scene.getObjectByName('Floralis / lluvia y tormenta'))throw Error('weather was not disposed');});
  console.log(JSON.stringify({errors,audio,stats}));assert.equal(errors.length,0);
}finally{await browser.close();}
