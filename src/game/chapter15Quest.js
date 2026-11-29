export const CHAPTER15_INITIAL = Object.freeze({
  started: false, arrived: false, hugoConsulted: false,
  consoleExamined: false, noteRead: false, visionActive: false,
  hiddenChannelSeen: false, mixSequence: [], channelIsolated: false,
  tapeTaken: false, storeEntered: false, storeArrivalSeen: false,
  evidence: [], talked: [], compared: false, confrontationUnlocked: false, diaryHintsSeen: [],
  titoCleared: false, roxyCleared: false, tapeProofSeen: false, ruloConfronted: false,
  revelationStarted: false, revelationFinished: false, portalInvoking: false, portalOpen: false,
  ruloDeparture: false, ruloEscaped: false, completed: false, chapter16Unlocked: false,
});

export const CHAPTER15_MIX_ORDER = ["silence", "pulse", "hidden"];
export const CHAPTER15_SUSPECTS = ["tito", "roxy", "rulo"];
export const CHAPTER15_EVIDENCE = {
  tito: { name: "Registro de ventas imposible", clue: "Un disco figura vendido antes de haber ingresado a la tienda." },
  roxy: { name: "Letra manuscrita alterada", clue: "Los símbolos de la letra coinciden con marcas de la Anomalía." },
  rulo: { name: "Referencia a una cinta desconocida", clue: "Rulo recuerda una frecuencia analógica que no aparece en el catálogo." },
};

export function normalizeChapter15Progress(value, chapter14Completed = false) {
  const v = value && typeof value === "object" ? value : {};
  const started = chapter14Completed && Boolean(v.started || v.arrived || v.hugoConsulted || v.tapeTaken);
  const arrived = started && Boolean(v.arrived);
  const hugoConsulted = arrived && Boolean(v.hugoConsulted);
  const consoleExamined = hugoConsulted && Boolean(v.consoleExamined);
  const noteRead = consoleExamined && Boolean(v.noteRead);
  const hiddenChannelSeen = noteRead && Boolean(v.hiddenChannelSeen);
  const candidateSequence = Array.isArray(v.mixSequence) ? v.mixSequence.slice(0, 3) : [];
  const mixSequence = hiddenChannelSeen && candidateSequence.every((id, index) => id === CHAPTER15_MIX_ORDER[index])
    ? candidateSequence : [];
  const channelIsolated = hiddenChannelSeen && mixSequence.length === 3 && Boolean(v.channelIsolated);
  const tapeTaken = channelIsolated && Boolean(v.tapeTaken);
  const storeEntered = tapeTaken && Boolean(v.storeEntered);
  const evidence = storeEntered && Array.isArray(v.evidence)
    ? CHAPTER15_SUSPECTS.filter(id => v.evidence.includes(id)) : [];
  const talked = storeEntered && Array.isArray(v.talked)
    ? CHAPTER15_SUSPECTS.filter(id => v.talked.includes(id)) : [];
  const compared = evidence.length === 3 && talked.length === 3 && Boolean(v.compared);
  const titoCleared = compared && Boolean(v.titoCleared);
  const roxyCleared = compared && Boolean(v.roxyCleared);
  const tapeProofSeen = titoCleared && roxyCleared && Boolean(v.tapeProofSeen);
  const ruloConfronted = tapeProofSeen && Boolean(v.ruloConfronted);
  const revelationStarted = ruloConfronted && Boolean(v.revelationStarted);
  const revelationFinished = revelationStarted && Boolean(v.revelationFinished);
  // Old saves already at the portal remain valid.
  const portalInvoking = revelationFinished && Boolean(v.portalInvoking || v.portalOpen);
  const portalOpen = portalInvoking && Boolean(v.portalOpen);
  const ruloDeparture = portalOpen && Boolean(v.ruloDeparture);
  const ruloEscaped = ruloDeparture && Boolean(v.ruloEscaped);
  const completed = ruloEscaped && Boolean(v.completed);
  return {
    started, arrived, hugoConsulted, consoleExamined, noteRead,
    visionActive: started && Boolean(v.visionActive), hiddenChannelSeen, mixSequence, channelIsolated,
    tapeTaken, storeEntered, storeArrivalSeen: storeEntered && Boolean(v.storeArrivalSeen),
    diaryHintsSeen: storeEntered && Array.isArray(v.diaryHintsSeen) ? ["compare", "tape"].filter(id => v.diaryHintsSeen.includes(id)) : [],
    evidence, talked, compared, confrontationUnlocked: compared && tapeProofSeen && !ruloConfronted,
    titoCleared, roxyCleared, tapeProofSeen, ruloConfronted, revelationStarted,
    revelationFinished, portalInvoking, portalOpen, ruloDeparture, ruloEscaped, completed,
    chapter16Unlocked: completed,
  };
}

