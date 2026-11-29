# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: chapter15.spec.js >> diary guidance and notices remain clear of Android controls with reduced motion
- Location: tests\game\chapter15.spec.js:626:1

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: false
Received: true
```

# Page snapshot

```yaml
- generic [ref=f1e3]:
  - region "Capítulo 15, El origen de la señal" [ref=f1e4]:
    - generic [ref=f1e5]:
      - generic "Disquería 3D recorrible de Neonboy" [ref=f1e6]
      - generic "Moverse por la disquería" [ref=f1e7]:
        - button "Mover ↑" [ref=f1e8] [cursor=pointer]: ↑
        - button "Mover ←" [ref=f1e9] [cursor=pointer]: ←
        - button "Mover ↓" [ref=f1e10] [cursor=pointer]: ↓
        - button "Mover →" [ref=f1e11] [cursor=pointer]: →
      - generic "Acciones en la disquería" [ref=f1e12]:
        - button "Cambiar vista" [ref=f1e13] [cursor=pointer]: 1ª persona
        - button "Saltar" [ref=f1e14] [cursor=pointer]
        - button "Interactuar" [ref=f1e15] [cursor=pointer]: E · Usar
    - generic:
      - generic:
        - text: NEONBOY UNIVERSE / CAPÍTULO 15
        - heading "EL ORIGEN DE LA SEÑAL" [level=2]
      - navigation "Herramientas de exploración" [ref=f1e16]:
        - button "INVENTARIO" [ref=f1e17] [cursor=pointer]:
          - generic [ref=f1e22]:
            - strong [ref=f1e23]: Inventario
            - generic [ref=f1e24]: Tu equipo
        - button "DIARIO" [ref=f1e25] [cursor=pointer]:
          - generic [ref=f1e28]:
            - strong [ref=f1e29]: Diario
            - generic [ref=f1e31]: Nueva prueba
        - button "MAPA" [ref=f1e32] [cursor=pointer]:
          - generic [ref=f1e37]:
            - strong [ref=f1e38]: Mapa
            - generic [ref=f1e39]: El universo
    - region "Objetivo del capítulo 15" [ref=f1e40]:
      - generic [ref=f1e48]:
        - generic [ref=f1e49]: INVESTIGACIÓN EN CURSO
        - strong [ref=f1e50]: El origen de la señal
      - paragraph [ref=f1e51]: Volvé a examinar la cinta alterada en el Diario.
      - generic [ref=f1e52]:
        - generic [ref=f1e53]: 3/3 EVIDENCIAS
        - generic [ref=f1e54]: 3/3 CONVERSACIONES
      - button "Examinar la cinta" [ref=f1e59] [cursor=pointer]
    - complementary "Ayuda del Diario" [ref=f1e65]:
      - generic [aria-hidden] [ref=f1e66]: TU DIARIO ESTÁ ARRIBA
      - button "Cerrar ayuda del Diario" [ref=f1e72] [cursor=pointer]
      - status [ref=f1e76]:
        - generic [ref=f1e77]: NEONBOY / UNA IDEA
        - heading "Hay algo más en la cinta" [level=3] [ref=f1e79]
        - paragraph [ref=f1e80]: "“Los testimonios están en mi diario. Voy a revisar la inscripción de la cinta: todavía falta una pieza.”"
        - paragraph [ref=f1e81]: Abrí el Diario y examiná la inscripción de la cinta.
      - button "Abrir diario" [ref=f1e82] [cursor=pointer]
    - generic:
      - generic: BUENOS AIRES · 1999
      - generic: TERCERA PERSONA
      - generic: SEÑAL ALTERADA
  - button "Pausar juego" [ref=f1e88] [cursor=pointer]: PAUSA
