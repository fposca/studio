import { chromium } from '@playwright/test';
import { mkdir,writeFile } from 'node:fs/promises';
const destination=new URL('../assets/shop/',import.meta.url);await mkdir(destination,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
try{
  const page=await browser.newPage();await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__neonBloomGame);await page.evaluate(()=>window.__neonBloomGame.dispose());
  const renders=await page.evaluate(async()=>{const {renderShopThumbnails}=await import('/scripts/shop-thumbnail-scene.js');return renderShopThumbnails();});
  const selected=renders.filter(({id})=>process.argv.length<3||process.argv.slice(2).includes(id));
  let bytes=0;for(const {id,data} of selected){const image=Buffer.from(data,'base64');await writeFile(new URL(id+'.webp',destination),image);bytes+=image.byteLength;}
  console.log(JSON.stringify({thumbnails:selected.length,bytes}));
}finally{await browser.close();}
