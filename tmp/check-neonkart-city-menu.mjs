import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try{
  const page=await browser.newPage({viewport:{width:1600,height:900}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  const results=[];
  for(const [index,expected] of [[0,'buenosAiresMenu.jpg'],[1,'sky-infernal.chapter11.jpg'],[2,'sky-space-nebula-v3.png'],[0,'buenosAiresMenu.jpg']]){
    await page.locator('.nk-circuit-select button').nth(index).click();
    await page.waitForFunction(name=>getComputedStyle(document.querySelector('main.neonkart')).getPropertyValue('--menu-back').includes(name),expected,{timeout:30000});
    const image=await page.locator('.nk-intro-art>div').evaluate(el=>getComputedStyle(el).backgroundImage);
    assert.ok(image.includes(expected),image);
    results.push({index,image:image.match(/[^/()]+\.(?:jpg|png)/)?.[0]||image});
    if(index===0)await page.screenshot({path:'tmp/neonkart-city-menu-final.png'});
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({results,errors},null,2));
}finally{await browser.close();}
