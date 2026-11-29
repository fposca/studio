import { chromium } from '@playwright/test';
const scenes=[

  {id:'space',button:2,position:[145,18,-145],look:[10,9,-215],file:'apps/neonkart/assets/orbitalMenu.jpg'},
];
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try{
  for(const item of scenes){
    const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
    await page.route('**/NeonKartGame.js*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState; window.menuCaptureKart=this;')});});
    await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
    await page.locator('.nk-circuit-select button').nth(item.button).click();
    await page.waitForFunction(id=>window.menuCaptureKart?.circuit===id&&window.menuCaptureKart?.assetsSettled,item.id,{timeout:60000});
    await page.evaluate(({position,look})=>{const g=window.menuCaptureKart;cancelAnimationFrame(g.frame);for(const child of document.querySelector('.neonkart').children)if(!child.classList.contains('nk-world'))child.style.display='none';g.player.root.visible=false;for(const kart of g.karts.slice(1))kart.root.visible=false;for(const ped of g.pedestrians)ped.holder.visible=false;g.coins.root.visible=false;g.trampolines.root.visible=false;g.items.root.visible=false;g.camera.fov=67;g.camera.updateProjectionMatrix();g.track.update(18,false,{x:position[0],z:position[2]});g.camera.position.set(...position);g.camera.lookAt(...look);g.renderer.render(g.scene,g.camera);},{position:item.position,look:item.look});
    await page.locator('.nk-world canvas').first().screenshot({path:item.file,type:'jpeg',quality:88});
    console.log(item.id,item.file);await page.close();
  }
}finally{await browser.close();}

