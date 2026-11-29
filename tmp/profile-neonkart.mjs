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




await send('Runtime.enable');await grabGame();
await evaluate("kartTest.returnToMenu();[...document.querySelectorAll('.nk-circuit-select button,button')].find(b=>b.textContent.includes('02 INFRAMUNDO')).click()");await wait(900);await grabGame();await waitFor('kartTest.assetsSettled');
await tap('.nk-intro-start');await waitFor("kartTest.mode==='race'");
await evaluate('cancelAnimationFrame(kartTest.frame);kartTest.muted=true;kartTest.syncAudio()');
const result=await evaluate(`(()=>{const g=kartTest,meshes=[],lights=[];g.scene.traverseVisible(o=>{if(o.isMesh){const a=o.geometry;meshes.push({name:o.name||o.parent?.name||o.type,triangles:(a.index?.count||a.attributes.position?.count||0)/3*(o.isInstancedMesh?o.count:1),skin:!!o.isSkinnedMesh,culled:o.frustumCulled,material:[].concat(o.material).map(m=>m.type).join(',')});}if(o.isLight)lights.push({type:o.type,intensity:o.intensity,visible:o.visible});});const metrics=[];for(const front of [false,true]){g.graphics.driverCamera=front;for(let i=0;i<12;i++)g.renderFrame(.1);const times=[];for(let i=0;i<50;i++){const t=performance.now();g.renderFrame(.1);g.renderer.getContext().finish();times.push(performance.now()-t);}times.sort((a,b)=>a-b);metrics.push({front,median:times[25],p95:times[47],calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles});}return {viewport:[innerWidth,innerHeight],tier:g.graphicsTier,metrics,lights,meshes:meshes.length,largest:meshes.sort((a,b)=>b.triangles-a.triangles).slice(0,18),pedestrians:g.pedestrians.length};})()`);
console.log(JSON.stringify(result));writeFileSync('tmp/neonkart-perf-before.json',JSON.stringify(result,null,2));capture('neonkart-infernal-before');
await send('Page.reload');ws.close();
