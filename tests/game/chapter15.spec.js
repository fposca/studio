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

test("the completed escape unlocks an isolated 1999 studio with arrival, Hugo and the fourth channel", async ({ page }, info) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const city = await openCity(page, repaired, 3);
  await city.getByRole("button", { name: "MAPA" }).click();
  const map = page.getByRole("dialog", { name: "Mapa de NeonBoy Universe" });
  await map.getByRole("button", { name: /CAPÍTULO 15 · EL ESTUDIO ALTERADO/ }).click();
  await map.getByRole("button", { name: /Entrar a Capítulo 15 · Neon Recording Studio/ }).click();
  const chapter = page.getByRole("region", { name: "Capítulo 15, El origen de la señal" });
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 90000 });
  await expect(chapter.locator("canvas")).toHaveAttribute("data-studio-models", /hugo/, { timeout: 90000 });
  const arrival = chapter.getByRole("dialog", { name: "Llegada a 1999" });
  await expect(arrival).toContainText("CAPÍTULO 15");
  for (let i = 0; i < 5; i++) await arrival.getByRole("button", { name: /Siguiente|Continuar/ }).click();
  await expect(chapter.getByLabel("Objetivo del capítulo 15")).toContainText("Hugo");
  await expect(chapter.getByRole("button", { name: /VISIÓN DE FRECUENCIA/ })).toBeVisible();
  await expect.poll(async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals")).studioReady).toBe(true);
  await page.screenshot({ path: info.outputPath("chapter15-studio.png") });
  await page.keyboard.press("c");
  await expect.poll(async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals")).vision).toBe(true);
  const visual = JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals"));
  expect(visual.matrixMeshes).toBeGreaterThan(100);
  expect(visual.matrixActors).toBeGreaterThan(0);
  expect(visual.apparition).toBe(true);
  await page.waitForTimeout(800);
  await page.screenshot({ path: info.outputPath("chapter15-gameplay-matrix.png") });
  await page.keyboard.press("c");
  await chapter.getByRole("button", { name: "MAPA" }).click();
  await map.getByRole("button", { name: /CAPÍTULO 15 · LA DISQUERÍA ALTERADA/ }).click();
  await expect(map.getByText("BLOQUEADO")).toBeVisible();
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data);
  expect(save.scene).toBe("chapter15-studio");
  expect(save.chapter15Progress.arrived).toBe(true);
  expect(save.studioProgress.hugoMet).toBe(false);
  expect(errors).toEqual([]);
});


test("Tito's physical evidence and testimony persist separately from the original store", async ({ page }, info) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await openCity(page, repaired, 3);
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data = storage.slots.autosave.data;
    data.scene = "chapter15-store";
    data.chapter15Progress = {
      started: true, arrived: true, hugoConsulted: true, consoleExamined: true, noteRead: true,
      hiddenChannelSeen: true, mixSequence: ["silence", "pulse", "hidden"], channelIsolated: true,
      tapeTaken: true, storeEntered: true, evidence: [], talked: [], compared: false,
    };
    data.positions["chapter15-store"] = { x: -8.9, z: 10.9, yaw: Math.PI, viewYaw: 0 };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  const chapter = page.getByRole("region", { name: "Cap\u00edtulo 15, El origen de la se\u00f1al" });
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 90000 });
  const arrival = chapter.getByRole("dialog", { name: /Regreso a la disquer/ });
  const lines = [
    "Pará... Esta tienda estaba completamente destruida.",
    "Entonces no regresamos exactamente al momento del que te fuiste.",
    "¿Me estás diciendo que llegamos antes de que todo pasara?",
    "Eso parece. Y quizás todavía estemos a tiempo de descubrir quién lo provocó.",
  ];
  for (const line of lines) {
    await expect(arrival.locator("p")).toHaveText(line);
    await expect(chapter).toHaveAttribute("data-frequency-vision", "inactive");
    await arrival.getByRole("button", { name: /Siguiente|Continuar/ }).click();
  }
  await expect.poll(async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals")).matrixNpcs).toEqual(expect.arrayContaining(["tito", "roxy", "rulo"]));
  await page.keyboard.press("c");
  await expect.poll(async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals")).futureEchoes).toBe(true);
  const visual = JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals"));
  expect(visual.matrixMeshes).toBeGreaterThan(100); expect(visual.matrixActors).toBeGreaterThan(3);
  await page.waitForTimeout(900);
  await page.screenshot({ path: info.outputPath("chapter15-store-matrix.png") });
  await page.keyboard.press("c");
  await expect(chapter.locator(".chapter15-cue")).toContainText("registro de ventas", { timeout: 30000 });
  await chapter.locator(".chapter15-cue").click();
  await expect(chapter.getByLabel("Objetivo del cap\u00edtulo 15")).toContainText("1/3 EVIDENCIAS");
  await chapter.getByRole("button", { name: "Cerrar aviso" }).click();
  await page.keyboard.down("d");
  await page.waitForTimeout(1350);
  await page.keyboard.up("d");
  await expect(chapter.locator(".chapter15-cue")).toContainText("TITO", { timeout: 15000 });
  await chapter.locator(".chapter15-cue").click();
  const dialogue = chapter.getByRole("dialog", { name: "Conversaci\u00f3n con tito" });
  for (let i = 0; i < 4; i++) await dialogue.getByRole("button", { name: /Siguiente|Continuar/ }).click();
  await expect(chapter.getByLabel("Objetivo del cap\u00edtulo 15")).toContainText("1/3 CONVERSACIONES");
  await page.screenshot({ path: info.outputPath("chapter15-store.png") });
  await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter15Progress.talked.length)).toBe(1);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data);
  expect(saved.chapter15Progress.evidence).toEqual(["tito"]);
  expect(saved.storyProgress.vendorMet).toBeFalsy();
  expect(saved.chapter15Progress.storeArrivalSeen).toBe(true);
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 90000 });
  await expect(arrival).toHaveCount(0);
  await expect(chapter.getByLabel(/Objetivo del cap.*15/)).toContainText("1/3 CONVERSACIONES");
  expect(errors).toEqual([]);
});


