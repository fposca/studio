export const CHAPTER16_PATTERN = Object.freeze(["onda", "surco", "pulso"]);
export const CHAPTER16_MAX_HEALTH = 10;
export const CHAPTER16_INITIAL = Object.freeze({
  started: false, introSeen: false, visionActive: false, pathSeen: false,
  pathCrossed: false, tapeTaken: false, chamberReached: false,
  patternInput: [], patternKnown: false, arenaUnlocked: false,
  bossIntroduced: false, bossHealth: CHAPTER16_MAX_HEALTH,
  shieldBroken: false, anomalyAwake: false, finalInput: [],
  finalReady: false, coreHit: false, defeated: false,
  transmissionInterrupted: false, completed: false, epilogueUnlocked: false,
  epilogueSeen: false, epilogueTalked: [], farewellSeen: false, songPlayed: false, creditsAvailable: false,
});

export function normalizeChapter16Progress(value, chapter15Completed = false) {
  const v = value && typeof value === "object" ? value : {};
  const started = chapter15Completed && Boolean(v.started);
  const pathSeen = started && Boolean(v.pathSeen);
  const pathCrossed = pathSeen && Boolean(v.pathCrossed);
  const tapeTaken = pathCrossed && Boolean(v.tapeTaken);
  const chamberReached = tapeTaken && Boolean(v.chamberReached);
  const patternKnown = chamberReached && Boolean(v.patternKnown);
  const arenaUnlocked = patternKnown && Boolean(v.arenaUnlocked);
  const bossIntroduced = arenaUnlocked && Boolean(v.bossIntroduced);
  const bossHealth = bossIntroduced ? Math.max(3, Math.min(CHAPTER16_MAX_HEALTH, Number.isInteger(v.bossHealth) ? v.bossHealth : CHAPTER16_MAX_HEALTH)) : CHAPTER16_MAX_HEALTH;
  const shieldBroken = bossIntroduced && Boolean(v.shieldBroken);
  const anomalyAwake = shieldBroken && bossHealth <= 3 && Boolean(v.anomalyAwake);
  const finalReady = anomalyAwake && Boolean(v.finalReady);
  const coreHit = finalReady && Boolean(v.coreHit);
  const defeated = coreHit && Boolean(v.defeated);
  const completed = defeated && Boolean(v.completed);
  return {
    started, introSeen: started && Boolean(v.introSeen), visionActive: started && Boolean(v.visionActive),
    pathSeen, pathCrossed, tapeTaken, chamberReached,
    patternInput: patternKnown ? [...CHAPTER16_PATTERN] : Array.isArray(v.patternInput) ? v.patternInput.filter((id, index) => id === CHAPTER16_PATTERN[index]).slice(0, 2) : [],
    patternKnown, arenaUnlocked, bossIntroduced, bossHealth, shieldBroken, anomalyAwake,
    finalInput: finalReady ? [...CHAPTER16_PATTERN] : Array.isArray(v.finalInput) ? v.finalInput.filter((id, index) => id === CHAPTER16_PATTERN[index]).slice(0, 2) : [],
    finalReady, coreHit, defeated, transmissionInterrupted: defeated && Boolean(v.transmissionInterrupted),
    completed, epilogueUnlocked: completed,
    epilogueSeen: completed && Boolean(v.epilogueSeen),
    epilogueTalked: completed && Array.isArray(v.epilogueTalked) ? [...new Set(v.epilogueTalked.filter(id => ["tito", "roxy", "hugo"].includes(id)))] : [],
    farewellSeen: completed && Boolean(v.farewellSeen),
    songPlayed: completed && Boolean(v.songPlayed), creditsAvailable: completed && Boolean(v.songPlayed),
  };
}

