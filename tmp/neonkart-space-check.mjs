import { chromium } from '@playwright/test';
const browser = await chromium.launch({ headless:true, executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl'] });
const page = await browser.newPage({ viewport:{width:1366,height:768}, deviceScaleFactor:1 });
const errors=[];page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});
await page.getByRole('button',{name:/03.*RBITA FINAL/i}).click();
await page.getByRole('button',{name:'INICIAR CARRERA'}).waitFor({timeout:30000});
await page.screenshot({path:'tmp/neonkart-space-menu.jpg',type:'jpeg',quality:55});
await page.getByRole('button',{name:'INICIAR CARRERA'}).click();
await page.waitForTimeout(2800);
await page.screenshot({path:'tmp/neonkart-space-race.jpg',type:'jpeg',quality:55});
console.log(JSON.stringify({title:await page.title(),hud:await page.locator('.nk-brand').innerText(),canvas:await page.locator('.nk-world canvas').count(),errors},null,2));
await browser.close();