test("the fourth channel puzzle isolates the signal and the altered tape enters inventory", async ({ page }, info) => {
  test.setTimeout(180000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await openCity(page, repaired, 3);
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data = storage.slots.autosave.data;
    data.scene = "chapter15-studio";
    data.chapter15Progress = { started: true, arrived: true, hugoConsulted: true,
      consoleExamined: true, noteRead: true, visionActive: true, hiddenChannelSeen: true,
      mixSequence: [], channelIsolated: false, tapeTaken: false, storeEntered: false,
      evidence: [], talked: [], compared: false };
    data.positions["chapter15-studio"] = { x: .6, z: 1.47, yaw: Math.PI, viewYaw: 0 };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  const chapter = page.getByRole("region", { name: "Cap\u00edtulo 15, El origen de la se\u00f1al" });
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 90000 });
  await expect(chapter.locator(".chapter15-cue")).toContainText("Consola", { timeout: 30000 });
  await chapter.locator(".chapter15-cue").click();
  const consolePanel = chapter.getByRole("dialog", { name: "Consola del cuarto canal" });
  await expect(consolePanel).toContainText("CANAL DESCONOCIDO");
  await consolePanel.getByRole("button", { name: "Recuperar pulso" }).click();
  await expect(consolePanel.locator(".chapter15-console-sequence .is-done")).toHaveCount(0);
  await consolePanel.getByRole("button", { name: "Apagar ruido" }).click();
  await consolePanel.getByRole("button", { name: "Recuperar pulso" }).click();
  await consolePanel.getByRole("button", { name: "Abrir canal oculto" }).click();
  await expect(consolePanel).toContainText("ARCHIVO NO IDENTIFICADO");
  await expect.poll(async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals")).console).toBe("stable");
  await page.screenshot({ path: info.outputPath("chapter15-fourth-channel.png") });
  await consolePanel.getByRole("button", { name: "Buscar la cinta alterada" }).click();
  await page.keyboard.down("d");
  await page.waitForTimeout(650);
  await page.keyboard.up("d");
  await page.keyboard.down("w");
  await page.waitForTimeout(600);
  await page.keyboard.up("w");
  await expect(chapter.locator(".chapter15-cue")).toContainText("cinta alterada", { timeout: 15000 });
  await chapter.locator(".chapter15-cue").click();
  await expect(chapter.getByRole("button", { name: /Ir a la disquer/ })).toBeVisible();
  await chapter.getByRole("button", { name: "INVENTARIO" }).click();
  await expect(chapter).toContainText("CINTA ALTERADA");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data);
  expect(saved.chapter15Progress.channelIsolated).toBe(true);
  expect(saved.chapter15Progress.tapeTaken).toBe(true);
  expect(saved.masterTape.phase).toBe("new");
  await page.keyboard.press("Escape");
  await chapter.getByRole("button", { name: /Ir a la disquer/ }).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 90000 });
  const arrival = chapter.getByRole("dialog", { name: /Regreso a la disquer/ });
  await expect(arrival).toContainText("Esta tienda estaba completamente destruida.");
  await arrival.getByRole("button", { name: /Cerrar/ }).click();
  expect(errors).toEqual([]);
});


