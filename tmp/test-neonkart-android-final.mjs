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

const report=[];
try {
 await send('Runtime.enable');await grabGame();await waitFor('kartTest.assetsSettled');
 await tap('.nk-graphics-trigger');await tap('.nk-graphics-footer button:first-child');
 await evaluate("document.querySelectorAll('.nk-graphics-fields input')[1].click()");await wait(300);await tap('.nk-graphics-footer button:last-child');
 for(const circuit of ['city','infernal']) {
  if(circuit==='infernal') {
   await evaluate("kartTest.mode='menu';kartTest.emit()");await wait(350);await tap('.nk-circuit-select button:last-child');await wait(2000);await grabGame();await waitFor("kartTest.circuit==='infernal'&&kartTest.assetsSettled");
  }
  await tap('.nk-intro-panel .nk-primary');await waitFor("kartTest.mode==='race'");await wait(6500);
  const state=await evaluate("({circuit:kartTest.circuit,settings:kartTest.graphics,performance:kartTest.performance,renderer:[kartTest.renderer.domElement.width,kartTest.renderer.domElement.height],ready:kartTest.assetsSettled,externals:performance.getEntriesByType('resource').map(r=>r.name).filter(n=>!n.startsWith('https://localhost/')&&!n.startsWith('data:')&&!n.startsWith('blob:'))})");
  assert.ok(state.performance.fps>=20&&state.performance.fps<=32,JSON.stringify(state));assert.equal(state.externals.length,0);report.push(state);capture('neonkart-android-final-'+circuit);console.log('FINAL APK',state);
  await tap('.nk-pause-button');assert.equal(await evaluate('kartTest.mode'),'pause');
 }
 writeFileSync('tmp/neonkart-android-final-tests.json',JSON.stringify({report,errors},null,2));assert.equal(errors.length,0);
 // Leave the installed app at the city selection screen for the user.
 await evaluate("kartTest.mode='menu';kartTest.emit()");await wait(350);await tap('.nk-circuit-select button:first-child');await wait(2000);await grabGame();await waitFor("kartTest.circuit==='city'&&kartTest.assetsSettled");
}finally{ws.close();}
