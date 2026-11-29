import React from "react";
import GameToolbar from "./GameToolbar.jsx";
import { ArrowRight, ArrowUpRight, Backpack, BookOpen, FileSearch, MapPinned, Radio, X } from "lucide-react";
import { CHAPTER15_DIALOGUES } from "./chapter15Dialogues.js";
import { CHAPTER15_EVIDENCE, CHAPTER15_SUSPECTS, chapter15Objective } from "./chapter15Quest.js";

export function Chapter15Actions({ diaryTask, onDiary, onInventory, onMap, onPause, locked }) {
  return <GameToolbar onPause={onPause} className="studio-header-actions chapter15-actions" aria-label="Herramientas de exploración">
    <button type="button" aria-label="INVENTARIO" aria-keyshortcuts="I" disabled={locked} onClick={onInventory}>
      <Backpack size={19} /><span className="chapter15-action-copy"><strong>Inventario</strong><small>Tu equipo</small></span><kbd>I</kbd>
    </button>
    <button type="button" aria-label="DIARIO" aria-keyshortcuts="J" disabled={locked} onClick={onDiary}
      className={"chapter15-diary-trigger" + (diaryTask ? " needs-attention" : "")} aria-describedby={diaryTask ? "chapter15-diary-task" : undefined}>
      <BookOpen size={20} /><span className="chapter15-action-copy"><strong>Diario{diaryTask && <i aria-hidden="true" />}</strong><small>{diaryTask?.badge || "Pistas y recuerdos"}</small></span><kbd>J</kbd>
    </button>
    <button type="button" aria-label="MAPA" aria-keyshortcuts="M" disabled={locked} onClick={onMap}>
      <MapPinned size={19} /><span className="chapter15-action-copy"><strong>Mapa</strong><small>El universo</small></span><kbd>M</kbd>
    </button>
  </GameToolbar>;
}

export function Chapter15DiaryGuide({ task, onOpen, onDismiss }) {
  return <aside className="chapter15-diary-guide" aria-label="Ayuda del Diario">
    <div className="chapter15-guide-pointer" aria-hidden="true"><BookOpen size={15} /> TU DIARIO ESTÁ ARRIBA <ArrowUpRight size={18} /></div>
    <button type="button" className="chapter15-dismiss" aria-label="Cerrar ayuda del Diario" onClick={onDismiss}><X size={16} /></button>
    <div role="status"><small className="chapter15-kicker"><span /> NEONBOY / UNA IDEA</small>
      <h3>{task.title}</h3><p className="chapter15-thought">“{task.thought}”</p><p className="chapter15-guide-detail">{task.detail}</p></div>
    <button type="button" className="chapter15-guide-open" onClick={onOpen}><BookOpen size={18} /><span>Abrir diario</span><ArrowRight size={18} /></button>
  </aside>;
}

export function Chapter15Mission({ progress, diaryTask, onDiary }) {
  return <section className={"chapter15-mission" + (diaryTask ? " has-diary-task" : "")} aria-label="Objetivo del capítulo 15">
    <div className="chapter15-mission-heading"><span className="chapter15-mission-icon"><FileSearch size={18} /></span><div><small>INVESTIGACIÓN EN CURSO</small><strong>El origen de la señal</strong></div></div>
    <p>{chapter15Objective(progress)}</p>
    <div className="chapter15-evidence-status"><span>{progress.evidence.length}/3 EVIDENCIAS</span><span>{progress.talked.length}/3 CONVERSACIONES</span></div>
    <div className="chapter15-evidence-track" aria-hidden="true">{[0,1,2].map(i => <i key={i} className={progress.evidence.length > i && progress.talked.length > i ? "is-done" : ""} />)}</div>
    {diaryTask && <button type="button" id="chapter15-diary-task" className="chapter15-mission-action" onClick={onDiary}><BookOpen size={15} /><span>{diaryTask.action}</span><ArrowRight size={16} /></button>}
  </section>;
}

