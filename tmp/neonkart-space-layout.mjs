import { chromium } from '@playwright/test';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
for(const size of [{width:390,height:844},{width:915,height:412}]){
 const page=await browser.newPage({viewport:size});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:5177/',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:/03.*RBITA FINAL/i}).click();
 await page.getByRole('button',{name:'INICIAR CARRERA'}).waitFor({timeout:30000});
 const button=await page.getByRole('button',{name:'INICIAR CARRERA'}).boundingBox();
 console.log(JSON.stringify({size,buttonVisible:!!button&&button.y>=0&&button.y+button.height<=size.height,button,errors}));
 await page.close();
}
await browser.close();