test("chapter 15 keeps touch movement and actions usable on Android landscape", async ({ browser }, info) => {
  test.setTimeout(180000);
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (Linux; Android 12; Pixel 4a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" });
  const page = await context.newPage();
  const errors = []; page.on("pageerror", error => errors.push(error.message));
  const city = await openCity(page, repaired, 3);
  await city.getByRole("button", { name: "MAPA" }).click();
  const map = page.getByRole("dialog", { name: "Mapa de NeonBoy Universe" });
  await map.getByRole("button", { name: /CAP.*15.*ESTUDIO ALTERADO/ }).click();
  await map.getByRole("button", { name: /Entrar a Cap.*15.*Neon Recording Studio/ }).click();
  const chapter = page.getByRole("region", { name: /Cap.*15, El origen de la se.al/ });
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 90000 });
  const arrival = chapter.getByRole("dialog", { name: "Llegada a 1999" });
  for (let i = 0; i < 5; i++) await arrival.getByRole("button", { name: /Siguiente|Continuar/ }).click();
  await expect(chapter.locator(".record-store-mobile-move button").first()).toBeVisible();
  await expect(chapter.locator(".record-store-mobile-actions button").first()).toBeVisible();
  const selectors = [".record-store-mobile-move", ".record-store-mobile-actions", ".chapter15-mission", ".chapter15-vision", ".studio-header-actions", ".chapter15-audio"];
  const boxes = await Promise.all(selectors.map(async selector => ({ selector, box: await chapter.locator(selector).boundingBox() })));
  for (const { box } of boxes) { expect(box).not.toBeNull(); expect(box.x).toBeGreaterThanOrEqual(0); expect(box.y).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(844); expect(box.y + box.height).toBeLessThanOrEqual(390); }
  const overlaps = (a,b) => a.x < b.x+b.width && b.x < a.x+a.width && a.y < b.y+b.height && b.y < a.y+a.height;
  const movement = boxes[0].box, actions = boxes[1].box, mission = boxes[2].box;
  expect(overlaps(movement,mission)).toBe(false);
  expect(overlaps(actions,mission)).toBe(false);
  await chapter.getByRole("button", { name: /VISI.*N DE FRECUENCIA/ }).click();
  await expect(chapter).toHaveAttribute("data-frequency-vision", "active");
  const visualBudget = JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals"));
  expect(visualBudget.pointLights).toBeLessThanOrEqual(5);
  expect(visualBudget.dust).toBeLessThanOrEqual(42);
  await page.screenshot({ path: info.outputPath("chapter15-android-landscape.png") });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(chapter.locator(".record-store-mobile-move button").first()).toBeVisible();
  await expect(chapter.locator(".record-store-mobile-actions button").first()).toBeVisible();
  const portrait = await Promise.all([".record-store-mobile-move", ".record-store-mobile-actions", ".chapter15-mission", ".chapter15-vision"].map(selector => chapter.locator(selector).boundingBox()));
  for (const box of portrait) { expect(box.x).toBeGreaterThanOrEqual(0); expect(box.y).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(390); expect(box.y + box.height).toBeLessThanOrEqual(844); }
  expect(overlaps(portrait[0], portrait[2])).toBe(false);
  expect(overlaps(portrait[1], portrait[2])).toBe(false);
  expect(overlaps(portrait[2], portrait[3])).toBe(false);
  await page.screenshot({ path: info.outputPath("chapter15-android-portrait.png") });
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    storage.slots.autosave.data.scene = "chapter15-store";
    storage.slots.autosave.data.chapter15Progress = { started:true, arrived:true, hugoConsulted:true,
      consoleExamined:true, noteRead:true, hiddenChannelSeen:true, mixSequence:["silence","pulse","hidden"],
      channelIsolated:true, tapeTaken:true, storeEntered:true };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact:true }).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout:90000 });
  const temporal = chapter.getByRole("dialog", { name:/Regreso a la disquer/ });
  await expect(temporal).toBeVisible();
  for (const viewport of [{width:390,height:844}, {width:844,height:390}]) {
    await page.setViewportSize(viewport);
    const box = await temporal.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0); expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(viewport.width);
    expect(box.y+box.height).toBeLessThanOrEqual(viewport.height);
    for (const selector of [".record-store-mobile-move", ".record-store-mobile-actions"]) {
      expect(overlaps(box, await chapter.locator(selector).boundingBox())).toBe(false);
    }
    await page.screenshot({ path:info.outputPath(`store-arrival-android-${viewport.width}.png`) });
  }
  for(let i=0;i<4;i++) await temporal.getByRole("button", {name:/Siguiente|Continuar/}).click();
  await chapter.getByRole("button", { name:/VISI.*N DE FRECUENCIA/ }).click();
  await expect.poll(async () => JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals")).futureEchoes).toBe(true);
  expect(errors).toEqual([]);
  await context.close();
});


