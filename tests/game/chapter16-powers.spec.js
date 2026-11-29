import { test, expect } from "@playwright/test";
import { openCity } from "./citySession.js";

const repaired = {
  vigilanteEncountered:true,vigilanteStarted:true,vigilanteHealth:0,vigilanteDefeated:true,
  fuegoStarted:true,fuegoKeyDiscovered:true,fuegoKeyTaken:true,fuegoKeyInstalled:true,
  fuegoPowerTerminalExamined:true,fuegoPowerMaintenanceOpen:true,fuegoPowerCellTaken:true,fuegoPowerCellInstalled:true,
  fuegoNavigationClues:["calle","cielo","libertad"],fuegoNavigationSequence:["calle","cielo","libertad"],
  fuegoNavigationModuleTaken:true,fuegoNavigationModuleInstalled:true,fuegoRecordShown:true,
  fuegoPowered:true,fuegoFlightUnlocked:true,fuegoFlightStarted:true,
  originTransmissionRecovered:true,fuegoChaseCompleted:true,
};

async function enterCombat(page, extra = {}, spawn = null) {
  await page.evaluate(({extra,spawn}) => {
    const storage=JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data=storage.slots.autosave.data;
    data.scene="chapter16-heart";data.combatHearts=3;
    data.chapter15Progress={started:true,arrived:true,hugoConsulted:true,consoleExamined:true,noteRead:true,
      hiddenChannelSeen:true,mixSequence:["silence","pulse","hidden"],channelIsolated:true,tapeTaken:true,
      storeEntered:true,evidence:["tito","roxy","rulo"],talked:["tito","roxy","rulo"],compared:true,
      titoCleared:true,roxyCleared:true,tapeProofSeen:true,ruloConfronted:true,revelationStarted:true,
      revelationFinished:true,portalInvoking:true,portalOpen:true,ruloDeparture:true,ruloEscaped:true,
      completed:true,chapter16Unlocked:true};
    data.chapter16Progress={started:true,introSeen:true,pathSeen:true,pathCrossed:true,tapeTaken:true,
      chamberReached:true,patternInput:["onda","surco","pulso"],patternKnown:true,arenaUnlocked:true,
      bossIntroduced:true,bossHealth:6,visionActive:false,...extra};
    // Outside attack reach so visual checks can observe several complete cycles.
    data.positions["chapter16-heart"]=spawn||{x:6,z:-16.4,yaw:Math.PI,viewYaw:.35};
    localStorage.setItem("neonboy.universe.saves.v1",JSON.stringify(storage));
  },{extra,spawn});
  await page.reload();
  await page.getByRole("button",{name:/comenzar/i}).click();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  await expect(page.locator(".neon-chapter16 .record-store-3d")).toHaveAttribute("data-ready","true",{timeout:120000});
}