```

# Test source

```ts
  547 |       evidence: ["tito", "roxy", "rulo"], talked: ["tito", "roxy", "rulo"],
  548 |       compared: true, titoCleared: true, roxyCleared: true, tapeProofSeen: true,
  549 |       ruloConfronted: true, revelationStarted: true, revelationFinished: true
  550 |     };
  551 |     data.positions["chapter15-store"] = { x: -8.5, z: 8, yaw: Math.PI, viewYaw: 0 };
  552 |     localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  553 |   });
  554 |   await page.reload();
  555 |   await page.getByRole("button", { name: /comenzar/i }).click();
  556 |   await page.getByRole("button", { name: "Continuar", exact: true }).click();
  557 |   const chapter = page.getByRole("region", { name: /Cap.*15, El origen de la se.al/ });
  558 |   await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready", "true", { timeout: 90000 });
  559 |   await expect(chapter.locator(".chapter15-cue")).toContainText(/rockola/i, { timeout: 20000 });
  560 |   await chapter.locator(".chapter15-cue").click();
  561 |   const farewell = chapter.getByRole("dialog", { name: /ruloFarewell/ });
  562 |   await expect(farewell.getByRole("button", { name: /Omitir animaci/ })).toBeVisible();
  563 |   await farewell.getByRole("button", { name: /Omitir animaci/ }).click();
  564 |   await expect.poll(async () => page.evaluate(() =>
  565 |     JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter15Progress.portalOpen
  566 |   )).toBe(true);
  567 |   for (let i = 0; i < 6; i++) await farewell.getByRole("button", { name: /Siguiente|Continuar/ }).click();
  568 |   await expect(chapter.getByRole("dialog", { name: /ruloFinal/ })).toBeVisible({ timeout: 30000 });
  569 |   const save = await page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data);
  570 |   expect(save.chapter15Progress.ruloEscaped).toBe(true);
  571 | });
  572 | 
  573 | 
  574 | async function openDiaryCheckpoint(page, extra = {}) {
  575 |   await openCity(page, repaired, 3);
  576 |   await page.evaluate(extra => {
  577 |     const storage = JSON.parse(localStorage.getItem("neonboy.universe.saves.v1"));
  578 |     const data = storage.slots.autosave.data;
  579 |     data.scene = "chapter15-store";
  580 |     data.chapter15Progress = { started:true, arrived:true, hugoConsulted:true, consoleExamined:true, noteRead:true,
  581 |       hiddenChannelSeen:true, mixSequence:["silence","pulse","hidden"], channelIsolated:true, tapeTaken:true,
  582 |       storeEntered:true, storeArrivalSeen:true, evidence:["tito","roxy","rulo"], talked:["tito","roxy","rulo"], ...extra };
  583 |     data.positions["chapter15-store"] = {x:-8.9,z:10.9,yaw:Math.PI,viewYaw:0};
  584 |     localStorage.setItem("neonboy.universe.saves.v1", JSON.stringify(storage));
  585 |   }, extra);
  586 |   await page.reload();
  587 |   await page.getByRole("button", {name:/comenzar/i}).click();
  588 |   await page.getByRole("button", {name:"Continuar",exact:true}).click();
  589 |   const chapter = page.locator(".neon-chapter15");
  590 |   await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:90000});
  591 |   return chapter;
  592 | }
  593 | 
  594 | test("diary guidance highlights the next action, focuses the camera once and survives a saved revisit", async ({page}, info) => {
  595 |   test.setTimeout(180000);
  596 |   const errors=[]; page.on("pageerror", e => errors.push(e.message));
  597 |   const chapter = await openDiaryCheckpoint(page);
  598 |   const guide = chapter.getByRole("complementary", {name:"Ayuda del Diario"});
  599 |   const diary = chapter.getByRole("dialog", {name:/Diario del cap/});
  600 |   await expect(guide).toBeVisible();
  601 |   await expect(chapter.getByRole("button", {name:"DIARIO",exact:true})).toHaveClass(/needs-attention/);
  602 |   await expect(chapter.locator("canvas")).toHaveAttribute("data-chapter15-diary-camera", "focus");
  603 |   await expect(chapter.locator("canvas")).toHaveAttribute("data-chapter15-diary-camera", "idle", {timeout:10000});
  604 |   await page.screenshot({path:info.outputPath("diary-guide-desktop.png")});
  605 |   await guide.getByRole("button", {name:"Abrir diario",exact:true}).click();
  606 |   await expect(diary.getByRole("button", {name:"Comparar las tres evidencias"})).toBeInViewport();
  607 |   await page.keyboard.press("j"); await expect(diary).not.toBeVisible();
  608 |   await expect(guide).toHaveCount(0);
  609 |   const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("neonboy.universe.saves.v1")).slots.autosave.data.chapter15Progress);
  610 |   expect(saved.diaryHintsSeen).toEqual(["compare"]); expect(saved.compared).toBe(false);
  611 |   await page.reload();
  612 |   await page.getByRole("button", {name:/comenzar/i}).click();
  613 |   await page.getByRole("button", {name:"Continuar",exact:true}).click();
  614 |   await expect(chapter.locator(".record-store-3d")).toHaveAttribute("data-ready","true",{timeout:90000});
  615 |   await page.waitForTimeout(1400);
  616 |   await expect(guide).toHaveCount(0);
  617 |   await chapter.getByRole("button", {name:"Comparar las evidencias",exact:true}).click();
  618 |   await diary.getByRole("button", {name:"Comparar las tres evidencias"}).click();
  619 |   const comparison = chapter.getByRole("dialog", {name:"Conversaci\u00f3n con compare"});
  620 |   while(await comparison.count()) await comparison.getByRole("button", {name:/Siguiente|Continuar/}).click();
  621 |   await diary.getByRole("button", {name:"Cerrar",exact:true}).click();
  622 |   await expect(chapter.getByRole("button", {name:"DIARIO",exact:true})).not.toHaveClass(/needs-attention/);
  623 |   expect(errors).toEqual([]);
  624 | });
  625 | 
  626 | test("diary guidance and notices remain clear of Android controls with reduced motion", async ({browser}, info) => {
  627 |   test.setTimeout(180000);
  628 |   const context = await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  629 |   const page=await context.newPage(); const errors=[]; page.on("pageerror", e => errors.push(e.message));
  630 |   const chapter=await openDiaryCheckpoint(page,{compared:true,titoCleared:true,roxyCleared:true});
  631 |   const guide=chapter.getByRole("complementary",{name:"Ayuda del Diario"});
  632 |   await expect(guide).toBeVisible();
  633 |   await expect(guide).toContainText("inscripci\u00f3n de la cinta");
  634 |   await expect(chapter.locator("canvas")).toHaveAttribute("data-chapter15-diary-camera","idle");
  635 |   const overlap=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
  636 |   for(const viewport of [{width:844,height:390},{width:390,height:844}]) {
  637 |     await page.setViewportSize(viewport);
  638 |     const bounds=await guide.boundingBox();
  639 |     expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.y).toBeGreaterThanOrEqual(0);
  640 |     expect(bounds.x+bounds.width).toBeLessThanOrEqual(viewport.width);
  641 |     expect(bounds.y+bounds.height).toBeLessThanOrEqual(viewport.height);
  642 |     for(const selector of [".record-store-mobile-move",".record-store-mobile-actions",".chapter15-actions"]) {
  643 |       const box=await chapter.locator(selector).boundingBox();
  644 |       expect(overlap(bounds,box),selector).toBe(false);
  645 |     }
  646 |     const pause=await page.locator(".universe-pause-trigger").boundingBox();
> 647 |     expect(overlap(pause,await chapter.locator(".chapter15-actions").boundingBox())).toBe(false);
      |                                                                                      ^ Error: expect(received).toBe(expected) // Object.is equality
  648 |     await page.screenshot({path:info.outputPath(`diary-guide-android-${viewport.width}.png`)});
  649 |   }
  650 |   await guide.getByRole("button",{name:"Cerrar ayuda del Diario"}).click();
  651 |   await chapter.locator(".chapter15-cue").click();
  652 |   const notice=chapter.getByRole("complementary",{name:"Registro de investigaci\u00f3n"});
  653 |   await expect(notice).toBeVisible();
  654 |   for(const viewport of [{width:390,height:844},{width:844,height:390}]) {
  655 |     await page.setViewportSize(viewport);
  656 |     const bounds=await notice.boundingBox();
  657 |     for(const selector of [".record-store-mobile-move",".record-store-mobile-actions"])
  658 |       expect(overlap(bounds,await chapter.locator(selector).boundingBox())).toBe(false);
  659 |     await page.screenshot({path:info.outputPath(`notice-android-${viewport.width}.png`)});
  660 |   }
  661 |   await notice.getByRole("button",{name:"Cerrar aviso"}).click();
  662 |   await chapter.getByRole("button",{name:"DIARIO",exact:true}).click();
  663 |   await expect(chapter.getByRole("button",{name:"Examinar la inscripci\u00f3n de la cinta"})).toBeVisible();
  664 |   expect(errors).toEqual([]); await context.close();
  665 | });
  666 | 
```