test("Roxy and Rulo require physical clues before testimony and diary comparison stops before revelation", async ({ page }) => {
  test.setTimeout(180000);
  const errors=[]; page.on("pageerror", error => errors.push(error.message));
  await openCity(page, repaired, 3);
  await page.evaluate(() => {
    const storage=JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data=storage.slots.autosave.data;
    data.scene="chapter15-store";
    data.chapter15Progress={ started:true, arrived:true, hugoConsulted:true, consoleExamined:true, noteRead:true,
      hiddenChannelSeen:true, mixSequence:["silence","pulse","hidden"], channelIsolated:true, tapeTaken:true,
      storeEntered:true, storeArrivalSeen:true, evidence:["tito"], talked:["tito"], compared:false };
    data.positions["chapter15-store"]={x:2.55,z:3.25,yaw:Math.PI,viewYaw:0};
    localStorage.setItem("neonboy.universe.saves.v1",JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button",{name:/comenzar/i}).click();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  const chapter=page.getByRole("region",{name:/Cap.*15, El origen de la se.al/});
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:90000});
  await expect(chapter.locator(".chapter15-cue")).toContainText("letra manuscrita",{timeout:30000});
  await chapter.locator(".chapter15-cue").click();
  await chapter.getByRole("button",{name:"Cerrar aviso"}).click();
  await expect(chapter.locator(".chapter15-cue")).toContainText("ROXY",{timeout:30000});
  await chapter.locator(".chapter15-cue").click();
  const roxy=chapter.getByRole("dialog",{name:/Conversaci.*n con roxy/});
  for(let i=0;i<4;i++)await roxy.getByRole("button",{name:/Siguiente|Continuar/}).click();
  await page.evaluate(() => {
    const storage=JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    storage.slots.autosave.data.positions["chapter15-store"]={x:7.55,z:-1.7,yaw:Math.PI,viewYaw:0};
    localStorage.setItem("neonboy.universe.saves.v1",JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button",{name:/comenzar/i}).click();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:90000});
  await expect(chapter.locator(".chapter15-cue")).toContainText("funda de cinta",{timeout:30000});
  await chapter.locator(".chapter15-cue").click();
  await chapter.getByRole("button",{name:"Cerrar aviso"}).click();
  await expect(chapter.locator(".chapter15-cue")).toContainText("RULO",{timeout:30000});
  await chapter.locator(".chapter15-cue").click();
  const rulo=chapter.getByRole("dialog",{name:/Conversaci.*n con rulo/});
  for(let i=0;i<4;i++)await rulo.getByRole("button",{name:/Siguiente|Continuar/}).click();
  await chapter.getByRole("button",{name:"DIARIO"}).click();
  const diary=chapter.getByRole("dialog",{name:/Diario del cap.*15/});
  await diary.getByRole("button",{name:"Comparar las tres evidencias"}).click();
  const comparison=chapter.getByRole("dialog",{name:/Conversaci.*n con compare/});
  for(let i=0;i<3;i++)await comparison.getByRole("button",{name:/Siguiente|Continuar/}).click();
  await expect(diary).toContainText("LAS TRES EVIDENCIAS");
  await expect(chapter.getByLabel(/Objetivo del cap.*15/)).toContainText(/Tito y Roxy/);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data);
  expect(saved.chapter15Progress.evidence).toEqual(["tito","roxy","rulo"]);
  expect(saved.chapter15Progress.talked).toEqual(["tito","roxy","rulo"]);
  expect(saved.chapter15Progress.confrontationUnlocked).toBe(false);
  expect(saved.chapter15Progress.completed).toBe(false);
  expect(saved.storyProgress.roxyMet).toBeFalsy();
  expect(saved.storyProgress.metalheadMet).toBeFalsy();
  expect(errors).toEqual([]);
});


test("the physical note and Frequency Vision reveal the hidden studio channel", async ({ page }) => {
  test.setTimeout(180000);
  const errors=[]; page.on("pageerror", error => errors.push(error.message));
  await openCity(page,repaired,3);
  await page.evaluate(() => {
    const storage=JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data=storage.slots.autosave.data;
    data.scene="chapter15-studio";
    data.chapter15Progress={started:true,arrived:true,hugoConsulted:true,consoleExamined:false,noteRead:false,
      visionActive:false,hiddenChannelSeen:false,mixSequence:[],channelIsolated:false,tapeTaken:false,
      storeEntered:false,evidence:[],talked:[],compared:false};
    data.positions["chapter15-studio"]={x:.6,z:1.47,yaw:Math.PI,viewYaw:0};
    localStorage.setItem("neonboy.universe.saves.v1",JSON.stringify(storage));
  });
  const load=async()=>{await page.reload();await page.getByRole("button",{name:/comenzar/i}).click();await page.getByRole("button",{name:"Continuar",exact:true}).click();
    const chapter=page.getByRole("region",{name:/Cap.*15, El origen de la se.al/});
    await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:90000});return chapter;};
  const place=async(x,z)=>page.evaluate(({x,z})=>{const storage=JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    storage.slots.autosave.data.positions["chapter15-studio"]={x,z,yaw:Math.PI,viewYaw:0};
    localStorage.setItem("neonboy.universe.saves.v1",JSON.stringify(storage));},{x,z});
  let chapter=await load();
  await expect(chapter.locator(".chapter15-cue")).toContainText("Consola",{timeout:30000});
  await chapter.locator(".chapter15-cue").click();
  const panel=chapter.getByRole("dialog",{name:"Consola del cuarto canal"});
  await expect(panel).toContainText("La nota de Hugo");
  await expect(panel).not.toContainText("primero apag");
  await panel.getByRole("button",{name:"Cerrar"}).click();
  await place(5.95,-2.7); chapter=await load();
  await expect(chapter.locator(".chapter15-cue")).toContainText("nota",{timeout:30000});
  await chapter.locator(".chapter15-cue").click();
  await expect(chapter.locator(".chapter15-notice")).toContainText("NOTA DE HUGO");
  await chapter.getByRole("button",{name:"Cerrar aviso"}).click();
  await chapter.getByRole("button",{name:/VISI.*N DE FRECUENCIA/}).click();
  await expect(chapter).toHaveAttribute("data-frequency-vision","active");
  await place(-4.3,.2); chapter=await load();
  await expect(chapter.locator(".chapter15-cue")).toContainText("canal desconocido",{timeout:30000});
  await chapter.locator(".chapter15-cue").click();
  await expect(chapter.getByLabel(/Objetivo del cap.*15/)).toContainText("Aisl");
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data);
  expect(saved.chapter15Progress.consoleExamined).toBe(true);
  expect(saved.chapter15Progress.noteRead).toBe(true);
  expect(saved.chapter15Progress.hiddenChannelSeen).toBe(true);
  expect(saved.chapter15Progress.channelIsolated).toBe(false);
  expect(errors).toEqual([]);
});

