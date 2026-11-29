import {writeFileSync} from 'node:fs';
const targets=await(await fetch('http://127.0.0.1:9226/json')).json();
const ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej;});
let id=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')console.log('JS ERROR',JSON.stringify(m.params));};
const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
await send('Runtime.enable');
console.log(await evaluate(`(()=>{const el=document.getElementById('root'),key=Object.keys(el).find(k=>k.startsWith('__reactContainer'));const seen=new Set();function walk(f){if(!f||seen.has(f))return null;seen.add(f);for(let h=f.memoizedState;h;h=h.next){const v=h.memoizedState;if(v?.renderer&&v?.start)return v;if(v?.current?.renderer)return v.current;}return walk(f.child)||walk(f.sibling)||walk(f.alternate);}window.kartTest=walk(el[key]);const g=kartTest;return {game:!!g,mode:g?.mode,ready:g?.assetsSettled,loadError:g?.loadError,viewport:[innerWidth,innerHeight],native:Capacitor?.getPlatform(),graphics:g?.graphics,models:g?.karts.map(k=>k.loaded),ped:g?.pedestrians.map(p=>p.loaded||!!g.pedSources?.walk),gpu:g?.renderer.getContext().getParameter(g.renderer.getContext().RENDERER)};})()`));
for(let i=0;i<90;i++){if(await evaluate('kartTest?.assetsSettled'))break;await new Promise(r=>setTimeout(r,1000));}
console.log('FINAL',await evaluate(`({ready:kartTest?.assetsSettled,error:kartTest?.loadError,text:document.querySelector('.nk-load')?.textContent,graphics:kartTest?.graphics})`));
ws.close();
