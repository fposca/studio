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

console.log(await evaluate(`(()=>{const e=document.querySelector('.halloween-objective-minimize'),b=e?.getBoundingClientRect();return {guide:document.querySelector('.halloween-objective')?.outerHTML,loading:!!document.querySelector('.halloween-loading-screen'),panel:!!document.querySelector('[role=dialog]'),hit:b&&document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.outerHTML};})()`));
capture('halloween-android-before-minimize-110');
ws.close();