test("chapter 15 finale plays through the store, persists the escape and unlocks playable chapter 16", async ({page}, info) => {
  test.setTimeout(240000);
  const errors=[]; page.on("pageerror", error => errors.push(error.message));
  await openCity(page,repaired,3);
  await page.evaluate(() => {
    const storage=JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data=storage.slots.autosave.data;
    data.scene="chapter15-store";
    data.chapter15Progress={started:true,arrived:true,hugoConsulted:true,consoleExamined:true,noteRead:true,
      hiddenChannelSeen:true,mixSequence:["silence","pulse","hidden"],channelIsolated:true,tapeTaken:true,
      storeEntered:true,storeArrivalSeen:true,evidence:["tito","roxy","rulo"],talked:["tito","roxy","rulo"],compared:false};
    data.positions["chapter15-store"]={x:-4.6,z:9.0,yaw:Math.PI,viewYaw:0};
    localStorage.setItem("neonboy.universe.saves.v1",JSON.stringify(storage));
  });
  const resume=async(position)=>{
    if(position) await page.evaluate(pos=>{
      const storage=JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
      storage.slots.autosave.data.positions["chapter15-store"]={...pos,yaw:Math.PI,viewYaw:0};
      localStorage.setItem("neonboy.universe.saves.v1",JSON.stringify(storage));
    },position);
    await page.reload();
    await page.getByRole("button",{name:/comenzar/i}).click();
    await page.getByRole("button",{name:"Continuar",exact:true}).click();
    const chapter=page.getByRole("region",{name:/Cap.*15, El origen de la se.al/});
    await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:90000});
    return chapter;
  };
  const advance=async(dialogue,count)=>{
    for(let i=0;i<count;i++) await dialogue.getByRole("button",{name:/Siguiente|Continuar/}).click();
  };
  let chapter=await resume();
  await chapter.getByRole("button",{name:"DIARIO"}).click();
  let diary=chapter.getByRole("dialog",{name:/Diario del cap.*15/});
  await diary.getByRole("button",{name:"Comparar las tres evidencias"}).click();
  await advance(chapter.getByRole("dialog",{name:/Conversaci.*n con compare/}),3);
  await expect(diary).toContainText(/AUTOR DE LA MANIPULACI.N: NO CONFIRMADO/);
  await diary.getByRole("button",{name:"Cerrar"}).click();
  await expect(chapter.locator(".chapter15-cue")).toContainText("TITO",{timeout:20000});
  await chapter.locator(".chapter15-cue").click();
  await advance(chapter.getByRole("dialog",{name:/titoClear/}),8);
  chapter=await resume({x:1.25,z:3.2});
  await expect(chapter.locator(".chapter15-cue")).toContainText("ROXY",{timeout:20000});
  await chapter.locator(".chapter15-cue").click();
  await advance(chapter.getByRole("dialog",{name:/roxyClear/}),8);
  await chapter.getByRole("button",{name:"DIARIO"}).click();
  diary=chapter.getByRole("dialog",{name:/Diario del cap.*15/});
  await diary.getByRole("button",{name:/Examinar la inscripci.n/}).click();
  await advance(chapter.getByRole("dialog",{name:/tapeProof/}),3);
  await expect(diary).toContainText("REFERENCIA: RULO");
  await diary.getByRole("button",{name:"Cerrar"}).click();
  chapter=await resume({x:6.65,z:0.55});
  await expect(chapter.locator(".chapter15-cue")).toContainText("RULO",{timeout:20000});
  await chapter.locator(".chapter15-cue").click();
  const ruloClips = ["idle", "talk", "reveal", "speech", "invoke", "walk"];
  await expect.poll(async()=>(await chapter.locator("canvas").getAttribute("data-chapter15-rulo-clips")).split(","),{timeout:30000})
    .toEqual(expect.arrayContaining(ruloClips));
  await advance(chapter.getByRole("dialog",{name:/ruloConfront/}),1);
  await expect.poll(async()=>chapter.locator("canvas").getAttribute("data-chapter15-rulo-playing")).toBe("rulo-ch15-talk");
  await advance(chapter.getByRole("dialog",{name:/ruloConfront/}),5);
  await expect(chapter.getByRole("dialog",{name:/ruloReveal/})).toBeVisible();
  await expect.poll(async()=>chapter.locator("canvas").getAttribute("data-chapter15-rulo-playing")).toBe("rulo-ch15-reveal");
  await expect.poll(async()=>JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals")).finaleTension,{timeout:10000}).toBeGreaterThan(.05);
  await advance(chapter.getByRole("dialog",{name:/ruloReveal/}),1);
  await expect.poll(async()=>chapter.locator("canvas").getAttribute("data-chapter15-rulo-playing")).toBe("rulo-ch15-speech");
  await advance(chapter.getByRole("dialog",{name:/ruloReveal/}),20);
  await advance(chapter.getByRole("dialog",{name:/ruloReactions/}),7);
  chapter=await resume({x:-8.5,z:8.0});
  await expect(chapter.locator(".chapter15-cue")).toContainText(/rockola|Rockola/i,{timeout:20000});
  await chapter.locator(".chapter15-cue").click();
  await expect(chapter.getByRole("dialog",{name:/ruloFarewell/})).toBeVisible();
  await expect.poll(async()=>chapter.locator("canvas").getAttribute("data-chapter15-rulo-playing")).toBe("rulo-ch15-invoke");
  const beforeGesture=await page.evaluate(()=>JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter15Progress);
  expect(beforeGesture.portalInvoking).toBe(true);
  expect(beforeGesture.portalOpen).toBe(false);
  await expect.poll(async()=>JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals")).portal).toBe(true);
  await expect.poll(async()=>JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals")).portalOpening,{timeout:10000}).toBeGreaterThan(.35);
  await page.screenshot({path:info.outputPath("chapter15-last-door.png")});
  await advance(chapter.getByRole("dialog",{name:/ruloFarewell/}),6);
  await expect.poll(async()=>chapter.locator("canvas").getAttribute("data-chapter15-rulo-playing")).toBe("rulo-ch15-walk");
  await expect(chapter.getByRole("dialog",{name:/ruloFinal/})).toBeVisible({timeout:30000});
  await expect.poll(async()=>JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals")).ruloVisible).toBe(false);
  await advance(chapter.getByRole("dialog",{name:/ruloFinal/}),8);
  await expect(chapter.getByRole("dialog",{name:/Cap.*15 completado/})).toContainText(/CAP.TULO 16/);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data);
  expect(saved.chapter15Progress.completed).toBe(true);
  expect(saved.chapter15Progress.ruloEscaped).toBe(true);
  expect(saved.chapter15Progress.chapter16Unlocked).toBe(true);
  await chapter.getByRole("button",{name:"Continuar explorando"}).click();
  await chapter.getByRole("button",{name:"MAPA"}).click();
  const map=page.getByRole("dialog",{name:"Mapa de NeonBoy Universe"});
  await map.getByRole("button",{name:/CAP.*16.*LA.*LTIMA FRECUENCIA/}).click();
  await expect(map).toContainText("DISPONIBLE");
  await expect(map).toContainText(/El Coraz.n de la Anomal.a/);
  await page.reload();
  await page.getByRole("button",{name:/comenzar/i}).click();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  chapter=page.getByRole("region",{name:/Cap.*15, El origen de la se.al/});
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:90000});
  await expect(chapter.getByLabel(/Objetivo del cap.*15/)).toContainText(/completado/);
  await expect(chapter.getByRole("dialog",{name:/ruloFinal/})).toHaveCount(0);
  await expect.poll(async()=>JSON.parse(await chapter.locator("canvas").getAttribute("data-chapter15-visuals")).ruloVisible).toBe(false);
  await chapter.getByRole("button",{name:"DIARIO"}).click();
  await expect(chapter.getByRole("dialog",{name:/Diario del cap.*15/})).toContainText("Rulo abri\u00f3 deliberadamente");
  expect(errors).toEqual([]);
});

