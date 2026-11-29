import { chromium } from '@playwright/test';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try {
 const page=await browser.newPage({viewport:{width:1100,height:650}}), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/NeonKartGame.js*',async route=>{
  const response=await route.fetch();
  await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;','this.container = container; this.onState = onState; window.testKart=this; window.testSampleTrack=sampleTrack;')});
 });
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:/02 INFRAMUNDO/i}).click();
 await page.waitForFunction(()=>window.testKart?.circuit==='infernal',{timeout:30000});
 const result=await page.evaluate(()=>{
  const g=window.testKart; cancelAnimationFrame(g.frame);g.reset();g.mode='race';g.time=5;
  const kart=g.karts[1], pool=g.hazards.pools[1], sample=window.testSampleTrack;
  kart.progress=.21;kart.driver.lane=4.5;kart.driver.speed=0;
  kart.root.position.copy(sample(.21,4.5).position);kart.minePrevious.copy(kart.root.position);
  g.player.root.position.copy(sample(.55).position);
  const original=g.hitRivalHazard.bind(g);let hits=0;
  g.hitRivalHazard=(actor,...args)=>{if(actor===kart)hits++;return original(actor,...args)};
  for(let i=0;i<140;i++){g.time+=.05;g.updateRivals(.05);g.hazards.update(.05,[{id:kart,from:kart.minePrevious,to:kart.root.position}]);}
  return {hits,progress:kart.progress,lane:kart.driver.lane,speed:kart.driver.speed,stunned:kart.collisions.remaining,pool:{x:pool.x,z:pool.z}};
 });
 console.log(JSON.stringify({result,errors},null,2)); await page.close();
} finally { await browser.close(); }
