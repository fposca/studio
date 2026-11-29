import { chromium } from '@playwright/test';
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const p=await b.newPage({viewport:{width:1365,height:768}});p.on('console', m=>console.log(m.type(),m.text().slice(0,1200)));p.on('pageerror',e=>console.log('PAGE',e.message));await p.goto('http://127.0.0.1:5177/');await p.getByRole('button',{name:/10.*PUERTO MADERO/i}).click();await p.getByRole('button',{name:/INICIAR CARRERA/i}).click({timeout:90000});
await p.evaluate(()=>{const n=document.querySelector('main.neonkart');let f=n[Object.keys(n).find(k=>k.startsWith('__reactFiber$'))],g;while(f&&!g){for(let h=f.memoizedState;h&&typeof h==='object';h=h.next)if(h.memoizedState?.current?.player?.root)g=h.memoizedState.current;f=f.return;}cancelAnimationFrame(g.frame);g.mode='race';g.emit();window.g=g;});
await p.evaluate(()=>{window.g.track.root.traverse(o=>{if(o.isMesh&&o.material?.map){o.material.needsUpdate=true;}})});
await p.addStyleTag({content:'.nk-countdown{display:none!important}'});
for(const [name,pos,target] of [['overview',[-170,105,235],[0,0,0]],['bridge',[-136,12,-38],[12,15,-86]],['ship',[131,12,105],[0,9,90]]]){await p.evaluate(({pos,target})=>{const g=window.g;g.camera.position.set(...pos);g.camera.lookAt(...target);g.renderFrame(0);},{pos,target});await p.screenshot({path:`tmp/puerto-recompile-${name}.jpg`,type:'jpeg',quality:85});}
await b.close();
