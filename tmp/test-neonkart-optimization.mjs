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
await send('Runtime.enable');
try{
 for(const circuit of ['infernal','city']){
  await grabGame();await waitFor('kartTest.assetsSettled');
  await evaluate(`kartTest.returnToMenu();[...document.querySelectorAll('button')].find(b=>b.textContent.includes('${circuit==='infernal'?'02 INFRAMUNDO':'01 9 DE JULIO'}')).click()`);
  await wait(800);await grabGame();await waitFor('kartTest.assetsSettled');
  await tap('.nk-intro-start');await waitFor("kartTest.mode==='race'");
  await evaluate('cancelAnimationFrame(kartTest.frame);kartTest.goRemaining=0;kartTest.muted=true;kartTest.syncAudio()');
  const checks=await evaluate(`(()=>{const g=kartTest;const lights=()=>{let n=0;g.scene.traverseVisible(o=>{if(o.isLight)n++});return n;};const counts=[lights()];
   const loaded=g.karts.every(k=>k.loaded)&&g.pedestrians.every(p=>p.mixer||p.kind==='wheelchair');
   const modes=[];
   for(const kind of ['elder','saladino','witch','wheelchair']){
    const p=g.pedestrians.find(p=>p.kind===kind);const modesToTest=kind==='elder'?['idle','walk','fall']:kind==='wheelchair'?['walk','fall']:['walk','cast','fall'];
    for(const mode of modesToTest){g.setPedVisual(p,mode);p.mixer?.update(.15);g.renderFrame(.1);modes.push(kind+':'+mode);}
   }
   g.police.state.phase='chase';g.police.spawn(g.player.root.position,30);g.police.lights(true);g.renderFrame(.1);counts.push(lights());
   const siren=g.police.sirenLight.intensity;
   for(let i=0;i<120;i++){g.hazards?.update(.05,[{id:'player',from:g.player.root.position,to:g.player.root.position}]);if(i%6===0){g.renderFrame(.1);counts.push(lights());}}
   g.police.reset();counts.push(lights());
   g.reset();g.mode='race';g.countdownRemaining=0;g.goRemaining=0;g.updateCamera(.1);g.renderFrame(.1);g.emit();
   return {circuit:g.circuit,loaded,modes,lightCounts:[...new Set(counts)],siren,models:g.karts.map(k=>k.loaded),triangles:g.renderer.info.render.triangles,settings:g.graphics};})()`);
  assert.equal(checks.loaded,true);assert.equal(checks.lightCounts.length,1);assert.equal(checks.siren,165);report.push(checks);
  capture('neonkart-'+circuit+'-optimized-exterior');
  await evaluate("kartTest.cameraRig.setCockpit();kartTest.updateCamera(.1);kartTest.renderFrame(.1);kartTest.emit()");
  capture('neonkart-'+circuit+'-optimized-interior');
  await evaluate("kartTest.clock.getDelta();kartTest.lastFrameAt=0;kartTest.frame=requestAnimationFrame(kartTest.loop)");
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...(await point('.nk-touch-right .nk-gas')),id:2}]});await wait(2000);
  const motion=await evaluate('({speed:kartTest.speed,time:kartTest.time,mode:kartTest.mode})');assert.ok(motion.speed>0);report.push({circuit,motion});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(4500);
  report.push(await evaluate('({circuit:kartTest.circuit,performance:kartTest.performance,programs:kartTest.renderer.info.programs.length})'));
  await evaluate('kartTest.returnToMenu()');
 }
 assert.equal(errors.length,0,JSON.stringify(errors));console.log(JSON.stringify(report));writeFileSync('tmp/neonkart-optimization-checks.json',JSON.stringify({report,errors},null,2));
}finally{await send('Page.reload');ws.close();}
