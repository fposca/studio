import { chromium } from '@playwright/test';
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const context=await browser.newContext({viewport:{width:1120,height:700}});
let failed=false;
for (const [index,id] of [[1,'fast'],[2,'zombie'],[3,'icecream']]) {
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.locator('.bloom-hero').nth(index).click();
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForSelector('.bloom-hud',{timeout:60000});
  await page.keyboard.press('KeyK');
  await page.keyboard.press('Digit3');
  await page.keyboard.press('KeyJ');
  await page.keyboard.press('KeyL');
  await page.waitForTimeout(600);
  const info=await page.evaluate(()=>{const g=window.__neonBloomGame;return {id:g.heroProfile.id,phase:g.state.phase,kickTracks:g.hero.actions.kick.getClip().tracks.length,weapon:g.state.weapon,ammo:g.state.ammo.rocketLauncher,orbCooldown:g.orbCooldown};});
  console.log(id,info,errors);
  if(info.id!==id||info.phase!=='playing'||!info.kickTracks||errors.length)failed=true;
  await page.close();
}
await browser.close();
if(failed)process.exitCode=1;
