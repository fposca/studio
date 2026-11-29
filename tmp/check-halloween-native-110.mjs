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

const tap=async selector=>{
 const point=await evaluate(`(()=>{const b=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};})()`);
 await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(800);
};
await evaluate(`document.querySelector('.halloween-start-actions .is-primary')?.click()`);
for(let i=0;i<120;i++){if(await evaluate(`!!document.querySelector('.halloween-objective')`))break;await wait(500);}
if(await evaluate(`!!document.querySelector('.halloween-objective-restore')`))await tap('.halloween-objective-restore');
await tap('.halloween-objective-minimize');
if(!await evaluate(`document.querySelector('.halloween-objective').dataset.minimized==='true'`))throw new Error('Minimize failed');
capture('halloween-android-minimized-110');
await tap('.halloween-objective-restore');
if(!await evaluate(`document.querySelector('.halloween-objective').dataset.minimized==='false'`))throw new Error('Restore failed');
const layout=await evaluate(`(()=>{
 const rect=s=>{const e=document.querySelector(s),b=e?.getBoundingClientRect();return b?{x:b.x,y:b.y,width:b.width,height:b.height,bottom:b.bottom,right:b.right,text:e.textContent}:null};
 return {viewport:[innerWidth,innerHeight],objective:rect('.halloween-objective'),prompt:rect('.halloween-prompt'),joystick:rect('.halloween-joystick'),actions:rect('.halloween-touch-actions'),promptCount:document.querySelectorAll('.halloween-prompt').length};
})()`);
const overlaps=(a,b)=>a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y;
if(layout.prompt && (layout.prompt.y<layout.viewport[1]*.8||overlaps(layout.prompt,layout.joystick)||overlaps(layout.prompt,layout.actions)))throw new Error('Action placement failed '+JSON.stringify(layout));
if(layout.promptCount>1)throw new Error('Duplicate action');
console.log('Native 1.0.10',JSON.stringify(layout));
capture('halloween-android-action-110');
writeFileSync('tmp/halloween-native-110-result.json',JSON.stringify(layout,null,2));
ws.close();
