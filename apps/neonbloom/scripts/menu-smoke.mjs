import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

await mkdir('test-results/neonbloom-menu',{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const errors=[];
try{
  const page=await browser.newPage({viewport:{width:1600,height:900},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.querySelector('.bloom-character-render')?.complete);
  assert.equal(await page.locator('.bloom-hero').count(),4);
  for(const [label,width,height] of [['desktop',1600,900],['laptop',1280,720],['compact',723,854],['portrait',390,844],['landscape',844,390]]){
    await page.setViewportSize({width,height});
    await page.screenshot({path:`test-results/neonbloom-menu/${label}.jpg`,type:'jpeg',quality:83});
    const rects=await page.evaluate(()=>Array.from(document.querySelectorAll('.bloom-hero,.bloom-menu-start,.bloom-shop-launch,.bloom-preview')).map(el=>{const r=el.getBoundingClientRect();return {label:el.textContent,x:r.x,y:r.y,right:r.right,bottom:r.bottom};}));
    for(const r of rects)assert.ok(r.x>=0&&r.y>=0&&r.right<=width&&r.bottom<=height,`${label}: control outside screen ${JSON.stringify(r)}`);
    if(label==='compact'||label==='portrait'){
      const spacing=await page.evaluate(()=>({lead:document.querySelector('.bloom-lead').getBoundingClientRect().bottom,facts:document.querySelector('.bloom-menu-facts').getBoundingClientRect().top}));
      assert.ok(spacing.lead+3<=spacing.facts,`${label}: intro text overlaps facts ${JSON.stringify(spacing)}`);
    }
    console.log(label,'controls visible');
  }
  await page.setViewportSize({width:1600,height:900});
  await page.getByRole('button',{name:/ARMER\u00cdA Y MEJORAS/}).click();
  assert.equal(await page.getByRole('dialog',{name:/EQUIPATE PARA LA/}).count(),1);
  await page.getByRole('button',{name:'Cerrar tienda'}).click();
  assert.equal(await page.getByRole('dialog',{name:/EQUIPATE PARA LA/}).count(),0);
  for(const [i,name,id] of [[0,'NEONBOY','original'],[1,'NEONBOY VELOZ','fast'],[2,'NEONBOY ZOMBIE','zombie'],[3,'NEONBOY HELADERO','icecream']]){
    await page.locator('.bloom-hero').nth(i).click();
    assert.equal(await page.locator('.bloom-character h2').innerText(),name);
    assert.equal(await page.locator('.bloom-hero[aria-pressed="true"]').count(),1);
    assert.ok((await page.locator('.bloom-character-render').getAttribute('src')).includes('/assets/heroes/'+id+'.webp'));
  }
  await page.screenshot({path:'test-results/neonbloom-menu/heladero.jpg',type:'jpeg',quality:83});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForSelector('.bloom-hud',{timeout:90000});
  assert.equal(await page.evaluate(()=>window.__neonBloomGame.heroProfile.id),'icecream');
  assert.equal(await page.locator('.bloom-menu').count(),0);
  assert.deepEqual(errors,[]);
  console.log('All four character selections and game start passed. No browser errors.');
}finally{await browser.close();}
