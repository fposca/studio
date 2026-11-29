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

await tap('.halloween-prompt');
for(let i=0;i<20;i++){if(await evaluate(`!!document.querySelector('.dialogue-close')`))break;await wait(200);}
if(!await evaluate(`!!document.querySelector('.dialogue-close')`))throw new Error('Talk button did not open conversation');
console.log('Native bottom action opens conversation');
await tap('.dialogue-close');
if(await evaluate(`!!document.querySelector('.dialogue-close')`))throw new Error('Conversation did not close');
console.log('Returned to gameplay');
ws.close();