for (const mobile of [false,true]) test(`Rulo powers render through combat phases (${mobile?"touch, reduced motion":"desktop"})`,async({browser},info)=>{
  test.setTimeout(180000);
  const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1440,height:900},
    userAgent:mobile?"Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36":undefined,
    isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?"reduce":"no-preference"});
  const page=await context.newPage(), errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",msg=>{if(msg.type()==="error"&&/THREE|shader|WebGL/i.test(msg.text()))errors.push(msg.text());});
  if(mobile) await page.addInitScript(()=>{Object.defineProperty(navigator,"deviceMemory",{get:()=>2});Object.defineProperty(navigator,"hardwareConcurrency",{get:()=>4});});
  await openCity(page,repaired,3);
  await enterCombat(page);
  const state=async()=>JSON.parse(await page.locator(".neon-chapter16 canvas").getAttribute("data-chapter16-visuals"));
  await expect.poll(async()=>(await state()).powers.shield).toBe(true);
  expect((await state()).presentation.state).toBe("control");
  if(mobile){expect((await state()).presentation.budget.tier).toBe("low");expect((await state()).particles).toBe(36);expect((await state()).powers.sparkBudget).toBe(16);}
  await expect.poll(async()=>(await state()).powers.beam,{timeout:12000,intervals:[40]}).toBe("charging");
  if(!mobile)await page.screenshot({path:info.outputPath("rulo-beam-charge.png")});
  await expect.poll(async()=>(await state()).powers.beam,{timeout:12000,intervals:[40]}).toBe("firing");
  await page.screenshot({path:info.outputPath("rulo-beam-fire.png")});
  await expect.poll(async()=>{const p=(await state()).powers;return p.wave&&p.waveRadius>4&&p.waveRadius<8;},
    {timeout:12000,intervals:[40]}).toBe(true);
  await page.screenshot({path:info.outputPath("rulo-wave.png")});
  expect((await state()).powers.sparkBudget).toBe(mobile?16:64);
  if(mobile)expect((await state()).time).toBe(0);
  await page.getByRole("button",{name:"Pausar juego"}).click();
  await expect.poll(async()=>{const p=(await state()).powers;return p.beam==="idle"&&!p.wave&&!p.chargingWave;}).toBe(true);
  const stopped=(await state()).time;
  await page.waitForTimeout(200);expect((await state()).time).toBe(stopped);
  await page.getByRole("button",{name:/Continuar/}).click();
  await page.locator(".neon-chapter16").getByRole("button",{name:/VISI.N DE FRECUENCIA/i}).click();
  await expect.poll(async()=>(await state()).powers.link,{timeout:12000,intervals:[100]}).toBe(true);
  await page.screenshot({path:info.outputPath("rulo-shield-matrix.png")});
  await enterCombat(page,{bossHealth:3,shieldBroken:true,anomalyAwake:true});
  await expect.poll(async()=>(await state()).powers.anomaly).toBe(true);
  expect((await state()).powers.beam).toBe("idle");
  expect((await state()).powers.wave).toBe(false);
  await page.waitForTimeout(1200);
  await page.screenshot({path:info.outputPath("rulo-anomaly-pulse.png")});
  expect(errors).toEqual([]);
  await context.close();
});


test("Rulo crosses the arena to pursue the player before and after his shield breaks",async({page},info)=>{
  test.setTimeout(160000);
  await openCity(page,repaired,3);
  const position=async()=>JSON.parse(await page.locator(".neon-chapter16 canvas").getAttribute("data-chapter16-visuals")).bossPosition;
  await enterCombat(page,{bossHealth:10});
  await expect.poll(async()=>(await position()).z,{timeout:15000,intervals:[100]}).toBeGreaterThan(-21.2);
  await page.screenshot({path:info.outputPath("rulo-approaches-first-phase.png")});
  await enterCombat(page,{bossHealth:6,shieldBroken:true});
  await expect.poll(async()=>(await position()).z,{timeout:15000,intervals:[100]}).toBeGreaterThan(-21.2);
  await page.screenshot({path:info.outputPath("rulo-approaches-after-shield.png")});
});


test("remaster cinematics and three resonance pulses use real gameplay states",async({page},info)=>{
  test.setTimeout(240000);
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error"&&/THREE|shader|WebGL/i.test(m.text()))errors.push(m.text());});
  await openCity(page,repaired,3);
  const state=async()=>JSON.parse(await page.locator(".neon-chapter16 canvas").getAttribute("data-chapter16-visuals"));
  const camera=async()=>JSON.parse(await page.locator(".neon-chapter16 canvas").getAttribute("data-chapter16-camera"));
  await enterCombat(page,{bossIntroduced:false,bossHealth:10},{x:0,z:-18.5,yaw:Math.PI,viewYaw:0});
  await expect.poll(async()=>(await camera()).cue).toBe("encounter");
  await expect.poll(async()=>(await camera()).age,{timeout:12000}).toBeGreaterThan(2.8);
  expect((await state()).presentation.ruloLight).toBeGreaterThan(8);
  expect(JSON.parse(await page.locator(".neon-chapter16 canvas").getAttribute("data-chapter16-boss")).animation).toBe("speech");
  await page.screenshot({path:info.outputPath("remaster-rulo-closeup.png")});
  await page.getByRole("button",{name:/Omitir c/}).click();
  await expect.poll(async()=>(await camera()).active).toBe(false);
  const dialog=page.locator(".neon-chapter16 .ch16-dialogue");
  for(let i=0;i<11;i++)await dialog.getByRole("button",{name:/Siguiente|Continuar/}).click();
  await expect.poll(async()=>(await camera()).returning,{timeout:8000}).toBe(false);
  await enterCombat(page,{bossHealth:7},{x:0,z:-17.1,yaw:Math.PI,viewYaw:0});
  await page.keyboard.press("f");await expect(dialog).toBeVisible({timeout:12000});
  await expect.poll(async()=>(await camera()).cue).toBe("shield");
  await page.waitForTimeout(1400);await page.screenshot({path:info.outputPath("remaster-shield.png")});
  await enterCombat(page,{bossHealth:4,shieldBroken:true},{x:0,z:-17.1,yaw:Math.PI,viewYaw:0});
  await page.keyboard.press("f");await expect.poll(async()=>(await camera()).cue,{timeout:12000}).toBe("anomaly");
  await page.waitForTimeout(1400);await page.screenshot({path:info.outputPath("remaster-anomaly.png")});
  for(let count=1;count<=3;count++){
    await enterCombat(page,{bossHealth:3,shieldBroken:true,anomalyAwake:true,finalInput:["onda","surco","pulso"].slice(0,count),finalReady:count===3});
    await expect.poll(async()=>(await state()).presentation.resonance).toBe(count);
    expect((await state()).presentation.cyan).toBe(count/3);
    await page.waitForTimeout(700);await page.screenshot({path:info.outputPath(`remaster-resonance-${count}.png`)});
  }
  expect(errors).toEqual([]);
});