test("chapter 15 finale subtitles stay above Android touch controls after restoring a save", async ({browser}) => {
  test.setTimeout(180000);
  const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,
    userAgent:"Mozilla/5.0 (Linux; Android 12; Pixel 4a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"});
  const page=await context.newPage();
  const errors=[]; page.on("pageerror",e=>errors.push(e.message));
  await openCity(page,repaired,3);
  await page.evaluate(()=>{
    const storage=JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data=storage.slots.autosave.data;
    data.scene="chapter15-store";
    data.chapter15Progress={started:true,arrived:true,hugoConsulted:true,consoleExamined:true,noteRead:true,
      hiddenChannelSeen:true,mixSequence:["silence","pulse","hidden"],channelIsolated:true,tapeTaken:true,
      storeEntered:true,storeArrivalSeen:true,evidence:["tito","roxy","rulo"],talked:["tito","roxy","rulo"],
      compared:true,titoCleared:true,roxyCleared:true,tapeProofSeen:true,ruloConfronted:true,
      revelationStarted:true,revelationFinished:true,portalOpen:true,ruloDeparture:true,ruloEscaped:true};
    data.positions["chapter15-store"]={x:-8.5,z:8.0,yaw:Math.PI,viewYaw:0};
    localStorage.setItem("neonboy.universe.saves.v1",JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button",{name:/comenzar/i}).click();
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  const chapter=page.getByRole("region",{name:/Cap.*15, El origen de la se.al/});
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:90000});
  const subtitle=chapter.getByRole("dialog",{name:/ruloFinal/});
  await expect(subtitle).toBeVisible();
  const box=await subtitle.boundingBox();
  const controls=await chapter.locator(".record-store-mobile-actions").boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x+box.width).toBeLessThanOrEqual(844);
  expect(box.y+box.height).toBeLessThan(controls.y);
  await subtitle.getByRole("button",{name:"Siguiente"}).click();
  await expect(subtitle).toContainText(/ROXY/);
  expect(errors).toEqual([]);
  await context.close();
});

