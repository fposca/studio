import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true, args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/NeonKartGame.js*', async route => {
    const response=await route.fetch();
    await route.fulfill({response,body:(await response.text()).replace('this.container = container; this.onState = onState;', 'this.container = container; this.onState = onState; window.testKart=this;')});
  });
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  const results=[];
  for (const [circuit,label] of [['city','01 9 DE JULIO'],['infernal','02 INFRAMUNDO'],['space','03 ÓRBITA FINAL']]) {
    if (circuit!=='city') {
      await page.locator('.nk-circuit-select button').nth(circuit==='infernal'?1:2).click();
      await page.waitForFunction(id=>window.testKart?.circuit===id,circuit,{timeout:30000});
    }
    await page.waitForFunction(()=>window.testKart?.coins?.coins?.length===24);
    const result=await page.evaluate(()=>{
      const g=window.testKart;cancelAnimationFrame(g.frame);g.mode='race';
      const events=[];g.audio={play:event=>events.push(event),update(){},dispose(){},resume(){},reset(){}};
      const coin=g.coins.coins[0];
      g.coins.collect({x:coin.x-6,y:0,z:coin.z},{x:coin.x+6,y:0,z:coin.z},()=>g.collectCoin());
      g.coins.update(.016);g.emit();
      return {circuit:g.circuit,count:g.coins.count,total:g.coins.coins.length,score:g.score,sound:events[0]};
    });
    assert.equal(result.count,1);assert.equal(result.score,100);assert.equal(result.sound,'coin');
    await page.locator('.nk-coins').waitFor({timeout:5000});
    result.hud=await page.locator('.nk-coins').innerText();
    assert.match(result.hud,/1.*24/);results.push(result);
    if(circuit==='infernal') await page.evaluate(()=>window.testKart.returnToMenu());
    if(circuit==='city') {
      await page.evaluate(()=>{
        const g=window.testKart;for(const c of g.coins.coins.filter(c=>!c.collected)) g.coins.collect({x:c.x-5,y:0,z:c.z},{x:c.x+5,y:0,z:c.z},()=>g.collectCoin());if(g.coins.count!==24||g.score!==2400)throw Error('Full collection failed');g.time=78;g.mode='win';g.completeRace();g.emit();
      });
      await page.locator('.nk-race-record strong').waitFor();
      assert.match(await page.locator('.nk-race-score-detail').innerText(),/MONEDAS COMPLETAS/);
      await page.screenshot({path:'tmp/neonkart-coins-result.png'});
      const score=await page.evaluate(()=>window.testKart.raceSummary.total);
      results.at(-1).finalScore=score;
      await page.setViewportSize({width:860,height:515});
      results.at(-1).mobilePanel=await page.locator('.nk-race-panel').evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,scrollHeight:el.scrollHeight,viewport:innerHeight}));
      assert.ok(results.at(-1).mobilePanel.height<=515);
      await page.evaluate(()=>{
        const g=window.testKart;g.reset();g.mode='win';g.score=1800;g.time=100;g.completeRace();g.emit();
      });
      await page.getByText('MARCA REGISTRADA').waitFor();
      assert.match(await page.locator('.nk-race-record').innerText(),/Mejor anterior/);
      results.at(-1).secondScore=await page.evaluate(()=>window.testKart.raceSummary.total);
      await page.screenshot({path:'tmp/neonkart-coins-mobile.png'});
      await page.locator('.nk-main-menu').click();
      await page.setViewportSize({width:1280,height:720});
    }
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({results,errors},null,2));
  await page.close();
} finally {await browser.close();}