export function advanceChapter16(value, event, chapter15Completed = false) {
  const p = normalizeChapter16Progress(value, chapter15Completed);
  if (event === "start" && chapter15Completed) return { ...p, started: true };
  if (!p.started) return p;
  if (event === "intro-seen") return { ...p, introSeen: true };
  if (event === "vision-toggle") return { ...p, visionActive: !p.visionActive };
  if (event === "path-see" && p.visionActive) return { ...p, pathSeen: true };
  if (event === "path-cross" && p.pathSeen) return { ...p, pathCrossed: true };
  if (event === "tape-take" && p.pathCrossed) return { ...p, tapeTaken: true };
  if (event === "chamber-enter" && p.tapeTaken) return { ...p, chamberReached: true };
  if (event.startsWith("pattern:") && p.chamberReached && !p.patternKnown) {
    const id = event.slice(8);
    const next = id === CHAPTER16_PATTERN[p.patternInput.length] ? [...p.patternInput, id] : [];
    return { ...p, patternInput: next, patternKnown: next.length === 3, arenaUnlocked: next.length === 3 };
  }
  if (event === "boss-intro" && p.arenaUnlocked) return { ...p, bossIntroduced: true };
  if (event === "retry" && p.bossIntroduced && !p.defeated) return { ...p, bossHealth: CHAPTER16_MAX_HEALTH, shieldBroken: false, anomalyAwake: false, finalInput: [], finalReady: false, coreHit: false };
  if (event === "retry-final" && p.anomalyAwake && !p.defeated) return { ...p, finalInput: [], finalReady: false };
  if (event === "orb-rulo" && p.bossIntroduced && !p.anomalyAwake && (p.bossHealth > 6 || p.shieldBroken)) {
    const bossHealth = Math.max(3, p.bossHealth - 1);
    return { ...p, bossHealth, anomalyAwake: p.shieldBroken && bossHealth <= 3 };
  }
  if (event === "shield-break" && p.bossHealth <= 6 && !p.shieldBroken && p.visionActive) return { ...p, shieldBroken: true };
  if (event.startsWith("final:") && p.anomalyAwake && !p.finalReady) {
    const id = event.slice(6);
    const next = id === CHAPTER16_PATTERN[p.finalInput.length] ? [...p.finalInput, id] : [];
    return { ...p, finalInput: next, finalReady: next.length === 3 };
  }
  if (event === "core-hit" && p.finalReady) return { ...p, coreHit: true, defeated: true, transmissionInterrupted: true };
  if (event === "complete" && p.defeated) return { ...p, completed: true, epilogueUnlocked: true };
  if (event === "epilogue-enter" && p.completed) return { ...p, epilogueSeen: true };
  if (event.startsWith("epilogue-talk:") && p.epilogueSeen) {
    const id = event.slice(14);
    return ["tito", "roxy", "hugo"].includes(id) ? { ...p, epilogueTalked: [...new Set([...p.epilogueTalked, id])] } : p;
  }
  if (event === "epilogue-farewell" && p.epilogueTalked.length === 3) return { ...p, farewellSeen: true };
  if (event === "epilogue-song" && p.farewellSeen) return { ...p, songPlayed: true, creditsAvailable: true };
  return p;
}

export function chapter16Objective(p) {
  if (!p.pathSeen) return "Activá Visión de Frecuencia y descubrí el camino verdadero.";
  if (!p.pathCrossed) return "Seguí la ruta sólida que marca la visión.";
  if (!p.tapeTaken) return "Recuperá la cinta original entre los restos de la consola.";
  if (!p.chamberReached) return "Llevá la cinta a la Cámara de la Resonancia.";
  if (!p.patternKnown) return "Reproducí el patrón: onda, surco y pulso.";
  if (!p.bossIntroduced) return "Entrá en la arena y enfrentá a Rulo.";
  if (!p.shieldBroken && p.bossHealth <= 6) return "Activá Visión de Frecuencia y lanzá el orbe al resonador durante la onda.";
  if (!p.anomalyAwake) return "Esquivá las ondas y atacá a Rulo con el Orbe Neon.";
  if (!p.finalReady) return "Repetí la resonancia original en los tres pulsadores de la arena.";
  if (!p.coreHit) return "Lanzá el Orbe Neon al núcleo vulnerable.";
  if (!p.completed) return "Escuchá a Rulo y cerrá la transmisión.";
  return "Transmisión interrumpida. La puerta de regreso a 1999 está lista.";
}
