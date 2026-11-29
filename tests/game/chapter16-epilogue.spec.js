import { test, expect } from "@playwright/test";
import { openCity } from "./citySession.js";

test("completed Chapter 16 resumes in the intact 1999 epilogue and persists the arrival", async ({ page }, info) => {
  test.setTimeout(180000);
  const errors = []; page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && /THREE|shader|WebGL/i.test(message.text())) errors.push(message.text()); });
  await openCity(page, {
    vigilanteEncountered:true, vigilanteStarted:true, vigilanteHealth:0, vigilanteDefeated:true,
    fuegoStarted:true, fuegoKeyDiscovered:true, fuegoKeyTaken:true, fuegoKeyInstalled:true,
    fuegoPowerTerminalExamined:true, fuegoPowerMaintenanceOpen:true, fuegoPowerCellTaken:true, fuegoPowerCellInstalled:true,
    fuegoNavigationClues:["calle","cielo","libertad"], fuegoNavigationSequence:["calle","cielo","libertad"],
    fuegoNavigationModuleTaken:true, fuegoNavigationModuleInstalled:true, fuegoRecordShown:true,
    fuegoPowered:true, fuegoFlightUnlocked:true, fuegoFlightStarted:true,
    originTransmissionRecovered:true, fuegoChaseCompleted:true,
  });
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data = storage.slots.autosave.data;
    data.scene = "chapter16-heart"; // an older completed save must avoid replaying combat
    data.chapter15Progress = { started:true, arrived:true, hugoConsulted:true, consoleExamined:true, noteRead:true,
      hiddenChannelSeen:true, mixSequence:["silence","pulse","hidden"], channelIsolated:true, tapeTaken:true,
      storeEntered:true, evidence:["tito","roxy","rulo"], talked:["tito","roxy","rulo"], compared:true,
      titoCleared:true, roxyCleared:true, tapeProofSeen:true, ruloConfronted:true, revelationStarted:true,
      revelationFinished:true, portalInvoking:true, portalOpen:true, ruloDeparture:true, ruloEscaped:true,
      completed:true, chapter16Unlocked:true };
    data.chapter16Progress = { started:true, introSeen:true, pathSeen:true, pathCrossed:true, tapeTaken:true,
      chamberReached:true, patternKnown:true, arenaUnlocked:true, bossIntroduced:true, bossHealth:3,
      shieldBroken:true, anomalyAwake:true, finalReady:true, coreHit:true, defeated:true,
      transmissionInterrupted:true, completed:true, epilogueUnlocked:true };
    data.positions["epilogue-store"] = { x:0,z:11.1,yaw:Math.PI,viewYaw:0 };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", {name:/comenzar/i}).click();
  await page.getByRole("button", {name:"Continuar",exact:true}).click();
  const epilogue = page.locator(".neon-chapter16-epilogue");
  await expect(epilogue.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", {timeout:120000});
  await expect(epilogue.locator(".record-store-3d")).toHaveAttribute("data-scenario", "epilogue-store");
  await expect(epilogue.getByRole("dialog", {name:"Conversación del epílogo"})).toContainText("La disquería está intacta");
  for (let i=0;i<3;i++) await epilogue.getByRole("dialog", {name:"Conversación del epílogo"}).getByRole("button").click();
  await expect(epilogue.getByLabel("Objetivo del epílogo")).toContainText("Tito, Roxy y Hugo");
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1") || "null")?.slots?.autosave?.data?.chapter16Progress?.epilogueSeen)).toBe(true);
  await page.keyboard.down("a");
  await expect(epilogue.locator(".ch16-epilogue-cue")).toContainText("Tito", {timeout:15000});
  await page.keyboard.up("a");
  await epilogue.locator(".ch16-epilogue-cue").click();
  for (let i=0;i<5;i++) await epilogue.getByRole("dialog", {name:/Conversaci/}).getByRole("button").click();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter16Progress.epilogueTalked)).toEqual(["tito"]);
  await page.reload();
  await page.getByRole("button", {name:/comenzar/i}).click();
  await page.getByRole("button", {name:"Continuar",exact:true}).click();
  await expect(page.locator(".neon-chapter16-epilogue")).toBeVisible();
  await expect(page.getByRole("dialog", {name:"Conversación del epílogo"})).toHaveCount(0);
  for (const [npc, position, lines] of [
    ["Roxy", {x:0,z:3.2,yaw:Math.PI,viewYaw:0}, 4],
    ["Hugo", {x:6,z:9.7,yaw:Math.PI,viewYaw:0}, 5],
  ]) {
    await page.evaluate((spawn) => {
      const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
      storage.slots.autosave.data.positions["epilogue-store"] = spawn;
      localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
    }, position);
    await page.reload();
    await page.getByRole("button", {name:/comenzar/i}).click();
    await page.getByRole("button", {name:"Continuar",exact:true}).click();
    await expect(page.locator(".neon-chapter16-epilogue .record-store-3d")).toHaveAttribute("data-ready", "true", {timeout:120000});
    await expect(page.locator(".ch16-epilogue-cue")).toContainText(npc, {timeout:10000});
    await page.locator(".ch16-epilogue-cue").click();
    for (let i=0;i<lines;i++) await page.getByRole("dialog", {name:/Conversaci/}).getByRole("button").click();
  }
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter16Progress.epilogueTalked.length)).toBe(3);
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    storage.slots.autosave.data.positions["epilogue-store"] = {x:6.4,z:-10.6,yaw:Math.PI,viewYaw:0};
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", {name:/comenzar/i}).click();
  await page.getByRole("button", {name:"Continuar",exact:true}).click();
  await expect(page.locator(".neon-chapter16-epilogue .record-store-3d")).toHaveAttribute("data-ready", "true", {timeout:120000});
  await expect(page.locator(".ch16-epilogue-cue")).toContainText(/Desconectada|portal/i, {timeout:10000});
  await page.locator(".ch16-epilogue-cue").click();
  const portalState = async () => JSON.parse(await page.locator(".neon-chapter16-epilogue canvas").getAttribute("data-chapter16-portal"));
  await expect.poll(async () => (await portalState()).strength).toBeGreaterThan(.9);
  const portalTime = (await portalState()).time;
  await expect.poll(async () => (await portalState()).time).toBeGreaterThan(portalTime);
  await page.screenshot({ path: info.outputPath("epilogue-temporal-portal.png") });
  for (let i=0;i<5;i++) await page.getByRole("dialog", {name:/Conversaci/}).getByRole("button").click();
  await expect.poll(async () => (await portalState()).departed, {timeout:15000}).toBe(true);
  expect((await portalState()).visible).toBe(false);
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter16Progress.farewellSeen)).toBe(true);
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    storage.slots.autosave.data.positions["epilogue-store"] = {x:-8.5,z:8,yaw:Math.PI,viewYaw:0};
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", {name:/comenzar/i}).click();
  await page.getByRole("button", {name:"Continuar",exact:true}).click();
  await expect(page.locator(".neon-chapter16-epilogue .record-store-3d")).toHaveAttribute("data-ready", "true", {timeout:120000});
  await expect(page.locator(".ch16-epilogue-cue")).toContainText("REPRODUCIR LA CANCI", {timeout:10000});
  await page.locator(".ch16-epilogue-cue").click();
  await page.getByRole("dialog", {name:/Conversaci/}).getByRole("button").click();
  await expect(page.locator(".ch16-epilogue-finale")).toBeVisible();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter16Progress.songPlayed)).toBe(true);
  await page.locator(".ch16-epilogue-finale-actions button").first().click();
  await expect(page.locator(".ch16-final-credits")).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  const creditsBox = await page.locator(".ch16-final-credits").boundingBox();
  expect(creditsBox.width).toBeLessThanOrEqual(390);
  await page.locator(".ch16-final-credits-actions button").first().click();
  await expect(page.locator(".universe-main-actions")).toBeVisible();
  expect(errors).toEqual([]);
});
