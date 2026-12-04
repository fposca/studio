import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser = await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl']});
const page = await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
try {
  await page.goto('http://127.0.0.1:5178/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForSelector('.bloom-hud',{timeout:90000});
  const result=await page.evaluate(async()=>{
    const g=window.__neonBloomGame;
    cancelAnimationFrame(g.frameId);
    await g.startStage(0);
    for(const enemy of g.enemies)enemy.hp=0;
    g.hero.root.position.set(0,0,10);
    const fat=g.spawnEnemy('fat',0,1,{x:0,z:1},false,0,true);
    const enemy=g.enemies.at(-1);
    g.spawnEffects.update(2.3);enemy.throwCooldown=0;
    g.frame(.1);
    const windup={state:enemy.current,charge:g.stones.charges.size,stones:g.stones.stones.length};
    g.pause();g.frame(1);
    const paused={charge:g.stones.charges.size,stones:g.stones.stones.length,windup:enemy.throwWindup};
    g.resume();
    for(let i=0;i<12;i++)g.frame(.1);
    const launched={count:g.stones.stones.length,windup:enemy.throwWindup};
    const initialHp=g.state.hp;
    for(let i=0;i<15;i++)g.frame(.1);
    const impact={hp:g.state.hp,initialHp,stones:g.stones.stones.length};
    await g.startStage(0);
    const reset={stones:g.stones.stones.length,charges:g.stones.charges.size};
    return {windup,paused,launched,impact,reset};
  });
  assert.deepEqual(result.windup,{state:'throw',charge:1,stones:0});
  assert.equal(result.paused.charge,1);
  assert.equal(result.paused.stones,0);
  assert.ok(result.paused.windup>0);
  assert.equal(result.launched.windup,0);
  assert.ok(result.launched.count>0);
  assert.ok(result.impact.hp<result.impact.initialHp);
  assert.deepEqual(result.reset,{stones:0,charges:0});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(result,null,2));
} finally {await browser.close();}