export function advanceChapter15(progress, event, chapter14Completed = false) {
  const p = normalizeChapter15Progress(progress, chapter14Completed);
  if (event === "arrive" && chapter14Completed) return { ...p, started: true, arrived: true };
  if (!p.started) return p;
  if (event === "hugo-talk" && p.arrived) return { ...p, hugoConsulted: true };
  if (event === "vision-toggle" && p.arrived) return { ...p, visionActive: !p.visionActive };
  if (!p.hugoConsulted) return p;
  if (event === "console-examine") return { ...p, consoleExamined: true };
  if (event === "note-read" && p.consoleExamined) return { ...p, noteRead: true };
  if (event === "channel-see" && p.noteRead && p.visionActive) return { ...p, hiddenChannelSeen: true };
  if (event.startsWith("mix:")) {
    const id = event.slice(4);
    if (!p.consoleExamined || !p.noteRead || !p.hiddenChannelSeen || !p.visionActive || p.channelIsolated) return p;
    if (id !== CHAPTER15_MIX_ORDER[p.mixSequence.length]) return { ...p, mixSequence: [] };
    const mixSequence = [...p.mixSequence, id];
    return { ...p, mixSequence, channelIsolated: mixSequence.length === 3 };
  }
  if (event === "tape-take" && p.channelIsolated) return { ...p, tapeTaken: true };
  if (!p.tapeTaken) return p;
  if (event === "store-enter") return { ...p, storeEntered: true };
  if (event === "store-arrival-seen" && p.storeEntered) return { ...p, storeArrivalSeen: true };
  if (event.startsWith("diary-hint:")) {
    const id = event.slice(11);
    return p.storeEntered && chapter15DiaryTask(p)?.id === id && !p.diaryHintsSeen.includes(id)
      ? { ...p, diaryHintsSeen: [...p.diaryHintsSeen, id] } : p;
  }
  if (event.startsWith("evidence:")) {
    const id = event.slice(9);
    return CHAPTER15_SUSPECTS.includes(id) && !p.evidence.includes(id)
      ? { ...p, evidence: [...p.evidence, id] } : p;
  }
  if (event.startsWith("talk:")) {
    const id = event.slice(5);
    return CHAPTER15_SUSPECTS.includes(id) && !p.talked.includes(id)
      ? { ...p, talked: [...p.talked, id] } : p;
  }
  if (event === "compare" && p.evidence.length === 3 && p.talked.length === 3)
    return { ...p, compared: true };
  if (!p.compared) return p;
  if (event === "tito-clear") return { ...p, titoCleared: true };
  if (event === "roxy-clear") return { ...p, roxyCleared: true };
  if (!p.titoCleared || !p.roxyCleared) return p;
  if (event === "tape-proof") return { ...p, tapeProofSeen: true, confrontationUnlocked: true };
  if (!p.tapeProofSeen) return p;
  if (event === "confront-start") return { ...p, ruloConfronted: true, confrontationUnlocked: false };
  if (!p.ruloConfronted) return p;
  if (event === "reveal-start") return { ...p, revelationStarted: true };
  if (!p.revelationStarted) return p;
  if (event === "reveal-finish") return { ...p, revelationFinished: true };
  if (!p.revelationFinished) return p;
  if (event === "portal-invoke") return { ...p, portalInvoking: true };
  if (event === "portal-open" && p.portalInvoking) return { ...p, portalOpen: true };
  if (!p.portalOpen) return p;
  if (event === "rulo-depart") return { ...p, ruloDeparture: true };
  if (!p.ruloDeparture) return p;
  if (event === "rulo-escaped") return { ...p, ruloEscaped: true };
  if (!p.ruloEscaped) return p;
  if (event === "chapter-complete") return { ...p, completed: true, chapter16Unlocked: true };
  return p;
}

export function chapter15Objective(progress) {
  const p = normalizeChapter15Progress(progress, true);
  if (!p.arrived) return "Llegá a Buenos Aires de 1999.";
  if (!p.hugoConsulted) return "Hablá con Hugo en Neon Recording Studio.";
  if (!p.consoleExamined) return "Examiná la consola de mezclas.";
  if (!p.noteRead) return "Encontrá y leé la nota técnica de Hugo.";
  if (!p.hiddenChannelSeen) return "Activá Visión de Frecuencia y examiná el canal desconocido.";
  if (!p.channelIsolated) return "Aislá la señal: silencio, pulso y canal oculto.";
  if (!p.tapeTaken) return "Recuperá la cinta alterada junto a la consola.";
  if (!p.storeEntered) return "Visitá la disquería de Tito en 1999.";
  if (p.evidence.length < 3 || p.talked.length < 3) return "Investigá a Tito, Roxy y Rulo: examiná sus pistas y hablá con ellos.";
  if (!p.compared) return "Compará las tres evidencias en el Diario.";
  if (!p.titoCleared || !p.roxyCleared) return "Confrontá a Tito y Roxy con las pruebas para verificar sus testimonios.";
  if (!p.tapeProofSeen) return "Volvé a examinar la cinta alterada en el Diario.";
  if (!p.ruloConfronted) return "Hablá con Rulo sobre la marca de la cinta.";
  if (!p.revelationFinished) return "Escuchá la verdad sobre el origen de la señal.";
  if (!p.portalInvoking) return "Examiná la rockola: la señal está abriendo una puerta.";
  if (!p.portalOpen) return "Rulo está invocando la última puerta desde la rockola.";
  if (!p.ruloEscaped) return "Rulo está cruzando la última puerta.";
  if (!p.completed) return "Hablá con tus compañeros después de la huida de Rulo.";
  return "Capítulo 15 completado. La Última Frecuencia se aproxima.";
}

// Derived from the existing objectives; hints never advance the investigation.
export function chapter15DiaryTask(p) {
  if (!p.storeEntered || p.completed) return null;
  if (p.evidence.length === 3 && p.talked.length === 3 && !p.compared) return {
    id: "compare", title: "Las pistas encajan en tu diario", badge: "3 pistas listas",
    action: "Comparar las evidencias", detail: "Abrí el Diario y elegí «Comparar las tres evidencias».",
    thought: "Ah, ya tengo las tres pistas anotadas en mi diario. Si las comparo, puedo descubrir qué las conecta.",
  };
  if (p.compared && p.titoCleared && p.roxyCleared && !p.tapeProofSeen) return {
    id: "tape", title: "Hay algo más en la cinta", badge: "Nueva prueba",
    action: "Examinar la cinta", detail: "Abrí el Diario y examiná la inscripción de la cinta.",
    thought: "Los testimonios están en mi diario. Voy a revisar la inscripción de la cinta: todavía falta una pieza.",
  };
  return null;
}
