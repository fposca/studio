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

const adb=process.env.LOCALAPPDATA+'/Android/Sdk/platform-tools/adb.exe';
const device=(...args)=>execFileSync(adb,['-s','emulator-5558',...args]);
const select=async(index,value)=>{await evaluate(`(()=>{const e=document.querySelectorAll('.nk-graphics-fields select')[${index}];e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}));})()`);await wait(300);};
const report=[];
try {
 await send('Runtime.enable');await grabGame();await waitFor('kartTest.assetsSettled');
 // Persisted settings from the city test, verified again after a full reload.
 const saved=await evaluate("JSON.parse(localStorage.getItem('neonkart.graphics.v1'))");
 await send('Page.reload');await wait(2500);await grabGame();await waitFor('kartTest?.assetsSettled');
 assert.deepEqual(await evaluate('kartTest.graphics'),saved);
 console.log('PERSISTENCE OK',saved);
 await tap('.nk-circuit-select button:last-child');await wait(2500);await grabGame();await waitFor("kartTest?.circuit==='infernal'&&kartTest.assetsSettled");
 assert.deepEqual(await evaluate('kartTest.graphics'),saved);
 await tap('.nk-graphics-trigger');
 await select(0,'medium');await select(1,'80');await select(2,'on');await select(3,'60');
 assert.ok(await evaluate("kartTest.renderer.shadowMap.enabled&&kartTest.graphics.frameLimit===60&&kartTest.graphics.resolution===80"));
 await evaluate("(()=>{const inputs=document.querySelectorAll('.nk-graphics-fields input');for(const e of inputs)if(!e.checked)e.click();})()");
 await wait(300);assert.ok(await evaluate("kartTest.graphics.driverCamera&&kartTest.graphics.showFps"));
 await select(2,'off');await select(3,'30');
 device('shell','input','keyevent','4');await wait(400);assert.equal(await evaluate("document.querySelector('dialog').open"),false);
 assert.equal(await evaluate('kartTest.mode'),'menu');
 await tap('.nk-intro-panel .nk-primary');await waitFor("kartTest.mode==='race'");
 const gas=await point('.nk-gas');await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...gas,id:1}]});await wait(1000);
 const jump=await point('.nk-jump');await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...gas,id:1},{...jump,id:2}]});await wait(120);
 const jumped=await evaluate('({jumpY:kartTest.jumpY,jump:kartTest.touch.jump,speed:kartTest.speed})');assert.ok(jumped.jump&&jumped.jumpY>0);
 await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 // Grant a real inventory item in the harness, then use the actual touch control.
 await evaluate("kartTest.items.inventory.weapon={type:'water',ammo:3};kartTest.items.inventory.cooldown=0;kartTest.emit()");await wait(250);
 await tap('.nk-fire');assert.equal(await evaluate('kartTest.items.inventory.weapon.ammo'),2);
 await wait(3000);capture('neonkart-android-infernal-race');
 const before=await evaluate('({time:kartTest.time,position:kartTest.player.root.position.toArray()})');
 device('shell','input','keyevent','3');await wait(700);
 const hidden=await evaluate('({mode:kartTest.mode,time:kartTest.time})');assert.equal(hidden.mode,'pause');
 await wait(600);assert.equal(await evaluate('kartTest.time'),hidden.time);
 device('shell','am','start','-n','ar.com.neonboy.neonkart/.MainActivity');await wait(800);
 assert.equal(await evaluate('kartTest.mode'),'pause');
 // A deliberate tap resumes; returning from background never starts driving.
 const resume=await evaluate("(()=>{const b=[...document.querySelectorAll('.nk-race-panel button')].find(b=>b.textContent.includes('CONTINUAR'));return b?.className})()");
 await evaluate("[...document.querySelectorAll('.nk-race-panel button')].find(b=>b.textContent.includes('CONTINUAR')).click()");await wait(300);assert.equal(await evaluate('kartTest.mode'),'race');
 device('shell','input','keyevent','4');await wait(350);assert.equal(await evaluate('kartTest.mode'),'pause');
 report.push({circuit:'infernal',saved,settings:await evaluate('kartTest.graphics'),jumped,background: hidden,performance:await evaluate('kartTest.performance'),models:await evaluate('kartTest.karts.map(k=>k.loaded)'),errors});
 console.log('INFERNAL, BACK, BACKGROUND, AMMO OK',report[0]);
 writeFileSync('tmp/neonkart-android-infernal-tests.json',JSON.stringify(report,null,2));assert.equal(errors.length,0);
}finally{ws.close();}
