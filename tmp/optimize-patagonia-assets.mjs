import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
  const page = await browser.newPage(); await page.goto('http://127.0.0.1:5177/assets/patagonia-rock-v3.jpg');
  for (const [name, ext] of [['patagonia-cypress-v3','png'],['patagonia-rock-v3','jpg']]) {
    const result = await page.evaluate(async ({name,ext}) => {
      const img = new Image(); img.src = `/assets/${name}.${ext}`; await img.decode();
      const c = document.createElement('canvas'); c.width=img.width; c.height=img.height; c.getContext('2d').drawImage(img,0,0);
      return c.toDataURL('image/webp',.88).split(',')[1];
    },{name,ext});
    const buffer=Buffer.from(result,'base64');await writeFile(`apps/neonkart/assets/${name}.webp`,buffer);console.log(name,buffer.length);
  }
} finally { await browser.close(); }
