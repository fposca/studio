import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[],results=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.addInitScript(()=>localStorage.setItem('zombie-neon-economy-v1',JSON.stringify({balance:17,earned:17,upgrades:{}})));
await mkdir('test-results/neonbloom-shop',{recursive:true});
try{
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ARMERIA Y MEJORAS/}).click();
  for(const [name,width,height] of [['desktop',1280,720],['reference',1028,900],['landscape',844,390],['phone',390,844]]){
    await page.setViewportSize({width,height});
    for(const category of ['ARMAS','MEJORAS','SUMINISTROS']){
      await page.getByRole('tab',{name:new RegExp('^'+category)}).click();
      let productCount=0,pageNumber=0;
      do{
        if(pageNumber)await page.getByRole('button',{name:'P\u00e1gina siguiente'}).click();
        await page.locator('.bloom-shop-thumbnail img').evaluateAll(images=>Promise.all(images.map(image=>image.decode())));
        const layout=await page.evaluate(()=>{
          const body=document.querySelector('.bloom-shop-body'),panel=document.querySelector('.bloom-shop-panel');
          const cards=[...document.querySelectorAll('.bloom-shop-item')];
          return {bodyOverflow:body.scrollHeight-body.clientHeight,viewportOverflow:document.documentElement.scrollWidth-innerWidth,
            panelFits:panel.getBoundingClientRect().bottom<=innerHeight,
            cards:cards.length,clippedCards:cards.filter(card=>card.scrollHeight>card.clientHeight+2).length,
            images:cards.every(card=>{const img=card.querySelector('img');return img.naturalWidth===480&&img.getBoundingClientRect().height>25;})};
        });
        assert.ok(layout.bodyOverflow<=2,JSON.stringify({name,category,pageNumber,...layout}));
        assert.ok(layout.viewportOverflow<=0&&layout.panelFits&&layout.images,JSON.stringify(layout));
        assert.equal(layout.clippedCards,0,JSON.stringify({name,category,...layout}));
        productCount+=layout.cards;pageNumber++;
        if(pageNumber===1)await page.screenshot({path:`test-results/neonbloom-shop/${name}-${category}.png`});
      }while(await page.getByRole('button',{name:'P\u00e1gina siguiente'}).isEnabled());
      assert.equal(productCount,{ARMAS:5,MEJORAS:6,SUMINISTROS:7}[category]);results.push({name,category,pages:pageNumber});
    }
  }
  await page.setViewportSize({width:1280,height:720});
  await page.getByRole('tab',{name:/^ARMAS/}).click();await page.keyboard.press('ArrowRight');
  assert.equal(await page.getByRole('tab',{name:/^MEJORAS/}).getAttribute('aria-selected'),'true');
  await page.keyboard.press('Escape');assert.equal(await page.getByRole('dialog').count(),0);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({result:'ok',layouts:results}));
}finally{await browser.close();}
