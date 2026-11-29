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

const overlaps = (a,b) => a.x < b.x+b.width && b.x < a.x+a.width && a.y < b.y+b.height && b.y < a.y+a.height;
test("shared tools remain readable and pause once across the city, studio and record stores", async ({ page }, info) => {
  test.setTimeout(180000);
  const errors = []; page.on("pageerror", error => errors.push(error.message));
  await openCity(page, repaired);
  for (const scene of ["buenos-aires-2049", "chapter15-store", "studio", "store"]) {
    if (scene !== "buenos-aires-2049") {
      await page.evaluate(scene => {
        const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
        const data = storage.slots.autosave.data; data.scene = scene;
        data.chapter15Progress = { started:true, arrived:true, hugoConsulted:true, consoleExamined:true, noteRead:true,
          hiddenChannelSeen:true, mixSequence:["silence","pulse","hidden"], channelIsolated:true, tapeTaken:true,
          storeEntered:true, evidence:["tito","roxy","rulo"], talked:["tito","roxy","rulo"] };
        localStorage.setItem("neonboy.universe.saves.v1",JSON.stringify(storage));
      },scene);
      await page.reload();
      await page.getByRole("button",{name:/comenzar/i}).click();
      await page.getByRole("button",{name:"Continuar",exact:true}).click();
    }
    const toolbar = page.locator(".game-toolbar");
    await expect(toolbar).toHaveCount(1);
    await expect(page.getByRole("button",{name:"Pausar juego"})).toHaveCount(1);
    for (const viewport of [{width:1440,height:900},{width:844,height:390},{width:390,height:844}]) {
      await page.setViewportSize(viewport);
      const buttons = await toolbar.locator("button:visible").all();
      const bounds = await Promise.all(buttons.map(button => button.boundingBox()));
      for (const box of bounds) {
        expect(box.x).toBeGreaterThanOrEqual(0); expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.x+box.width).toBeLessThanOrEqual(viewport.width);
        expect(box.y+box.height).toBeLessThanOrEqual(viewport.height);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
      for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++)expect(overlaps(bounds[i],bounds[j])).toBe(false);
      const radius = await buttons[0].evaluate(button => getComputedStyle(button).borderRadius);
      expect(radius).toBe("10px");
      await page.screenshot({path:info.outputPath(`tools-${scene}-${viewport.width}.png`)});
    }
    await page.getByRole("button",{name:"Pausar juego"}).click();
    await expect(page.locator(".universe-overlay")).toBeVisible();
    await page.getByRole("button",{name:/Continuar/}).click();
    await page.setViewportSize({width:1440,height:900});
  }
  expect(errors).toEqual([]);
});
