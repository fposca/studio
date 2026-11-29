import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const report={},errors=[];
async function setup(page){
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('**/useKartSound.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('const mixer = new KartMusic(setStatus);','const mixer = new KartMusic(setStatus);window.km=mixer;')});});
 await page.route('**/NeonKartGame.js*',async r=>{const response=await r.fetch();await r.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState;window.g=this;')});});
}
async function slider(page,name,value){await page.getByRole('slider',{name,exact:true}).evaluate((el,value)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(value));el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},value);await page.waitForTimeout(280);}
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});await setup(page);
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.km&&window.g);
 assert.equal(await page.evaluate(()=>km.context),null);
 await page.getByRole('button',{name:'Ajustes de sonido',exact:true}).click();
 await page.waitForFunction(()=>km.context?.state==='running'&&km.decks[km.current]?.media.currentTime>.1,null,{timeout:20000});
 report.intro=await page.evaluate(()=>({key:km.track,url:km.decks[km.current].media.currentSrc,duration:km.decks[km.current].media.duration,fx:g.audio?.master.gain.value,context:km.context.state}));assert.equal(report.intro.key,'intro');assert.ok(report.intro.url.includes('RacerINTRO'));assert.ok(report.intro.duration>70);assert.equal(report.intro.fx,0);
 await page.screenshot({path:'tmp/neonkart-audio-intro.png'});
 await slider(page,'Volumen general',37);await slider(page,'Volumen de m\u00fasica',20);
 report.volumes=await page.evaluate(()=>({stored:JSON.parse(localStorage.getItem('neonkart.sound.v1')),music:km.master.gain.value,volume:g.volume}));assert.equal(report.volumes.volume,37);assert.equal(report.volumes.stored.musicVolume,20);assert.ok(Math.abs(report.volumes.music-.37*.2*.38)<.0001);
 await page.getByRole('slider',{name:'Volumen general',exact:true}).focus();await page.keyboard.press('ArrowRight');assert.equal(await page.evaluate(()=>g.keys.has('ArrowRight')),false);assert.equal(await page.getByRole('slider',{name:'Volumen general',exact:true}).inputValue(),'38');await slider(page,'Volumen general',37);
 await page.getByRole('button',{name:'Silenciar sonido',exact:true}).click();await page.waitForTimeout(200);const mutedAt=await page.evaluate(()=>km.decks[km.current].media.currentTime);await page.waitForTimeout(250);
 report.muted=await page.evaluate(()=>({muted:g.muted,paused:km.decks[km.current].media.paused,time:km.decks[km.current].media.currentTime,gain:km.master.gain.value,stored:JSON.parse(localStorage.getItem('neonkart.sound.v1'))}));assert.ok(report.muted.muted&&report.muted.paused);assert.equal(report.muted.time,mutedAt);assert.equal(report.muted.gain,0);assert.equal(report.muted.stored.volume,37);
 await page.getByRole('button',{name:'Activar sonido',exact:true}).click();await page.waitForFunction(t=>km.decks[km.current].media.currentTime>t+.05,mutedAt);assert.equal(await page.evaluate(()=>g.muted),false);
 await page.evaluate(()=>{const a=km.decks[km.current].media;a.currentTime=a.duration-.12;});await page.waitForTimeout(450);report.loop=await page.evaluate(()=>km.decks[km.current].media.currentTime);assert.ok(report.loop<1);
 await page.getByRole('button',{name:/LISTO/}).click();await page.waitForFunction(()=>g.assetsSettled,null,{timeout:120000});
 await page.getByRole('button',{name:/INICIAR CARRERA/}).click();await page.evaluate(()=>cancelAnimationFrame(g.frame));await page.waitForTimeout(850);
 report.countdown=await page.evaluate(()=>({mode:g.mode,key:km.track,active:km.decks.filter(d=>!d.media.paused).length,fx:g.audio.master.gain.value,music:km.master.gain.value,output:g.countdownTrack.output===g.audio.master}));assert.equal(report.countdown.mode,'countdown');assert.equal(report.countdown.key,'city');assert.equal(report.countdown.active,1);assert.ok(report.countdown.output);assert.ok(Math.abs(report.countdown.fx-.72*.37)<.0001);assert.ok(Math.abs(report.countdown.music-.38*.37*.2*.18)<.0001);
 await page.evaluate(()=>{g.updateCountdown(1);g.updateCountdown(1);g.updateCountdown(1);g.syncAudio();g.emit();});await page.waitForTimeout(300);
 report.city=await page.evaluate(()=>({key:km.track,url:km.decks[km.current].media.currentSrc,duration:km.decks[km.current].media.duration,gain:km.master.gain.value}));assert.ok(report.city.url.includes('Neuro-Ruta'));assert.ok(report.city.duration>180);assert.ok(Math.abs(report.city.gain-.38*.37*.2)<.0001);
 await page.getByRole('button',{name:'Ajustes de sonido',exact:true}).click();await page.screenshot({path:'tmp/neonkart-audio-city.png'});
 await slider(page,'Volumen general',0);assert.ok(await page.evaluate(()=>km.decks[km.current].media.paused&&g.audio.master.gain.value<.0001));await slider(page,'Volumen general',37);
 await page.getByRole('button',{name:/LISTO/}).click();await page.getByRole('button',{name:'Pausar carrera'}).click();await page.waitForTimeout(200);const pausedAt=await page.evaluate(()=>km.decks[km.current].media.currentTime);await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>km.decks[km.current].media.currentTime),pausedAt);assert.equal(await page.evaluate(()=>g.audio.master.gain.value<.001),true);
 await page.evaluate(()=>g.togglePause());await page.waitForTimeout(250);assert.ok(await page.evaluate(t=>km.decks[km.current].media.currentTime>t,pausedAt));
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>km.decks[km.current].media.paused),true);await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>km.decks[km.current].media.paused),false);
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.g&&window.km);await page.getByRole('button',{name:'Ajustes de sonido',exact:true}).click();await page.waitForFunction(()=>km.decks[km.current]?.media.currentTime>.1);assert.equal(await page.getByRole('slider',{name:'Volumen general',exact:true}).inputValue(),'37');assert.equal(await page.getByRole('slider',{name:'Volumen de m\u00fasica',exact:true}).inputValue(),'20');await page.getByRole('button',{name:/LISTO/}).click();
 await page.waitForFunction(()=>g.assetsSettled,null,{timeout:120000});await page.evaluate(()=>{window.oldGame=g;window.oldMixer=km;window.introBefore=km.decks[km.current].media.currentTime;});
 await page.getByRole('button',{name:/02.*INFRAMUNDO/}).click();await page.waitForFunction(()=>g!==oldGame&&g.assetsSettled,null,{timeout:120000});
 report.selection=await page.evaluate(()=>({sameMixer:km===oldMixer,oldDisposed:oldGame.disposed,key:km.track,continued:km.decks[km.current].media.currentTime>=introBefore,volume:g.volume}));assert.ok(report.selection.sameMixer&&report.selection.oldDisposed&&report.selection.continued);assert.equal(report.selection.key,'intro');assert.equal(report.selection.volume,37);
 await page.getByRole('button',{name:/INICIAR CARRERA/}).click();await page.evaluate(()=>{cancelAnimationFrame(g.frame);g.updateCountdown(1);g.updateCountdown(1);g.updateCountdown(1);g.syncAudio();g.emit();});await page.waitForTimeout(850);
 report.infernal=await page.evaluate(()=>({key:km.track,url:km.decks[km.current].media.currentSrc,duration:km.decks[km.current].media.duration,active:km.decks.filter(d=>!d.media.paused).length}));assert.equal(report.infernal.key,'infernal');assert.ok(report.infernal.url.includes('Turbo'));assert.ok(report.infernal.duration>140);assert.equal(report.infernal.active,1);
 await page.getByRole('button',{name:'Ajustes de sonido',exact:true}).click();await page.setViewportSize({width:844,height:390});await page.screenshot({path:'tmp/neonkart-audio-mobile.png'});
 report.layout=await page.evaluate(()=>{const r=document.querySelector('.nk-sound-panel').getBoundingClientRect();return{left:r.left,right:r.right,bottom:r.bottom,height:innerHeight,width:innerWidth};});assert.ok(report.layout.left>=0&&report.layout.right<=844&&report.layout.bottom<=390);
 await page.keyboard.press('Escape');assert.equal(await page.getByRole('button',{name:'Ajustes de sonido',exact:true}).getAttribute('aria-expanded'),'false');assert.equal(await page.evaluate(()=>g.mode),'race');
 report.errors=errors;console.log(JSON.stringify(report));await writeFile('tmp/neonkart-music-review.json',JSON.stringify(report,null,2));assert.deepEqual(errors,[]);
}finally{await browser.close();}
