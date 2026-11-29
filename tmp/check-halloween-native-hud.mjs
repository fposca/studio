import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
const targets=await (await fetch('http://127.0.0.1:9224/json')).json();
const target=targets.find(t=>t.type==='page');
const ws=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
let id=0;const pending=new Map();
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}};
const send=(method,params)=>new Promise((resolve,reject)=>{const next=++id;pending.set(next,{resolve,reject});ws.send(JSON.stringify({id:next,method,params}));});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw r.exceptionDetails;return r.result.value;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const adb=path.join(process.env.LOCALAPPDATA,'Android/Sdk/platform-tools/adb.exe');
const capture=name=>{execFileSync(adb,['-s','emulator-5554','shell','screencap','-p',`/sdcard/${name}.png`]);execFileSync(adb,['-s','emulator-5554','pull',`/sdcard/${name}.png`,`tmp/${name}.png`]);};
console.log('Initial',await evaluate(`({width:innerWidth,height:innerHeight,hasSave:!!localStorage.getItem('neonboy-halloween-save-v2'),title:document.title})`));
await evaluate(`document.querySelector('.halloween-start-actions .is-primary')?.click()`);
for(let i=0;i<120;i++){
 if(await evaluate(`!!document.querySelector('.halloween-objective')`))break;
 await evaluate(`document.querySelector('.welcome-tour-top button')?.click()`);
 await wait(500);
}
const layout=await evaluate(`(()=>{
 const rect=s=>{const b=document.querySelector(s)?.getBoundingClientRect();return b?{x:b.x,y:b.y,width:b.width,height:b.height,bottom:b.bottom,right:b.right}:null};
 return {title:document.querySelector('.halloween-title h1')?.textContent,viewport:[innerWidth,innerHeight],header:rect('.halloween-header'),objective:rect('.halloween-objective'),status:rect('.halloween-hud-status'),controls:rect('.halloween-touch-controls'),scroll:document.documentElement.scrollHeight-innerHeight,buttons:[...document.querySelectorAll('.halloween-nav button')].map(b=>({text:b.textContent,width:b.offsetWidth,height:b.offsetHeight}))};
})()`);
if(!layout.objective || layout.objective.y<layout.header.bottom || layout.scroll>1 || layout.buttons.some(b=>b.width<44||b.height<44))throw new Error('Native layout failed '+JSON.stringify(layout));
console.log('Native layout',JSON.stringify(layout));
await evaluate(`document.querySelector('.halloween-settings-button').click()`);
await wait(300);
await evaluate(`document.querySelector('.halloween-graphics-fps input').click()`);
await evaluate(`document.querySelector('.halloween-panel-top > button').click()`);
for(let i=0;i<30;i++){if(await evaluate(`!!document.querySelector('.halloween-perf-hud')`))break;await wait(500);}
const fps=await evaluate(`(()=>{const b=document.querySelector('.halloween-perf-hud button').getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};})()`);
await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:fps.x,y:fps.y}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(300);
if(await evaluate(`!!document.querySelector('.halloween-perf-hud') || JSON.parse(localStorage.getItem('neonboy.halloween.graphics.v1')).showFps`))throw new Error('FPS close failed on Android');
console.log('Native FPS dismissed with touch; preference saved');
await wait(3500);capture('halloween-android-hud-109');
await evaluate(`document.querySelector('.halloween-settings-button').click()`);await wait(200);capture('halloween-android-settings-109');
await evaluate(`document.querySelector('.halloween-panel-top > button').click()`);
writeFileSync('tmp/halloween-native-hud-result.json',JSON.stringify(layout,null,2));
ws.close();
