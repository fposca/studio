import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try {
  const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/NeonKartGame.js*',async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:(await response.text()).replace(
      'this.container = container; this.onState = onState;',
      'this.container = container; this.onState = onState; window.testKart=this; window.testSampleTrack=sampleTrack; window.testNearestTrack=nearestTrack; window.testTrackLength=TRACK_LENGTH;'
    )});
  });
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  const results=[];
  for(const [circuit,total,pads,button] of [['city',90,2,0],['infernal',76,0,1],['space',90,2,2]]) {
    if(button) {
      await page.locator('.nk-circuit-select button').nth(button).click();
      await page.waitForFunction(id=>window.testKart?.circuit===id,circuit,{timeout:30000});
    }
    await page.waitForFunction(()=>window.testKart?.coins?.coins?.length>70);
    const result=await page.evaluate(()=>{
      const g=window.testKart;
      cancelAnimationFrame(g.frame);g.reset();g.mode='race';g.muted=true;g.time=3;
      const result={circuit:g.circuit,total:g.coins.coins.length,pads:g.trampolines.pads.length,ground:g.coins.coins.filter(c=>c.kind==='ground').length,jump:g.coins.coins.filter(c=>c.kind==='jump').length,flight:g.coins.coins.filter(c=>c.kind==='flight').length};
      if(g.trampolines.pads.length) {
        const sample=window.testSampleTrack,nearest=window.testNearestTrack,trackLength=window.testTrackLength;
        const pad=g.trampolines.pads[0];
        const initial=sample(pad.progress-3/trackLength,pad.lane);
        g.player.root.position.set(initial.position.x,0,initial.position.z);
        g.heading=initial.heading;g.speed=29;g.keys.add('KeyW');
        g.trampolines.update(.05);g.updatePlayer(.05);
        result.launched=g.trampolineFlight;result.launchY=g.jumpY;
        let steps=0,maxY=g.jumpY;
        while(g.trampolineFlight && steps<60) {
          const path=sample(nearest(g.player.root.position.x,g.player.root.position.z).progress,pad.lane);
          g.heading=path.heading;
          g.trampolines.update(.05);g.coins.update(.05);g.time+=.05;g.updatePlayer(.05);
          maxY=Math.max(maxY,g.jumpY);steps++;
        }
        result.airSeconds=steps*.05;result.maxY=maxY;
        result.flightCollected=g.coins.coins.filter(c=>c.kind==='flight'&&c.collected).length;
      }
      g.emit();
      return result;
    });
    assert.equal(result.total,total);assert.equal(result.pads,pads);
    if(pads){assert.equal(result.launched,true);assert.ok(result.airSeconds>=1.9&&result.airSeconds<=2.2);assert.ok(result.maxY>4);assert.ok(result.flightCollected>=4);}
    results.push(result);
    await page.evaluate(()=>window.testKart.returnToMenu());
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({results,errors},null,2));
  await page.close();
} finally {await browser.close();}