test("first-person cinematics show the actors and restore the player's camera",async({page},info)=>{
  test.setTimeout(150000);
  const errors=[]; page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error"&&/THREE|shader|WebGL/i.test(m.text()))errors.push(m.text());});
  await openCity(page,repaired,3);
  const camera=async()=>JSON.parse(await page.locator(".neon-chapter16 canvas").getAttribute("data-chapter16-camera"));
  const state=async()=>JSON.parse(await page.locator(".neon-chapter16 canvas").getAttribute("data-chapter16-visuals"));
  await enterCombat(page,{bossIntroduced:false,bossHealth:10},{x:0,z:-17,yaw:Math.PI,viewYaw:0});
  await page.keyboard.press("v");await expect.poll(async()=>(await camera()).firstPerson).toBe(true);
  const dialog=page.locator(".neon-chapter16 .ch16-dialogue");
  await page.keyboard.down("w");
  try {await expect(dialog).toBeVisible({timeout:12000});} finally {await page.keyboard.up("w");}
  await expect.poll(async()=>(await camera()).age).toBeGreaterThan(1);
  expect((await camera()).actorVisible).toBe(true);
  await page.getByRole("button",{name:/Omitir c/}).click();
  await expect.poll(async()=>(await camera()).returning,{timeout:10000}).toBe(false);
  await expect.poll(async()=>(await camera()).actorVisible).toBe(false);
  expect((await camera()).firstPerson).toBe(true);
  await expect.poll(async()=>(await camera()).returning,{timeout:10000}).toBe(false);
  await enterCombat(page,{bossHealth:3,shieldBroken:true,anomalyAwake:true,finalInput:["onda","surco","pulso"],finalReady:true},{x:0,z:-28.5,yaw:Math.PI,viewYaw:0});
  await page.keyboard.press("v");await expect.poll(async()=>(await camera()).firstPerson).toBe(true);
  await page.keyboard.press("f");await expect(dialog).toBeVisible({timeout:15000});
  await expect.poll(async()=>(await camera()).cue).toBe("defeat");
  await expect.poll(async()=>(await camera()).age).toBeGreaterThan(1.5);
  await page.screenshot({path:info.outputPath("remaster-defeat-closeup.png")});
  await expect.poll(async()=>(await camera()).age).toBeGreaterThan(3.2);
  expect((await camera()).actorVisible).toBe(true);
  await page.screenshot({path:info.outputPath("remaster-neonboy-reaction.png")});
  for(let i=0;i<12;i++)await dialog.getByRole("button",{name:/Siguiente|Continuar/}).click();
  await expect.poll(async()=>(await state()).presentation.closure).toBeGreaterThan(.4);
  await page.screenshot({path:info.outputPath("remaster-core-containment.png")});
  await expect(page.locator(".ch16-ending")).toBeVisible({timeout:15000});
  expect((await state()).presentation.state).toBe("contained");
  expect((await state()).presentation.memoriesVisible).toBe(false);
  expect(errors).toEqual([]);
});
