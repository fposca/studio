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



try {
 await send('Runtime.enable');await grabGame();await waitFor('kartTest.assetsSettled');
 await tap('.nk-intro-start');await waitFor("kartTest.mode==='race'");
 const gas={...await point('.nk-gas'),id:1},left={...await point('.nk-jump-left'),id:2},right={...await point('.nk-touch-right .nk-jump'),id:3};
 const touch=(type,touchPoints)=>send('Input.dispatchTouchEvent',{type,touchPoints});
 await touch('touchStart',[gas]);await wait(500);
 const before=await evaluate('kartTest.speed');assert.ok(before>0);
 await touch('touchStart',[gas,left]);await wait(160);
 const jumping=await evaluate('({gas:kartTest.touch.gas,left:kartTest.touch.jumpLeft,y:kartTest.jumpY,speed:kartTest.speed})');
 assert.ok(jumping.gas&&jumping.left&&jumping.y>0&&jumping.speed>before,JSON.stringify(jumping));
 await touch('touchEnd',[left]);await wait(100);console.log('partial release',await evaluate('kartTest.touch'));
 assert.ok(await evaluate('kartTest.touch.gas&&!kartTest.touch.jumpLeft'));
 await touch('touchStart',[gas,right]);await wait(80);await touch('touchStart',[gas,right,left]);await wait(80);
 assert.ok(await evaluate('kartTest.touch.jump&&kartTest.touch.jumpLeft'));
 await touch('touchEnd',[left]);await wait(100);
 assert.ok(await evaluate('kartTest.touch.jump&&!kartTest.touch.jumpLeft&&kartTest.jumpHeld'));
 await touch('touchCancel',[]);await wait(100);
 assert.ok(await evaluate('!kartTest.touch.jump&&!kartTest.touch.jumpLeft&&!kartTest.touch.gas'));
 await touch('touchStart',[gas,left]);await wait(70);await evaluate('kartTest.togglePause()');await wait(150);
 assert.ok(await evaluate("kartTest.mode==='pause'&&!kartTest.touch.jumpLeft&&!kartTest.touch.gas"));await touch('touchEnd',[]);
 await evaluate('kartTest.togglePause()');await wait(200);
 await evaluate("cancelAnimationFrame(kartTest.frame);kartTest.police.state.phase='chase';kartTest.police.spawn(kartTest.player.root.position,31);kartTest.curse.remaining=3.2;kartTest.items.inventory.boostRemaining=4.8;kartTest.emit();kartTest.updateCamera(0);kartTest.renderFrame(0)");await wait(250);
 capture('neonkart-android-left-jump');
 const layouts=[];
 for(const [width,height] of [[915,412],[740,360],[568,320]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});await wait(200);
  const layout=await evaluate(`(()=>{const box=s=>{const b=document.querySelector(s).getBoundingClientRect();return{x:b.x,y:b.y,right:b.right,bottom:b.bottom}};return{viewport:[innerWidth,innerHeight],jump:box('.nk-jump-left'),stick:box('.nk-joystick'),help:box('.nk-camera-help'),status:box('.nk-mobile-status'),actions:box('.nk-touch-right')}})()`);
  assert.ok(layout.jump.x>layout.stick.right);assert.ok(layout.jump.bottom<layout.help.y);assert.ok(layout.status.bottom<layout.jump.y);assert.ok(layout.jump.right<layout.actions.x);layouts.push(layout);
 }
 assert.equal(errors.length,0);writeFileSync('tmp/neonkart-left-jump-tests.json',JSON.stringify({jumping,layouts,errors},null,2));console.log('LEFT JUMP OK: throttle + jump, independent duplicate buttons, cancel/pause cleanup, 3 screen sizes.');
} finally {await send('Emulation.clearDeviceMetricsOverride');await send('Page.reload');ws.close();}
