import { test, expect } from "@playwright/test";

const settingsKey = "neonboy.halloween.graphics.v1";
const overlaps = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

test("compact Android HUD keeps hints clear and closes saved FPS preference", async ({ page }) => {
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.addInitScript(() => {
    const key = "neonboy.halloween.graphics.v1";
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ mode: "low", showFps: true }));
    if (!localStorage.getItem("neonboy-halloween-save-v2")) localStorage.setItem("neonboy-halloween-save-v2", JSON.stringify({version:2,record:{slot:0,savedAt:Date.now(),progress:{guideSeen:["welcome"],hearts:3,ambientEnabled:false}}}));
  });
  await page.goto("./");
  await page.getByRole("button", { name: /^CONTINUAR/ }).click();
  await expect(page.locator(".halloween-objective")).toBeVisible({ timeout: 90000 });
  await expect(page.getByRole("button", { name: "Cerrar contador de FPS" })).toBeVisible({ timeout: 20000 });
  await expect(page.locator(".halloween-title h1")).toHaveText("Disquer\u00eda");
  for (const viewport of [{width:915,height:412},{width:867,height:388},{width:740,height:360},{width:640,height:320},{width:390,height:844},{width:1280,height:720}]) {
    await page.setViewportSize(viewport);
    await expect.poll(async () => {
      const header = await page.locator(".halloween-header").boundingBox();
      const objective = await page.locator(".halloween-objective").boundingBox();
      const status = await page.locator(".halloween-hud-status").boundingBox();
      const controls = await page.locator(".halloween-touch-controls").boundingBox();
      const marker = await page.locator(".halloween-guide-marker").boundingBox();
      const caption = await page.locator(".halloween-demon-subtitle").boundingBox();
      return objective.y >= header.y + header.height && !overlaps(objective,status) &&
        (!controls || !overlaps(objective,controls)) && (!marker || (!overlaps(objective,marker) && (!caption || !overlaps(caption,marker))));
    }).toBe(true);
    for (const button of await page.locator(".halloween-nav button").all()) {
      const b = await button.boundingBox();
      expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x+b.width).toBeLessThanOrEqual(viewport.width);
      expect(b.height).toBeGreaterThanOrEqual(44); expect(b.width).toBeGreaterThanOrEqual(44);
    }
    await page.screenshot({path:`tmp/halloween-hud-${viewport.width}.png`});
  }
  await page.setViewportSize({width:867,height:388});
  await page.getByRole("button",{name:"Cerrar contador de FPS"}).tap();
  await expect(page.locator(".halloween-perf-hud")).toHaveCount(0);
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).showFps,settingsKey)).toBe(false);
  await page.getByRole("button",{name:"Ajustes",exact:true}).tap();
  const dialog=page.getByRole("dialog",{name:"Ajustes"});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("checkbox")).not.toBeChecked();
  await expect(dialog.getByRole("button",{name:"ROCKOLA"})).toBeVisible();
  await dialog.getByRole("button",{name:/m.sica ambiental Freezer/}).tap();
  await expect(dialog.getByRole("button",{name:/Silenciar m.sica/})).toHaveAttribute("aria-pressed","true");
  await dialog.getByRole("button",{name:/DESTELLOS/}).tap();
  await expect(dialog.getByRole("button",{name:"DESTELLOS OFF"})).toHaveAttribute("aria-pressed","false");
  await page.screenshot({path:"tmp/halloween-hud-settings.png"});
  await dialog.getByRole("button",{name:"Cerrar",exact:true}).tap();
  await page.getByRole("button",{name:"PARTIDA",exact:true}).tap();
  await page.getByRole("button",{name:"GUARDAR AHORA"}).tap();
  await page.reload(); await page.getByRole("button",{name:/^CONTINUAR/}).click();
  await expect(page.locator(".halloween-objective")).toBeVisible({timeout:90000});
  await expect(page.locator(".halloween-perf-hud")).toHaveCount(0);
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).showFps,settingsKey)).toBe(false);
  expect(errors).toEqual([]);
});


test("a minimized clue stays folded until the next objective and actions stay below the scene", async ({page}) => {
  const errors=[]; page.on("pageerror", error=>errors.push(error.message));
  await page.addInitScript(()=>{
    localStorage.setItem("neonboy.halloween.graphics.v1",JSON.stringify({mode:"low",showFps:false}));
    localStorage.setItem("neonboy-halloween-save-v2",JSON.stringify({version:2,record:{slot:0,savedAt:Date.now(),progress:{guideSeen:["welcome"],ambientEnabled:false}}}));
  });
  await page.goto("./"); await page.getByRole("button",{name:/^CONTINUAR/}).click();
  const objective=page.locator(".halloween-objective");
  const prompt=page.locator(".halloween-prompt");
  await expect(objective).toHaveAttribute("data-step","key",{timeout:90000});
  for(const viewport of [{width:915,height:412},{width:867,height:388},{width:740,height:360},{width:640,height:320}]) {
    await page.setViewportSize(viewport);
    await expect(prompt).toHaveCount(1);
    await expect.poll(async()=>{
      const box=await prompt.boundingBox(),stick=await page.locator(".halloween-joystick").boundingBox(),actions=await page.locator(".halloween-touch-actions").boundingBox();
      return box.y>viewport.height*.8 && box.y+box.height<=viewport.height && !overlaps(box,stick) && !overlaps(box,actions);
    }).toBe(true);
  }
  await page.getByRole("button",{name:"Minimizar pista"}).tap();
  await expect(objective).toHaveAttribute("data-minimized","true");
  const compact=await objective.boundingBox();expect(compact.width).toBeLessThan(160);expect(compact.height).toBeGreaterThanOrEqual(44);
  await page.locator(".halloween-guide-nav").tap();await page.getByRole("button",{name:/Cerrar gu/}).tap();
  await expect(objective).toHaveAttribute("data-minimized","true");
  await page.getByRole("button",{name:"Mostrar pista actual"}).tap();
  await expect(objective).toHaveAttribute("data-minimized","false");
  await page.getByRole("button",{name:"Minimizar pista"}).tap();
  await page.screenshot({path:"tmp/halloween-hud-minimized-110.png"});
  await prompt.tap();
  await expect(page.locator(".halloween-chest-reveal")).toBeVisible();
  await page.getByRole("button",{name:"Volver al personaje"}).tap();
  await expect(objective).toHaveAttribute("data-step","chest");
  await expect(objective).toHaveAttribute("data-minimized","false");
  await expect(objective.locator("strong")).toContainText("cofre");
  await page.screenshot({path:"tmp/halloween-hud-new-clue-110.png"});
  expect(errors).toEqual([]);
});
