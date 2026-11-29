import { test, expect } from "@playwright/test";
import { openCity } from "./citySession.js";

const repaired = {
  vigilanteEncountered: true, vigilanteStarted: true, vigilanteHealth: 0, vigilanteDefeated: true,
  fuegoStarted: true, fuegoKeyDiscovered: true, fuegoKeyTaken: true, fuegoKeyInstalled: true,
  fuegoPowerTerminalExamined: true, fuegoPowerMaintenanceOpen: true, fuegoPowerCellTaken: true, fuegoPowerCellInstalled: true,
  fuegoNavigationClues: ["calle", "cielo", "libertad"], fuegoNavigationSequence: ["calle", "cielo", "libertad"],
  fuegoNavigationModuleTaken: true, fuegoNavigationModuleInstalled: true, fuegoRecordShown: true,
  fuegoPowered: true, fuegoFlightUnlocked: true, fuegoFlightStarted: true,
  originTransmissionRecovered: true, fuegoChaseCompleted: true,
};

test("Chapter 16 loads the real Rulo model and clips, keeps a saved state, and reveals frequency vision", async ({ page }, info) => {
  test.setTimeout(240000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && /THREE|shader|WebGL/i.test(message.text())) errors.push(message.text()); });
  await openCity(page, repaired, 3);
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data = storage.slots.autosave.data;
    data.scene = "chapter16-heart";
    data.chapter15Progress = {
      started: true, arrived: true, hugoConsulted: true, consoleExamined: true, noteRead: true,
      hiddenChannelSeen: true, mixSequence: ["silence", "pulse", "hidden"], channelIsolated: true,
      tapeTaken: true, storeEntered: true, evidence: ["tito", "roxy", "rulo"], talked: ["tito", "roxy", "rulo"],
      compared: true, titoCleared: true, roxyCleared: true, tapeProofSeen: true, ruloConfronted: true,
      revelationStarted: true, revelationFinished: true, portalInvoking: true, portalOpen: true,
      ruloDeparture: true, ruloEscaped: true, completed: true, chapter16Unlocked: true,
    };
    data.chapter16Progress = { started: true };
    data.positions["chapter16-heart"] = { x: 0, z: 18.2, yaw: Math.PI, viewYaw: 0 };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  const chapter = page.locator(".neon-chapter16");
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await expect.poll(async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter16-boss")).clipsReady).toBe(true);
  await expect.poll(async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter16-boss")).clips).toEqual(expect.arrayContaining(["idle", "walk", "attack", "special", "hurt", "shield", "invoke", "defeat"]));
  const dialogue = chapter.getByRole("dialog", { name: "Conversación del capítulo 16" });
  await expect(dialogue).toContainText("final del universo");
  for (let i = 0; i < 5; i++) await dialogue.getByRole("button", { name: /Siguiente|Continuar/ }).click();
  await expect(page.getByRole("button", { name: "Pausar juego" })).toHaveCount(1);
  await expect(chapter.locator(".game-toolbar")).toBeVisible();
  await page.waitForTimeout(900); // Let the introductory camera return to gameplay.
  await expect.poll(async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter16-visuals")).universe.loaded).toBe(true);
  await expect.poll(async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter16-visuals")).surfaces.loaded).toBe(true);
  await page.screenshot({ path: info.outputPath("chapter16-normal.png") });
  await expect(chapter.getByLabel("Objetivo del capítulo 16")).toContainText("Visión de Frecuencia");
  await chapter.getByRole("button", { name: /VISIÓN DE FRECUENCIA/ }).click();
  await expect(chapter).toHaveAttribute("data-frequency-vision", "active");
  await page.waitForTimeout(800); // Capture the fully decoded surface after the transition.
  await page.screenshot({ path: info.outputPath("chapter16-vision.png") });
  const frameState = () => chapter.locator("canvas").getAttribute("data-chapter16-visuals").then(JSON.parse);
  expect((await frameState()).active).toBe(true);
  expect((await frameState()).universe.failed).toBe(false);
  expect((await frameState()).detailedFragments).toBe(25);
  await expect.poll(async () => (await frameState()).time).toBeGreaterThan(.1);
  await page.getByRole("button", { name: "Pausar juego" }).click();
  await expect(page.locator(".universe-overlay")).toBeVisible();
  const pausedTime = (await frameState()).time;
  await page.waitForTimeout(250);
  expect((await frameState()).time).toBe(pausedTime);
  await page.getByRole("button", { name: /Continuar/ }).click();
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data);
  expect(save.scene).toBe("chapter16-heart");
  expect(save.chapter16Progress.started).toBe(true);
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data = storage.slots.autosave.data;
    Object.assign(data.chapter16Progress, { introSeen: true, visionActive: true });
    data.positions["chapter16-heart"] = { x: 0, z: 8.1, yaw: Math.PI, viewYaw: 0 };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await chapter.getByRole("button", { name: /Leer la ruta de frecuencia/i }).click();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter16Progress.pathSeen)).toBe(true);
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    storage.slots.autosave.data.positions["chapter16-heart"] = { x: 0, z: 3.5, yaw: Math.PI, viewYaw: 0 };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter16Progress.pathCrossed)).toBe(true);
  // The archive must block the live player, while leaving its interaction reachable.
  const livePlayer = async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter16-visuals")).player;
  await page.keyboard.down("w"); await page.waitForTimeout(950); await page.keyboard.up("w");
  const atArchive = await livePlayer();
  expect(atArchive.z).toBeGreaterThanOrEqual(2.49); expect(atArchive.z).toBeLessThan(2.8);
  await page.keyboard.down("d"); await page.waitForTimeout(650); await page.keyboard.up("d");
  expect((await livePlayer()).x).toBeGreaterThan(1.05);
  await page.keyboard.down("w"); await page.waitForTimeout(650); await page.keyboard.up("w");
  expect((await livePlayer()).z).toBeLessThan(atArchive.z-.5);
  await page.screenshot({path:info.outputPath("chapter16-detail-archive.png")});
  await page.keyboard.press("c");
  await expect(chapter).toHaveAttribute("data-frequency-vision", "inactive");
  await page.waitForTimeout(700);
  await expect.poll(async () => (await frameState()).surfaces.loaded).toBe(true);
  await page.screenshot({path:info.outputPath("chapter16-workstation-archive.png")});
  await page.keyboard.press("c");
  await expect(chapter).toHaveAttribute("data-frequency-vision", "active");

  await chapter.getByRole("button", { name: /Recuperar cinta original/i }).click();
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter16Progress.tapeTaken)).toBe(true);
  await page.evaluate(() => {
    const storage=JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data=storage.slots.autosave.data;
    data.positions["chapter16-heart"]={x:0,z:-2,yaw:Math.PI,viewYaw:0};
    data.chapter16Progress.visionActive=false;
    localStorage.setItem("neonboy.universe.saves.v1",JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button",{name:/comenzar/i}).click();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:120000});
  await page.keyboard.down("w");await page.waitForTimeout(1200);await page.keyboard.up("w");
  const atChamber=await livePlayer();
  expect(atChamber.z).toBeGreaterThanOrEqual(-3.44);expect(atChamber.z).toBeLessThan(-3.1);
  await page.screenshot({path:info.outputPath("chapter16-detail-chamber.png")});
  await page.keyboard.down("a");await page.waitForTimeout(1050);await page.keyboard.up("a");
  await page.keyboard.down("w");await page.waitForTimeout(1200);await page.keyboard.up("w");
  expect((await livePlayer()).z).toBeLessThan(-5.5);
  await page.screenshot({path:info.outputPath("chapter16-detail-platforms.png")});
  await page.evaluate(() => {
    const storage=JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    storage.slots.autosave.data.positions["chapter16-heart"]={x:5,z:5.5,yaw:Math.PI,viewYaw:-.9};
    localStorage.setItem("neonboy.universe.saves.v1",JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button",{name:/comenzar/i}).click();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:120000});
  await expect.poll(async () => (await frameState()).universe.loaded).toBe(true);
  await page.waitForTimeout(500);
  await page.screenshot({path:info.outputPath("chapter16-universe-rack.png")});
  await page.evaluate(() => {
    const storage=JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    storage.slots.autosave.data.positions["chapter16-heart"]={x:-5,z:-.5,yaw:Math.PI,viewYaw:.9};
    localStorage.setItem("neonboy.universe.saves.v1",JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button",{name:/comenzar/i}).click();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:120000});
  await expect.poll(async () => (await frameState()).universe.loaded).toBe(true);
  await page.waitForTimeout(500);
  await expect.poll(async () => (await frameState()).surfaces.loaded).toBe(true);
  await page.screenshot({path:info.outputPath("chapter16-holographic-memory.png")});


  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data = storage.slots.autosave.data;
    data.chapter16Progress = { started: true, introSeen: true, pathSeen: true, pathCrossed: true, tapeTaken: true,
      chamberReached: true, patternInput: ["onda", "surco", "pulso"], patternKnown: true, arenaUnlocked: true,
      bossIntroduced: true, bossHealth: 10, visionActive: false };
    data.positions["chapter16-heart"] = { x: 0, z: -17.1, yaw: Math.PI, viewYaw: 0 };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await expect(chapter.getByRole("progressbar", { name: "Vida de Rulo" })).toHaveAttribute("aria-valuenow", "10");
  await page.keyboard.press("f");
  await expect(chapter.getByRole("progressbar", { name: "Vida de Rulo" })).toHaveAttribute("aria-valuenow", "9", { timeout: 12000 });
  await expect.poll(async () => (await frameState()).audio.hit).toBeGreaterThan(0);
  await expect.poll(async () => (await frameState()).audio.wave, {timeout:18000}).toBeGreaterThan(0);
  expect((await frameState()).audio.ready).toBe(true);
  await page.getByRole("button", { name: "Pausar juego" }).click();
  await expect.poll(async () => (await frameState()).audio.voices).toBe(0);
  expect((await frameState()).audio.paused).toBe(true);
  const audioAtPause = (await frameState()).audio;
  await page.waitForTimeout(250);
  expect((await frameState()).audio.wave).toBe(audioAtPause.wave);
  await page.getByRole("button", { name: /Continuar/ }).click();
  await page.screenshot({ path: info.outputPath("chapter16-boss.png") });
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data = storage.slots.autosave.data;
    Object.assign(data.chapter16Progress, { bossHealth: 6, shieldBroken: false, visionActive: true });
    data.positions["chapter16-heart"] = { x: 0, z: -17.1, yaw: Math.PI, viewYaw: 0 };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await expect.poll(async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter16-boss")).shieldWindow, { timeout: 12000 }).toBeGreaterThan(1);
  await page.keyboard.press("f");
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter16Progress.shieldBroken)).toBe(true);
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data = storage.slots.autosave.data;
    Object.assign(data.chapter16Progress, { bossHealth: 3, shieldBroken: true, anomalyAwake: true,
      finalInput: ["onda", "surco", "pulso"], finalReady: true });
    data.positions["chapter16-heart"] = { x: 0, z: -28.5, yaw: Math.PI, viewYaw: 0 };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await expect.poll(async () => (await frameState()).universe.loaded).toBe(true);
  await page.waitForTimeout(500);
  await page.screenshot({ path: info.outputPath("chapter16-energy-core-matrix.png") });
  await page.keyboard.press("c");
  await expect(chapter).toHaveAttribute("data-frequency-vision", "inactive");
  await page.waitForTimeout(900);
  await page.screenshot({ path: info.outputPath("chapter16-energy-core-normal.png") });
  await page.keyboard.press("c");
  await expect(chapter).toHaveAttribute("data-frequency-vision", "active");
  await page.keyboard.press("f");
  const finalDialogue = chapter.locator(".ch16-dialogue");
  await expect(finalDialogue).toContainText("Era perfecta", { timeout: 15000 });
  await expect.poll(async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter16-boss")).animation).toBe("defeat");
  expect((await frameState()).presentation.closure).toBe(0);
  await page.screenshot({path:info.outputPath("chapter16-defeat-cinematic.png")});
  for (let i = 0; i < 12; i++) await finalDialogue.getByRole("button", { name: /Siguiente|Continuar/ }).click();
  await expect(chapter.locator(".ch16-closing-overlay")).toBeVisible();
  await expect(chapter.locator(".ch16-ending")).toBeVisible({timeout:15000});
  await expect.poll(async () => (await frameState()).presentation.state).toBe("contained");
  expect((await frameState()).presentation.memoriesVisible).toBe(false);
  const completed = await page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter16Progress);
  expect(completed.completed).toBe(true);
  expect(completed.epilogueUnlocked).toBe(true);
  await chapter.getByRole("button", { name: "Seguir explorando" }).click();
  await chapter.getByRole("button", { name: /Diario/i }).click();
  await expect(chapter.getByRole("dialog", { name: "Diario del capitulo 16" })).toContainText("Rulo fue derrotado");
  await page.keyboard.press("j");
  await expect(chapter.getByRole("dialog", { name: "Diario del capitulo 16" })).toHaveCount(0);
  expect(errors).toEqual([]);
});


test("Chapter 16 keeps touch controls clear on Android landscape and portrait", async ({ browser }, info) => {
  test.setTimeout(180000);
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (Linux; Android 12; Pixel 4a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" });
  const page = await context.newPage();
  const errors = []; page.on("pageerror", error => errors.push(error.message));
  await openCity(page, repaired, 3);
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data = storage.slots.autosave.data;
    data.scene = "chapter16-heart";
    data.chapter15Progress = { started:true, arrived:true, hugoConsulted:true, consoleExamined:true, noteRead:true,
      hiddenChannelSeen:true, mixSequence:["silence","pulse","hidden"], channelIsolated:true, tapeTaken:true,
      storeEntered:true, evidence:["tito","roxy","rulo"], talked:["tito","roxy","rulo"], compared:true,
      titoCleared:true, roxyCleared:true, tapeProofSeen:true, ruloConfronted:true, revelationStarted:true,
      revelationFinished:true, portalInvoking:true, portalOpen:true, ruloDeparture:true, ruloEscaped:true,
      completed:true, chapter16Unlocked:true };
    data.chapter16Progress = { started:true, introSeen:true, visionActive:false };
    data.positions["chapter16-heart"] = { x:0, z:18.2, yaw:Math.PI, viewYaw:0 };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact:true }).click();
  const chapter = page.locator(".neon-chapter16");
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", {timeout:120000});
  const overlap = (a,b) => a.x < b.x+b.width && b.x < a.x+a.width && a.y < b.y+b.height && b.y < a.y+a.height;
  for (const viewport of [{width:844,height:390},{width:640,height:360},{width:390,height:844}]) {
    await page.setViewportSize(viewport);
    const selectors = [".record-store-mobile-move", ".record-store-mobile-actions", ".ch16-mission", ".ch16-vision", ".game-toolbar", ".neon-orb-hud"];
    const boxes = await Promise.all(selectors.map(selector => chapter.locator(selector).boundingBox()));
    for (const box of boxes) {
      expect(box).not.toBeNull();
      expect(box.x).toBeGreaterThanOrEqual(0); expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x+box.width).toBeLessThanOrEqual(viewport.width);
      expect(box.y+box.height).toBeLessThanOrEqual(viewport.height);
    }
    expect(overlap(boxes[0],boxes[2])).toBe(false);
    expect(overlap(boxes[1],boxes[2])).toBe(false);
    expect(overlap(boxes[2],boxes[3])).toBe(false);
    expect(overlap(boxes[4],boxes[2])).toBe(false);
    expect(overlap(boxes[4],boxes[3])).toBe(false);
    expect(overlap(boxes[5],boxes[0])).toBe(false);
    expect(overlap(boxes[5],boxes[1])).toBe(false);
    expect(overlap(boxes[5],boxes[2])).toBe(false);
    const buttons = await chapter.locator(".game-toolbar button").all();
    const buttonBoxes = await Promise.all(buttons.map(button => button.boundingBox()));
    for (let i = 0; i < buttonBoxes.length; i++) for (let j = i + 1; j < buttonBoxes.length; j++) expect(overlap(buttonBoxes[i],buttonBoxes[j])).toBe(false);
    await page.screenshot({path:info.outputPath(`chapter16-android-${viewport.width}.png`)});
  }
  await chapter.getByRole("button", { name:/VISI.*N DE FRECUENCIA/ }).click();
  await expect(chapter).toHaveAttribute("data-frequency-vision", "active");
  expect(errors).toEqual([]);
  await context.close();
});
