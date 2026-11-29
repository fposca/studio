import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
await page.route('**/expansion-review.html',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}#host{width:100vw;height:100vh}button{position:fixed;top:0;left:0;z-index:9}</style><div id="host"></div><button id="start">Start</button>'}));
await page.goto('http://127.0.0.1:5177/expansion-review.html');
await page.evaluate(async()=>{const {NeonKartGame}=await import('/NeonKartGame.js');window.track=await import('/track.js');window.g=new NeonKartGame(document.querySelector('#host'),()=>{});cancelAnimationFrame(g.frame);document.querySelector('#start').onclick=()=>{g.start();document.querySelector('#start').remove();};});
await page.waitForFunction(()=>g.assetsSettled,{},{timeout:60000});await page.getByRole('button',{name:'Start',exact:true}).click();
const runtime=await page.evaluate(async()=>{
 await g.audio.context.resume();const engineIdle=g.audio.motor.frequency.value;
 g.setControl('gas',true);for(let i=0;i<60;i++){g.time+=1/60;g.updatePlayer(1/60);g.updateRivals(1/60);}g.syncAudio();
 const speed=g.speed; const audioContext=g.audio.context.state;
 g.setMuted(true);const muted=g.muted;g.setMuted(false);
 g.togglePause();const paused=g.mode;g.togglePause();
 const events=[];const play=g.audio.play.bind(g.audio);g.audio.play=(name,intensity)=>{events.push(name);play(name,intensity);};
 g.reset();g.mode='race';g.setControl('jump',true);for(let i=0;i<100;i++){g.time+=1/60;g.updatePlayer(1/60);}g.setControl('jump',false);
 g.player.root.position.set(-28.1,0,-30);g.heading=Math.PI/2;g.speed=20;g.lastDamage=-9;
 g.updatePlayer(.05);
 g.player.root.position.set(-22,0,47);g.heading=0;g.speed=0;g.cameraRig.reset(0);g.updateCamera(.1);g.city.update(.1,g.player.root.position);g.track.update(0,true,g.player.root.position);g.renderer.render(g.scene,g.camera);
 return {length:track.TRACK_LENGTH,models:g.karts.filter(k=>k.loaded).length,audioContext,engineIdle,speed,muted,paused,events,health:g.health,drawCalls:g.renderer.info.render.calls};
});assert.equal(runtime.audioContext,'running');assert.ok(runtime.speed>15);assert.ok(runtime.events.includes('jump'));assert.ok(runtime.events.includes('land'));assert.ok(runtime.events.includes('crash'));assert.equal(runtime.paused,'pause');assert.equal(runtime.health,2);
await page.screenshot({path:'tmp/neonkart-expanded-start.png'});
for(const [name,progress] of [['north',.22],['south',.71]]){
 await page.evaluate(({progress})=>{const p=track.sampleTrack(progress);g.player.root.position.copy(p.position);g.heading=p.heading;g.player.root.rotation.y=p.heading;g.underglow.position.set(p.position.x,.065,p.position.z);g.cameraRig.reset(p.heading);g.updateCamera(.1);g.city.update(.1,p.position);g.track.update(0,true,p.position);g.renderer.render(g.scene,g.camera);},{progress});
 await page.screenshot({path:`tmp/neonkart-expanded-${name}.png`});
}
const lap=await page.evaluate(()=>{
 g.reset();g.mode='race';g.setMuted(true);g.setControl('gas',true);
 for(let i=1;i<=2001;i++){
  const previous=track.sampleTrack((i-1)/2000).position,next=track.sampleTrack(i/2000).position;
  const dx=next.x-previous.x,dz=next.z-previous.z;
  g.player.root.position.copy(previous);g.heading=Math.atan2(-dx,-dz);
  g.speed=Math.hypot(dx,dz)*60-24/60;g.time+=1/60;g.updatePlayer(1/60);
 }
 return {lap:g.lap,stage:g.stage};
});assert.equal(lap.lap,1);
const audio=await page.evaluate(async()=>{
 const {KartAudio}=await import('/KartAudio.js');const result={};window.audioPreview=[];
 for(const [name,config,event] of [['idle',{speed:0,running:true},null],['acceleration',{speed:27,throttle:true,running:true},null],['braking',{speed:24,brake:true,running:true},null],['crash',{running:false},'crash'],['jump',{running:false},'jump'],['land',{running:false},'land'],['mute',{speed:27,throttle:true,running:true,muted:true},'crash'],['pause',{speed:27,running:false,enabled:false},'crash']]){
  const context=new OfflineAudioContext(1,44100,44100);const sound=new KartAudio(context);sound.update(config);if(event)sound.play(event);const buffer=await context.startRendering();const data=buffer.getChannelData(0);let sum=0,peak=0,crossings=0;
  const from=event?0:10000,to=event?22050:44100;
  for(let i=from;i<to;i++){sum+=data[i]*data[i];peak=Math.max(peak,Math.abs(data[i]));if(i>from&&data[i]*data[i-1]<0)crossings++;}
  result[name]={rms:Math.sqrt(sum/(to-from)),peak,crossings,remainingVoices:sound.voices.size};
  if(['idle','acceleration','crash','jump','land'].includes(name))window.audioPreview.push(...data);
 }
 return result;
});
assert.ok(audio.idle.rms>.005);assert.ok(audio.acceleration.rms>audio.idle.rms);assert.ok(audio.acceleration.crossings>audio.idle.crossings*1.4);assert.ok(audio.crash.rms>.01);assert.ok(audio.crash.peak<1);assert.ok(audio.jump.rms>.001);assert.ok(audio.land.rms>.001);assert.ok(audio.mute.peak<.00001);assert.ok(audio.pause.peak<.00001);
const pcm=await page.evaluate(()=>window.audioPreview);const wav=Buffer.alloc(44+pcm.length*2);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(44100,24);wav.writeUInt32LE(88200,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(pcm.length*2,40);pcm.forEach((x,i)=>wav.writeInt16LE(Math.round(Math.max(-1,Math.min(1,x))*32767),44+i*2));await writeFile('tmp/neonkart-audio-preview.wav',wav);
await page.evaluate(()=>g.dispose());const report={runtime,lap,audio,errors};console.log(JSON.stringify(report,null,2));await writeFile('tmp/neonkart-expansion-review.json',JSON.stringify(report,null,2));assert.deepEqual(errors,[]);await browser.close();