test("NeonBoy can walk out when a restored save overlaps Roxy", async ({ page }) => {
  test.setTimeout(120000);
  await openCity(page, repaired, 3);
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data = storage.slots.autosave.data;
    data.scene = "chapter15-store";
    data.chapter15Progress = {
      started: true, arrived: true, hugoConsulted: true, consoleExamined: true,
      noteRead: true, hiddenChannelSeen: true,
      mixSequence: ["silence", "pulse", "hidden"], channelIsolated: true,
      tapeTaken: true, storeEntered: true, storeArrivalSeen: true,
      evidence: ["tito"], talked: ["tito"], compared: false
    };
    data.positions["chapter15-store"] = { x: 1.25, z: 3.2, yaw: Math.PI, viewYaw: 0 };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  const chapter = page.getByRole("region", { name: /Cap.*15, El origen de la se.al/ });
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 90000 });
  await expect(chapter).toContainText(/DISQUER.A DE TITO/);
  await page.keyboard.down("a");
  await page.waitForTimeout(650);
  await page.keyboard.up("a");
  await expect.poll(async () => {
    const save = await page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data);
    return save.positions["chapter15-store"].x;
  }, { timeout: 18000, intervals: [500, 1000] }).toBeLessThan(0.7);
});

test("skipping Rulo's portal gesture still saves an open portal and his escape", async ({ page }) => {
  test.setTimeout(150000);
  await openCity(page, repaired, 3);
  await page.evaluate(() => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data = storage.slots.autosave.data;
    data.scene = "chapter15-store";
    data.chapter15Progress = {
      started: true, arrived: true, hugoConsulted: true, consoleExamined: true,
      noteRead: true, hiddenChannelSeen: true, mixSequence: ["silence", "pulse", "hidden"],
      channelIsolated: true, tapeTaken: true, storeEntered: true, storeArrivalSeen: true,
      evidence: ["tito", "roxy", "rulo"], talked: ["tito", "roxy", "rulo"],
      compared: true, titoCleared: true, roxyCleared: true, tapeProofSeen: true,
      ruloConfronted: true, revelationStarted: true, revelationFinished: true
    };
    data.positions["chapter15-store"] = { x: -8.5, z: 8, yaw: Math.PI, viewYaw: 0 };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  });
  await page.reload();
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  const chapter = page.getByRole("region", { name: /Cap.*15, El origen de la se.al/ });
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 90000 });
  await expect(chapter.locator(".chapter15-cue")).toContainText(/rockola/i, { timeout: 20000 });
  await chapter.locator(".chapter15-cue").click();
  const farewell = chapter.getByRole("dialog", { name: /ruloFarewell/ });
  await expect(farewell.getByRole("button", { name: /Omitir animaci/ })).toBeVisible();
  await farewell.getByRole("button", { name: /Omitir animaci/ }).click();
  await expect.poll(async () => page.evaluate(() =>
    JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter15Progress.portalOpen
  )).toBe(true);
  for (let i = 0; i < 6; i++) await farewell.getByRole("button", { name: /Siguiente|Continuar/ }).click();
  await expect(chapter.getByRole("dialog", { name: /ruloFinal/ })).toBeVisible({ timeout: 30000 });
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data);
  expect(save.chapter15Progress.ruloEscaped).toBe(true);
});


async function openDiaryCheckpoint(page, extra = {}) {
  await openCity(page, repaired, 3);
  await page.evaluate(extra => {
    const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
    const data = storage.slots.autosave.data;
    data.scene = "chapter15-store";
    data.chapter15Progress = { started:true, arrived:true, hugoConsulted:true, consoleExamined:true, noteRead:true,
      hiddenChannelSeen:true, mixSequence:["silence","pulse","hidden"], channelIsolated:true, tapeTaken:true,
      storeEntered:true, storeArrivalSeen:true, evidence:["tito","roxy","rulo"], talked:["tito","roxy","rulo"], ...extra };
    data.positions["chapter15-store"] = {x:-8.5,z:8,yaw:Math.PI,viewYaw:0};
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  }, extra);
  await page.reload();
  await page.getByRole("button", {name:/comenzar/i}).click();
  await page.getByRole("button", {name:"Continuar",exact:true}).click();
  const chapter = page.locator(".neon-chapter15");
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:90000});
  return chapter;
}

