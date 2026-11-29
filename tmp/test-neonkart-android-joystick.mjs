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
 assert.ok(await evaluate("!!document.querySelector('.nk-mobile-ui')"));await evaluate("cancelAnimationFrame(kartTest.frame);kartTest.reset();kartTest.mode='menu';kartTest.emit();kartTest.clock.getDelta();kartTest.frame=requestAnimationFrame(kartTest.loop)");await wait(400);
 await tap('.nk-intro-start');await waitFor("kartTest.mode==='race'");
 assert.equal(await evaluate("document.querySelectorAll('.nk-item-card,.nk-threat-stack').length"),0);
 const center=await point('.nk-joystick');
 const start=async(p,id=1)=>send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id}]});
 const move=async points=>send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points});
 const release=()=>send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await start(center);await move([{x:center.x+14,y:center.y-28,id:1}]);await wait(500);
 const right=await evaluate('({stick:{...kartTest.stick},speed:kartTest.speed,heading:kartTest.heading})');
 assert.ok(right.stick.x>0&&right.stick.y<0&&right.speed>0&&right.heading<0,JSON.stringify(right));
 const jump=await point('.nk-jump');await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:center.x+14,y:center.y-28,id:1},{...jump,id:2}]});await wait(100);
 assert.ok(await evaluate('kartTest.jumpY>0&&kartTest.touch.jump&&kartTest.stick.y<0'));
 await release();await wait(200);assert.deepEqual(await evaluate('kartTest.stick'),{x:0,y:0});assert.equal(await evaluate('kartTest.touch.jump'),false);
 await start(center);await move([{x:center.x-30,y:center.y,id:1}]);
 const gas=await point('.nk-gas');await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:center.x-30,y:center.y,id:1},{...gas,id:2}]});await wait(250);
 assert.ok(await evaluate('kartTest.stick.x<0&&kartTest.touch.gas'));
 await release();await wait(200);assert.deepEqual(await evaluate('kartTest.stick'),{x:0,y:0});assert.equal(await evaluate('kartTest.touch.gas'),false);
 await start(center);await move([{x:center.x+160,y:center.y,id:1}]);await wait(100);assert.equal(await evaluate('kartTest.stick.x'),1);
 await send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await wait(150);assert.deepEqual(await evaluate('kartTest.stick'),{x:0,y:0});
 await evaluate("kartTest.items.inventory.weapon={type:'water',ammo:3};kartTest.items.inventory.cooldown=0;kartTest.emit()");await wait(300);
 await start(center);await move([{x:center.x,y:center.y-24,id:1}]);const fire=await point('.nk-fire');await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:center.x,y:center.y-24,id:1},{...fire,id:2}]});await wait(120);
 assert.equal(await evaluate('kartTest.items.inventory.weapon.ammo'),2);await release();
 const adb=process.env.LOCALAPPDATA+'/Android/Sdk/platform-tools/adb.exe';await start(center);await move([{x:center.x+25,y:center.y-20,id:1}]);
 execFileSync(adb,['-s','emulator-5558','shell','input','keyevent','4']);await wait(350);assert.equal(await evaluate('kartTest.mode'),'pause');assert.deepEqual(await evaluate('kartTest.stick'),{x:0,y:0});await release();
 await evaluate("[...document.querySelectorAll('.nk-race-panel button')].find(b=>b.textContent.includes('CONTINUAR')).click()");await wait(350);assert.equal(await evaluate('kartTest.mode'),'race');
 assert.deepEqual(await evaluate('kartTest.stick'),{x:0,y:0});
 // A frozen gameplay snapshot includes every compact indicator at the same time.
 await evaluate("cancelAnimationFrame(kartTest.frame);kartTest.police.state.phase='chase';kartTest.police.spawn(kartTest.player.root.position,31);kartTest.curse.remaining=3.2;kartTest.items.inventory.boostRemaining=4.8;kartTest.items.targetHint={distance:8,ready:true};kartTest.emit();kartTest.updateCamera(0);kartTest.renderFrame(0)");await wait(400);
 const layout=await evaluate(`(()=>{const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};return {viewport:[innerWidth,innerHeight],joystick:box('.nk-joystick'),pursuit:box('.nk-mobile-pursuit'),status:box('.nk-mobile-status'),weapon:box('.nk-fire'),actions:box('.nk-touch-right'),speed:box('.nk-speed'),crate:box('.nk-mobile-crate'),large:document.querySelectorAll('.nk-item-card,.nk-threat-stack').length,ammo:document.querySelector('.nk-fire-ammo').textContent}})()`);
 assert.equal(layout.large,0);assert.equal(layout.ammo,'2');assert.ok(layout.status.right<layout.viewport[0]*.25);assert.ok(layout.status.bottom<layout.joystick.y);assert.ok(layout.weapon.y>layout.viewport[1]*.7);
 capture('neonkart-android-joystick-city');
 await tap('.nk-camera-button');await evaluate('kartTest.updateCamera(.1);kartTest.renderFrame(0)');await wait(300);capture('neonkart-android-joystick-cockpit');
 report.push({right,layout,errors});writeFileSync('tmp/neonkart-android-joystick-tests.json',JSON.stringify(report,null,2));assert.equal(errors.length,0);console.log('JOYSTICK AND COMPACT HUD OK',JSON.stringify(report));
}finally{ws.close();}
