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



const report={};
try{
 await send('Runtime.enable');await grabGame();await waitFor('kartTest.assetsSettled');
 report.initial=await evaluate(`({mode:kartTest.mode,full:document.querySelector('.nk-display-toggle').getAttribute('aria-pressed'),native:window.Capacitor?.isNativePlatform?.(),viewport:[innerWidth,innerHeight]})`);
 assert.equal(report.initial.mode,'menu');assert.equal(report.initial.full,'true');
 await tap('.nk-display-toggle');
 report.windowed=await evaluate(`({full:document.querySelector('.nk-display-toggle').getAttribute('aria-pressed'),classed:document.querySelector('.neonkart').classList.contains('nk-windowed'),viewport:[innerWidth,innerHeight],button:(()=>{const r=document.querySelector('.nk-display-toggle').getBoundingClientRect();return[r.x,r.y,r.right,r.bottom]})()})`);
 assert.equal(report.windowed.full,'false');assert.equal(report.windowed.classed,true);capture('neonkart-windowed');
 await tap('.nk-display-toggle');assert.equal(await evaluate(`document.querySelector('.nk-display-toggle').getAttribute('aria-pressed')`),'true');
 await tap('.nk-intro-start');await waitFor(`kartTest.mode==='race'`);await tap('.nk-pause-button');
 assert.equal(await evaluate('kartTest.mode'),'pause');
 report.pause=await evaluate(`(()=>{const p=document.querySelector('.nk-race-panel').getBoundingClientRect(),b=document.querySelector('.nk-main-menu').getBoundingClientRect();return{panel:[p.top,p.bottom],menu:[b.top,b.bottom],viewport:innerHeight,visible:b.top>=0&&b.bottom<=innerHeight}})()`);
 assert.ok(report.pause.visible,JSON.stringify(report.pause));capture('neonkart-pause-menu');
 await tap('.nk-main-menu');await waitFor(`kartTest.mode==='menu'`);
 assert.ok(await evaluate(`!!document.querySelector('.nk-circuit-select')`));
 await tap('.nk-circuit-select button:nth-child(2)');await wait(700);await grabGame();await waitFor(`kartTest.circuit==='infernal'&&kartTest.assetsSettled`);
 report.infernal=await evaluate(`({mode:kartTest.mode,circuit:kartTest.circuit,title:document.querySelector('.nk-intro-panel h1').textContent})`);
 assert.equal(report.infernal.mode,'menu');assert.equal(report.infernal.circuit,'infernal');
 await tap('.nk-intro-start');await waitFor(`kartTest.mode==='race'`);
 assert.equal(await evaluate('kartTest.circuit'),'infernal');
 await tap('.nk-pause-button');await tap('.nk-main-menu');await waitFor(`kartTest.mode==='menu'`);
 await tap('.nk-circuit-select button:nth-child(1)');await wait(500);await grabGame();await waitFor(`kartTest.circuit==='city'&&kartTest.assetsSettled`);
 assert.equal(errors.length,0);writeFileSync('tmp/neonkart-menu-display-test.json',JSON.stringify({report,errors},null,2));console.log('NATIVE DISPLAY + MENU OK',JSON.stringify(report));
}finally{ws.close();}
