import { chromium } from '@playwright/test';
const shots={
  infernal:[
    {name:'a',position:[-43,25,10],look:[-120,10,-80]},
    {name:'b',position:[-20,28,-95],look:[-165,8,-70]},
    {name:'c',position:[-130,38,30],look:[-150,3,-90]},
  ],
  space:[
    {name:'a',position:[0,35,-70],look:[35,55,-195]},
    {name:'b',position:[95,26,-115],look:[30,55,-190]},
    {name:'c',position:[-20,28,-105],look:[30,50,-190]},
  ],
};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try{
  for(const [circuit,cameras] of Object.entries(shots)){
    const page=await browser.newPage({viewport:{width:1600,height:900},deviceScaleFactor:1});
    await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState; window.menuCaptureKart=this;')});});
    await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
    await page.locator('.nk-circuit-select button').nth(circuit==='infernal'?1:2).click();
    await page.waitForFunction(id=>window.menuCaptureKart?.circuit===id&&window.menuCaptureKart?.assetsSettled,circuit,{timeout:60000});
    const info=await page.evaluate(()=>{const g=window.menuCaptureKart;cancelAnimationFrame(g.frame);for(const child of document.querySelector('.neonkart').children)if(!child.classList.contains('nk-world'))child.style.display='none';g.player.root.visible=false;for(const kart of g.karts.slice(1))kart.root.visible=false;for(const ped of g.pedestrians)ped.holder.visible=false;g.coins.root.visible=false;g.trampolines.root.visible=false;g.items.root.visible=false;g.camera.fov=67;g.camera.updateProjectionMatrix();return {core:g.scene.getObjectByName('Nucleo de la ultima frecuencia')?.position.toArray(),sceneChildren:g.scene.children.length};});
    for(const {name,position,look} of cameras){await page.evaluate(({position,look})=>{const g=window.menuCaptureKart;g.track.update(18,false,{x:position[0],z:position[2]});g.camera.position.set(...position);g.camera.lookAt(...look);g.renderer.render(g.scene,g.camera);},{position,look});await page.locator('.nk-world canvas').first().screenshot({path:`tmp/neonkart-${circuit}-back-${name}.jpg`,type:'jpeg',quality:75});}
    console.log(circuit,JSON.stringify(info));await page.close();
  }
}finally{await browser.close();}
