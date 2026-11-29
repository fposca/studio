import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const scenes=[['city',0,'buenosAiresMenu.jpg'],['infernal',1,'infernalMenu.jpg'],['space',2,'orbitalMenu.jpg']];
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try{
  const page=await browser.newPage({viewport:{width:1600,height:900}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
  for(const [id,index,expected] of scenes){
    await page.locator('.nk-circuit-select button').nth(index).click();
    await page.waitForFunction(name=>getComputedStyle(document.querySelector('main.neonkart')).getPropertyValue('--menu-back').includes(name),expected,{timeout:30000});
    const actual=await page.locator('.nk-intro-art>div').evaluate(el=>getComputedStyle(el).backgroundImage);
    assert.ok(actual.includes(expected),actual);
    await page.waitForFunction(() => document.querySelector('.nk-intro-loading')?.classList.contains('is-ready'), null, { timeout: 60000 });
    await page.evaluate(async () => { const src = getComputedStyle(document.querySelector('.nk-intro-art>div')).backgroundImage.slice(5,-2); const image = new Image(); image.src = src; await image.decode(); });
    await page.screenshot({path:`tmp/neonkart-${id}-menu-check.jpg`,type:'jpeg',quality:70});
    console.log(id,expected);
  }
  assert.deepEqual(errors,[]);console.log('no page errors');
}finally{await browser.close();}
