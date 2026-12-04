import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { projectileBlocked } from '../NeonBloomLayout.js';

const browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl']});
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
await mkdir('test-results/neonbloom-restaurant',{recursive:true});
try{
  await page.goto(process.argv[2]||'http://127.0.0.1:5178/',{waitUntil:'networkidle'});
  await page.getByRole('button',{name:/ENTRAR A NEONBURGUER/}).click();
  await page.waitForSelector('.bloom-hud',{timeout:90000});
  await page.evaluate(()=>{
    const g=window.__neonBloomGame;cancelAnimationFrame(g.frameId);
    g.hero.root.position.set(3.25,0,0);g.hero.heading=0;g.hero.root.rotation.y=0;
    g.invincible=999;
    for(const enemy of g.enemies){enemy.speed=0;enemy.cooldown=999;enemy.root.visible=false;}
  });
  // Actual keyboard input must cross the old invisible wall and reach the till.
  await page.keyboard.down('KeyW');
  const approach=await page.evaluate(()=>{
    const g=window.__neonBloomGame;for(let i=0;i<180;i++)g.frame(1/30);
    return {x:g.hero.root.position.x,z:g.hero.root.position.z,camera:g.camera.position.toArray()};
  });
  await page.keyboard.up('KeyW');
  assert.ok(approach.z< -10&&approach.z> -10.4,`Must reach the counter without entering it: ${JSON.stringify(approach)}`);
  assert.ok(Math.abs(approach.x-3.25)<.01,'Must stand directly in front of the checkout');
  assert.equal(projectileBlocked({x:3.25,z:-9.8,prevZ:-9.4}),false,'Weapons must work in the newly accessible area');
  assert.equal(projectileBlocked({x:3.25,z:-11,prevZ:-10.5}),true,'Counter must stop projectiles');
  const camera=await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.hero.heading=Math.PI;g.hero.root.rotation.y=Math.PI;g.updateCamera(0,0);
    const facingRoom=g.camera.position.toArray();g.hero.heading=0;g.hero.root.rotation.y=0;g.setView('first');
    const first=g.camera.position.toArray();g.setView('third');return {facingRoom,first};
  });
  assert.ok(camera.facingRoom[2]>-10.8,'Third-person camera must stay in front of the counter when turning');
  assert.ok(camera.first[2]<-10,'First person must also reach the checkout');
  await page.addStyleTag({content:'.bloom-top,.bloom-hud,.bloom-controls,.bloom-health,.bloom-objective,.bloom-weapons,.bloom-wave,.bloom-vignette{display:none!important}'});
  await page.evaluate(()=>{
    const g=window.__neonBloomGame;g.hero.root.visible=false;g.weaponModel.root.visible=false;
    g.room.update(0,{z:-8},null);g.camera.position.set(.2,2.25,-4.7);g.camera.fov=65;
    g.camera.updateProjectionMatrix();g.camera.lookAt(0,2.15,-13);g.renderer.render(g.scene,g.camera);
  });
  await page.screenshot({path:'test-results/neonbloom-restaurant/counter.jpg',type:'jpeg',quality:88});
  const menus=await page.evaluate(()=>{
    const g=window.__neonBloomGame,menuNames=[];
    g.room.root.traverse(o=>{if(o.name?.startsWith('neonburguer-menu-board-'))menuNames.push(o.name);});
    const board=g.room.root.getObjectByName('neonburguer-menu-board-0');
    return {names:menuNames,texture:board.material.map.image.toDataURL('image/png')};
  });
  assert.equal(menus.names.length,3);
  // Preserve the actual rendered canvas as a design inspection artifact.
  const {writeFile}=await import('node:fs/promises');
  await writeFile('test-results/neonbloom-restaurant/menu.png',Buffer.from(menus.texture.split(',')[1],'base64'));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({approach,camera,menus:menus.names,errors},null,2));
}finally{await browser.close();}
