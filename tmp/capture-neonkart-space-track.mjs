import { chromium } from '@playwright/test';
const cameras=[
  ['f',[150,13,-145],[15,20,-215]],
  ['g',[145,18,-145],[10,9,-215]],
];
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try{
const page=await browser.newPage({viewport:{width:1600,height:900}});
await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState; window.menuCaptureKart=this;')});});
await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
await page.locator('.nk-circuit-select button').nth(2).click();
await page.waitForFunction(()=>window.menuCaptureKart?.circuit==='space'&&window.menuCaptureKart?.assetsSettled,null,{timeout:60000});
await page.evaluate(()=>{const g=window.menuCaptureKart;cancelAnimationFrame(g.frame);for(const child of document.querySelector('.neonkart').children)if(!child.classList.contains('nk-world'))child.style.display='none';g.player.root.visible=false;for(const kart of g.karts.slice(1))kart.root.visible=false;for(const ped of g.pedestrians)ped.holder.visible=false;g.coins.root.visible=false;g.trampolines.root.visible=false;g.items.root.visible=false;g.camera.fov=67;g.camera.updateProjectionMatrix();});
for(const [name,position,look] of cameras){await page.evaluate(({position,look})=>{const g=window.menuCaptureKart;g.track.update(18,false,{x:position[0],z:position[2]});g.camera.position.set(...position);g.camera.lookAt(...look);g.renderer.render(g.scene,g.camera);},{position,look});await page.locator('.nk-world canvas').first().screenshot({path:`tmp/neonkart-space-track-${name}.jpg`,type:'jpeg',quality:75});}
console.log('captured',cameras.map(c=>c[0]).join(','));
}finally{await browser.close();}
