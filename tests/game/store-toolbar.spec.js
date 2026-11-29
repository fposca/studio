import { test, expect } from "@playwright/test";

test("Chapter 1 tools share the header and do not overlap the mission", async ({ page }, info) => {
  test.setTimeout(120000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    const data = { scene: "store", credits: 0, masterTape: { phase: "tape", reviewed: [], studioTokens: 0 } };
    localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify({ version: 1,
      slots: { autosave: { savedAt: Date.now(), data } } }));
  });
  await page.goto("/discografia/");
  await page.getByRole("button", { name: /comenzar/i }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  const shop = page.getByRole("region", { name: "Tienda de discos Neonboy" });
  await expect(shop.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 60000 });
  await expect(shop.locator(".record-store-3d canvas")).toHaveAttribute(
    "data-store-npc-models", /(?:^|,)rulo,roxy,freddy,jason(?:,|$)/, { timeout: 90000 });
  const header = shop.locator(".record-store-header");
  const tools = shop.getByRole("navigation", { name: "Herramientas del juego" });
  await expect(header.locator(".record-store-arcade-hud")).toHaveCount(1);
  await expect(header.getByRole("button", { name: /Ir a Juego|Volver al juego/i })).toHaveCount(0);
  await expect(tools).toContainText("0/10 monedas");
  await expect(tools.getByRole("button", { name: "Pausar juego" })).toBeVisible();
  const mission = shop.getByLabel("Misión El máster perdido");
  await expect(mission).toBeVisible();
  for (const [width, height] of [[1919,900],[844,390],[390,844]]) {
    await page.setViewportSize({ width, height });
    const bar = await tools.boundingBox(), heading = await header.boundingBox(), goal = await mission.boundingBox();
    expect(bar).not.toBeNull(); expect(heading).not.toBeNull(); expect(goal).not.toBeNull();
    expect(bar.y).toBeGreaterThanOrEqual(heading.y);
    expect(bar.y + bar.height).toBeLessThanOrEqual(heading.y + heading.height + 2);
    expect(bar.x).toBeGreaterThanOrEqual(0);
    expect(bar.x + bar.width).toBeLessThanOrEqual(width + 2);
    expect(bar.y + bar.height).toBeLessThan(goal.y);
    expect(goal.height).toBeGreaterThan(60);
    expect(goal.y + goal.height).toBeLessThanOrEqual(height + 2);
    await page.screenshot({ path: info.outputPath(`chapter1-toolbar-${width}.png`) });
  }
  await shop.getByRole("button", { name: "MAPA" }).click();
  await expect(page.getByRole("dialog", { name: "Mapa de NeonBoy Universe" })).toBeVisible();
  expect(errors).toEqual([]);
});
