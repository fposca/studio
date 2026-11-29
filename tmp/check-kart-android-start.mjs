import {chromium} from '@playwright/test';
const browser=await chromium.connectOverCDP('http://127.0.0.1:9226');
const page=browser.contexts()[0].pages()[0];
console.log(await page.evaluate(()=>({title:document.title,viewport:[innerWidth,innerHeight],text:document.body.innerText.slice(-1000),native:globalThis.Capacitor?.getPlatform(),rootKeys:Object.keys(document.getElementById('root'))})));
await page.evaluate(()=>{
 const el=document.getElementById('root'),key=Object.keys(el).find(k=>k.startsWith('__reactContainer'));
 const seen=new Set();function walk(f){if(!f||seen.has(f))return null;seen.add(f);for(let h=f.memoizedState;h;h=h.next){const v=h.memoizedState;if(v?.renderer&&v?.start)return v;if(v?.current?.renderer)return v.current;}return walk(f.child)||walk(f.sibling)||walk(f.alternate);}
 window.kartTest=walk(el[key]);
});
console.log(await page.evaluate(()=>({game:!!window.kartTest,ready:kartTest?.assetsSettled,error:kartTest?.loadError,mode:kartTest?.mode,graphics:kartTest?.graphics,loaded:kartTest?.karts.map(k=>k.loaded)})));
await page.waitForFunction(()=>window.kartTest?.assetsSettled,null,{timeout:120000});
await page.screenshot({path:'tmp/neonkart-android-menu.png',timeout:60000});
console.log('ANDROID READY');await browser.close();
