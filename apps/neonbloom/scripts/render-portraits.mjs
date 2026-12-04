import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

// Render the actual playable characters, including their idle poses, for the menu.
const destination=new URL('../assets/heroes/',import.meta.url);
await mkdir(destination,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try{
  const page=await browser.newPage();
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__neonBloomGame);
  await page.evaluate(()=>window.__neonBloomGame.dispose());
  const portraits=await page.evaluate(async()=>{const {renderPortraits}=await import('/scripts/portrait-scene.js');return renderPortraits();});
  for(const {id,data} of portraits){const bytes=Buffer.from(data,'base64');await writeFile(new URL(id+'.webp',destination),bytes);console.log(id,bytes.byteLength);}
}finally{await browser.close();}
