import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const target=(await(await fetch('http://127.0.0.1:9226/json')).json()).find(t=>t.type==='page');
const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej;});
let id=0;const pending=new Map(),errors=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params);};
const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const waitFor=async expression=>{for(let i=0;i<150;i++){if(await evaluate(expression))return;await wait(500);}throw Error('Timed out: '+expression);};
const capture=name=>{const adb=process.env.LOCALAPPDATA+'/Android/Sdk/platform-tools/adb.exe';execFileSync(adb,['-s','emulator-5558','shell','screencap','-p','/sdcard/neonkart-test.png']);execFileSync(adb,['-s','emulator-5558','pull','/sdcard/neonkart-test.png','tmp/'+name+'.png'],{stdio:'ignore'});};
const point=selector=>evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing control');const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
const tap=async selector=>{const p=await point(selector);await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(450);};
const grabGame=()=>evaluate(`(()=>{const el=document.getElementById('root'),key=Object.keys(el).find(k=>k.startsWith('__reactContainer'));const seen=new Set();function walk(f){if(!f||seen.has(f))return null;seen.add(f);for(let h=f.memoizedState;h;h=h.next){const v=h.memoizedState;if(v?.renderer&&v?.start&&!v.disposed)return v;if(v?.current?.renderer&&!v.current.disposed)return v.current;}return walk(f.child)||walk(f.sibling)||walk(f.alternate);}window.kartTest=walk(el[key]);return !!kartTest;})()`);



try{
 await send('Runtime.enable');await grabGame();await waitFor('kartTest.assetsSettled');
 await send('Emulation.setDeviceMetricsOverride',{width:568,height:272,deviceScaleFactor:1,mobile:true});await wait(250);
 const menu=await evaluate(`(()=>{const p=document.querySelector('.nk-intro-panel'),s=document.querySelector('.nk-intro-start');const r=p.getBoundingClientRect();s.scrollIntoView({block:'nearest'});return {panel:[r.top,r.bottom],scrollable:p.scrollHeight>p.clientHeight,viewport:innerHeight}})()`);
 assert.ok(menu.panel[0]>=0&&menu.panel[1]<=272&&menu.scrollable,JSON.stringify(menu));
 await evaluate("document.querySelector('.nk-intro-start').click()");await waitFor("kartTest.mode==='race'");
 await evaluate('kartTest.togglePause()');await wait(250);
 const pause=await evaluate(`(()=>{const p=document.querySelector('.nk-race-panel'),m=document.querySelector('.nk-main-menu');const r=p.getBoundingClientRect();m.scrollIntoView({block:'nearest'});return {panel:[r.top,r.bottom],scrollable:p.scrollHeight>p.clientHeight,viewport:innerHeight}})()`);
 assert.ok(pause.panel[0]>=0&&pause.panel[1]<=272&&pause.scrollable,JSON.stringify(pause));
 await evaluate("document.querySelector('.nk-main-menu').click()");await waitFor("kartTest.mode==='menu'");
 console.log('SMALL WINDOW OK',JSON.stringify({menu,pause}));
}finally{await send('Emulation.clearDeviceMetricsOverride');await send('Page.reload');ws.close();}