export function Chapter15Notice({ message, onClose }) {
  return <aside className="chapter15-notice" aria-label="Registro de investigación">
    <span className="chapter15-notice-icon" aria-hidden="true"><Radio size={18} /></span>
    <div role="status"><small className="chapter15-kicker">REGISTRO / 1999</small><p>{message}</p></div>
    <button type="button" className="chapter15-dismiss" onClick={onClose} aria-label="Cerrar aviso"><X size={16} /></button>
  </aside>;
}

export function Chapter15Dialogue({ panel, onNext, onClose, cinematicPending = false, onSkip }) {
  if (!panel) return null;
  const lines = CHAPTER15_DIALOGUES[panel.kind];
  if (!lines) return null;
  const entry = lines[Math.min(panel.index, lines.length - 1)];
  return <div className={"chapter15-dialogue" + (panel.kind === "arrival" ? " is-arrival" : panel.kind === "storeArrival" ? " is-temporal-arrival" : panel.kind.startsWith("rulo") ? " is-finale" : "")} role="dialog" aria-modal="true" aria-label={panel.kind === "arrival" ? "Llegada a 1999" : panel.kind === "storeArrival" ? "Regreso a la disquería" : `Conversación con ${panel.kind}`}>
    <small>{panel.kind === "arrival" ? "CAPÍTULO 15 · EL ORIGEN DE LA SEÑAL · BUENOS AIRES — 1999" : panel.kind === "storeArrival" ? "1999 / ANTES DE LA DESTRUCCIÓN" : panel.kind.startsWith("rulo") ? "LA ÚLTIMA FRECUENCIA / 1999" : "REGISTRO DE INVESTIGACIÓN / 1999"}</small>
    <strong>{entry.speaker}</strong><p>{entry.text}</p>
    <div className="chapter15-dialogue-actions"><span>{panel.index + 1} / {lines.length}</span><button type="button" onClick={onNext} disabled={cinematicPending}>{cinematicPending ? "Animación en curso" : panel.index === lines.length - 1 ? "Continuar" : "Siguiente"}</button>{cinematicPending ? <button type="button" onClick={onSkip}>Omitir animación</button> : panel.kind !== "ruloFinal" && <button type="button" onClick={onClose} aria-label="Cerrar diálogo">Cerrar</button>}</div>
  </div>;
}

export function Chapter15Console({ progress, onAction, onClose }) {
  const ready = progress.consoleExamined && progress.noteRead && progress.hiddenChannelSeen && progress.visionActive;
  return <div className="chapter15-panel-backdrop"><section className="chapter15-console" role="dialog" aria-modal="true" aria-label="Consola del cuarto canal">
    <header><small>NEON RECORDING STUDIO / CINTA 1999</small><button type="button" onClick={onClose}>Cerrar</button></header>
    <h2>EL CUARTO CANAL</h2>
    <p>GUITARRA · BAJO · BATERÍA · <em>{progress.hiddenChannelSeen ? "CANAL DESCONOCIDO" : "????????"}</em></p>
    <div className="chapter15-console-wave" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
    {progress.noteRead ? <blockquote>“Lo que se escucha no siempre es lo que se grabó. Para aislar la señal, primero apagá el ruido, después recuperá el pulso y finalmente abrí el canal oculto.”</blockquote> : <blockquote>La nota de Hugo todav&iacute;a no fue examinada.</blockquote>}
    <p className="chapter15-console-hint">{!progress.noteRead ? "Encontrá la nota técnica de Hugo junto a la consola." : !progress.visionActive ? "Activá Visión de Frecuencia con C o el botón de la escena." : !progress.hiddenChannelSeen ? "Examiná el canal desconocido visible en la consola." : progress.channelIsolated ? "ARCHIVO NO IDENTIFICADO · FECHA ORIGINAL: INCOMPATIBLE · REFERENCIA: DISQUERÍA — 1999" : "Ajustá los controles según la nota. Un error reinicia la mezcla."}</p>
    <div className="chapter15-console-sequence">{["SILENCIO", "PULSO", "CANAL OCULTO"].map((label, index) => <span key={label} className={progress.mixSequence.length > index ? "is-done" : ""}>{label}</span>)}</div>
    <div className="chapter15-console-controls">
      <button type="button" disabled={!ready || progress.channelIsolated} onClick={() => onAction("mix:silence")}>Apagar ruido</button>
      <button type="button" disabled={!ready || progress.channelIsolated} onClick={() => onAction("mix:pulse")}>Recuperar pulso</button>
      <button type="button" disabled={!ready || progress.channelIsolated} onClick={() => onAction("mix:hidden")}>Abrir canal oculto</button>
    </div>
    {progress.channelIsolated && <button className="chapter15-console-finish" type="button" onClick={onClose}>Buscar la cinta alterada</button>}
  </section></div>;
}