test("diary guidance highlights the next action, focuses the camera once and survives a saved revisit", async ({page}, info) => {
  test.setTimeout(180000);
  const errors=[]; page.on("pageerror", e => errors.push(e.message));
  const chapter = await openDiaryCheckpoint(page);
  const guide = chapter.getByRole("complementary", {name:"Ayuda del Diario"});
  const diary = chapter.getByRole("dialog", {name:/Diario del cap/});
  await expect(guide).toBeVisible();
  await expect(chapter.getByRole("button", {name:"DIARIO",exact:true})).toHaveClass(/needs-attention/);
  await expect(chapter.locator("canvas")).toHaveAttribute("data-chapter15-diary-camera", "focus");
  await expect(chapter.locator("canvas")).toHaveAttribute("data-chapter15-diary-camera", "idle", {timeout:10000});
  await page.screenshot({path:info.outputPath("diary-guide-desktop.png")});
  await guide.getByRole("button", {name:"Abrir diario",exact:true}).click();
  await expect(diary.getByRole("button", {name:"Comparar las tres evidencias"})).toBeInViewport();
  await page.keyboard.press("j"); await expect(diary).not.toBeVisible();
  await expect(guide).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter15Progress);
  expect(saved.diaryHintsSeen).toEqual(["compare"]); expect(saved.compared).toBe(false);
  await page.reload();
  await page.getByRole("button", {name:/comenzar/i}).click();
  await page.getByRole("button", {name:"Continuar",exact:true}).click();
  await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:90000});
  await page.waitForTimeout(1400);
  await expect(guide).toHaveCount(0);
  await chapter.getByRole("button", {name:"Comparar las evidencias",exact:true}).click();
  await diary.getByRole("button", {name:"Comparar las tres evidencias"}).click();
  const comparison = chapter.getByRole("dialog", {name:"Conversaci\u00f3n con compare"});
  while(await comparison.count()) await comparison.getByRole("button", {name:/Siguiente|Continuar/}).click();
  await diary.getByRole("button", {name:"Cerrar",exact:true}).click();
  await expect(chapter.getByRole("button", {name:"DIARIO",exact:true})).not.toHaveClass(/needs-attention/);
  expect(errors).toEqual([]);
});

test("diary guidance and notices remain clear of Android controls with reduced motion", async ({browser}, info) => {
  test.setTimeout(180000);
  const context = await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const page=await context.newPage(); const errors=[]; page.on("pageerror", e => errors.push(e.message));
  const chapter=await openDiaryCheckpoint(page,{compared:true,titoCleared:true,roxyCleared:true});
  const guide=chapter.getByRole("complementary",{name:"Ayuda del Diario"});
  await expect(guide).toBeVisible();
  await expect(guide).toContainText("inscripci\u00f3n de la cinta");
  await expect(chapter.locator("canvas")).toHaveAttribute("data-chapter15-diary-camera","idle");
  const overlap=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
  for(const viewport of [{width:844,height:390},{width:390,height:844}]) {
    await page.setViewportSize(viewport);
    const bounds=await guide.boundingBox();
    expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.x+bounds.width).toBeLessThanOrEqual(viewport.width);
    expect(bounds.y+bounds.height).toBeLessThanOrEqual(viewport.height);
    for(const selector of [".record-store-mobile-move",".record-store-mobile-actions",".chapter15-actions"]) {
      const box=await chapter.locator(selector).boundingBox();
      expect(overlap(bounds,box),selector).toBe(false);
    }
    const pause=await page.locator(".universe-pause-trigger").boundingBox();
    for (const action of await chapter.locator(".chapter15-actions button").all()) {
      expect(overlap(pause,await action.boundingBox())).toBe(false);
      const box=await action.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x+box.width).toBeLessThanOrEqual(viewport.width);
      await expect(action).toBeVisible();
    }
    await page.screenshot({path:info.outputPath(`diary-guide-android-${viewport.width}.png`)});
  }
  await guide.getByRole("button",{name:"Cerrar ayuda del Diario"}).click();
  await expect(chapter.locator(".chapter15-cue")).toContainText(/rockola/i);
  await chapter.locator(".chapter15-cue").click();
  const notice=chapter.getByRole("complementary",{name:"Registro de investigaci\u00f3n"});
  await expect(notice).toBeVisible();
  for(const viewport of [{width:390,height:844},{width:844,height:390}]) {
    await page.setViewportSize(viewport);
    const bounds=await notice.boundingBox();
    for(const selector of [".record-store-mobile-move",".record-store-mobile-actions",".chapter15-vision"])
      expect(overlap(bounds,await chapter.locator(selector).boundingBox()),selector).toBe(false);
    await page.screenshot({path:info.outputPath(`notice-android-${viewport.width}.png`)});
  }
  await notice.getByRole("button",{name:"Cerrar aviso"}).click();
  await chapter.getByRole("button",{name:"DIARIO",exact:true}).click();
  await expect(chapter.getByRole("button",{name:"Examinar la inscripci\u00f3n de la cinta"})).toBeInViewport();
  expect(errors).toEqual([]); await context.close();
});