export function Chapter15Diary({ progress, onCompare, onTapeProof, onClose }) {
  const ready = progress.evidence.length === 3 && progress.talked.length === 3;
  return <div className="chapter15-panel-backdrop"><section className="chapter15-diary" role="dialog" aria-modal="true" aria-label="Diario del capítulo 15">
    <header><small>DIARIO / EL ORIGEN DE LA SEÑAL</small><button type="button" onClick={onClose}>Cerrar</button></header>
    <h2>RASTROS DE 1999</h2>
    {progress.titoCleared && progress.roxyCleared && !progress.tapeProofSeen && <div className="chapter15-tape-proof"><strong>CINTA ALTERADA / COPIA DE 1999</strong><p>La funda recuperada conserva una anotación manuscrita bajo la etiqueta. Comparala con la marca del cuarto canal.</p><button className="chapter15-console-finish" type="button" onClick={onTapeProof}>Examinar la inscripción de la cinta</button></div>}
    {ready && !progress.compared && <button className="chapter15-console-finish" type="button" onClick={onCompare}>Comparar las tres evidencias</button>}
    {progress.storeArrivalSeen && <p>El salto desde 2049 nos trajo a un momento de 1999 anterior a la destrucción de la disquería. La tienda sigue intacta; con Visión de Frecuencia aparecen ecos de aquel futuro.</p>}
    <p>El registro recuperado en 2049 se parece a una frecuencia escondida en una grabación del estudio.</p>
    <ul>{CHAPTER15_SUSPECTS.map(id => <li key={id}><strong>{CHAPTER15_EVIDENCE[id].name}</strong><span>{progress.evidence.includes(id) ? CHAPTER15_EVIDENCE[id].clue : "Pendiente de examinar"}</span><small>{progress.talked.includes(id) ? "TESTIMONIO REGISTRADO" : "HABLAR CON " + id.toUpperCase()}</small></li>)}</ul>
    {progress.compared && <div className="chapter15-comparison"><strong>LAS TRES EVIDENCIAS ESTÁN RELACIONADAS</strong><p>El registro de Tito sitúa un disco desconocido en la tienda antes de su fecha de ingreso. Los símbolos de Roxy coinciden con la señal, pero no demuestran que ella la creara. La funda asociada a Rulo lleva una marca que coincide con el canal oculto de Hugo.</p><small>ORIGEN DE LA GRABACIÓN: DISQUERÍA DE TITO<br />AUTOR DE LA MANIPULACIÓN: NO CONFIRMADO</small></div>}
    {progress.compared && <p>Tito: {progress.titoCleared ? "descartado como responsable directo" : "verificar su testimonio"} · Roxy: {progress.roxyCleared ? "descartada como responsable directa" : "verificar su testimonio"}</p>}
    {progress.tapeProofSeen && <div className="chapter15-comparison"><strong>CANAL OCULTO — COPIA MANIPULADA</strong><p>REFERENCIA: RULO<br />FRECUENCIA: COINCIDENCIA CONFIRMADA</p><small>La anotación de la funda identifica la copia que Rulo manipuló antes de que llegara al estudio.</small></div>}
    {progress.completed && <div className="chapter15-comparison"><strong>CAPÍTULO 15 COMPLETADO · RULO IDENTIFICADO</strong><p>Rulo abrió deliberadamente la primera conexión con la Anomalía. Utilizó la grabación de NeonBoy y su recorrido entre dimensiones para reconstruir la transmisión original. Ahora escapó hacia el núcleo de la señal.</p><small>CAPÍTULO 16 · LA ÚLTIMA FRECUENCIA · ENTRÁ DESDE EL MAPA</small></div>}
  </section></div>;
}
