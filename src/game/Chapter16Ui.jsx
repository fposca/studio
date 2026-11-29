import React from "react";
import GameToolbar from "./GameToolbar.jsx";
import { Backpack, BookOpen, MapPinned, Radio, X } from "lucide-react";
import { CHAPTER16_DIALOGUES } from "./chapter16Dialogues.js";
import { chapter16Objective, CHAPTER16_MAX_HEALTH, CHAPTER16_PATTERN } from "./chapter16Quest.js";
import "./chapter16.css";

export function Chapter16Hud({ progress, hearts, onInventory, onDiary, onMap, onVision, onEpilogue, onPause, locked }) {
  const fighting = progress.bossIntroduced && !progress.defeated;
  return <>
    <header className="studio-header ch16-header"><div><span>NEONBOY UNIVERSE / CAPÍTULO 16</span><h2>LA ÚLTIMA FRECUENCIA</h2><p>El Corazón de la Anomalía</p></div>
      <GameToolbar className="ch16-tools" onPause={onPause}><button onClick={onInventory} disabled={locked}><Backpack size={17}/> Inventario</button><button onClick={onDiary} disabled={locked}><BookOpen size={17}/> Diario</button><button onClick={onMap} disabled={locked}><MapPinned size={17}/> Mapa</button></GameToolbar>
    </header>
    <div className="studio-control-hint">WASD · CAMINAR &nbsp; V · VISTA &nbsp; C · VISIÓN &nbsp; E · INTERACTUAR &nbsp; F/CLIC · ORBE NEON &nbsp; R · RECUPERAR</div>
    <section className="ch16-mission" aria-label="Objetivo del capítulo 16"><small>◆ MISIÓN FINAL</small><strong>{progress.defeated ? "TRANSMISIÓN INTERRUMPIDA" : progress.anomalyAwake ? "INTERRUMPÍ LA TRANSMISIÓN ORIGINAL" : progress.bossHealth <= 6 && !progress.shieldBroken ? "DESCUBRÍ CÓMO ROMPER EL ESCUDO DE FRECUENCIA" : progress.bossIntroduced ? "DERROTÁ A RULO Y DETENÉ LA TRANSMISIÓN" : "ENCONTRÁ EL ORIGEN DE LA TRANSMISIÓN"}</strong><p>{chapter16Objective(progress)}</p><div className="ch16-mission-progress"><span>CAMINO {progress.pathCrossed ? "✓" : "○"}</span><span>CINTA {progress.tapeTaken ? "✓" : "○"}</span><span>RESONANCIA {progress.patternKnown ? "✓" : "○"}</span></div></section>
    <button className={"ch16-vision" + (progress.visionActive ? " is-on" : "")} onClick={onVision} disabled={locked} aria-pressed={progress.visionActive}>◈ VISIÓN DE FRECUENCIA · {progress.visionActive ? "ACTIVA" : "INACTIVA"}</button>
    {progress.completed && <button type="button" className="ch16-return" onClick={onEpilogue}>Regreso a 1999</button>}
    <div className="ch16-hearts" aria-label={`${hearts} corazones restantes`}>{"♥".repeat(hearts)}{"♡".repeat(3 - hearts)}</div>
    {fighting && <div className="ch16-boss"><small>RULO — LA FRECUENCIA PROHIBIDA</small><div role="progressbar" aria-label="Vida de Rulo" aria-valuenow={progress.bossHealth} aria-valuemin="0" aria-valuemax={CHAPTER16_MAX_HEALTH}><i style={{width:`${progress.bossHealth / CHAPTER16_MAX_HEALTH * 100}%`}} /></div><span>{progress.anomalyAwake ? "LA ANOMALÍA DESPIERTA" : progress.bossHealth <= 6 && !progress.shieldBroken ? "ESCUDO ACTIVO · C + ORBE AL RESONADOR" : "ESQUIVÁ LAS ONDAS Y CONTRAATACÁ"}</span></div>}
    {progress.chamberReached && !progress.patternKnown && <div className="ch16-pattern-guide"><small>CINTA ORIGINAL / PATRÓN REVELADO</small><strong>◯ ONDA → ▰ SURCO → ✦ PULSO</strong><p>Acercate a cada superficie y pulsá E. Un error reinicia el intento.</p><div>{CHAPTER16_PATTERN.map((id,i)=><span key={id} className={i<progress.patternInput.length?"done":""}>{i+1}</span>)}</div></div>}
    {progress.anomalyAwake && !progress.finalReady && <div className="ch16-pattern-guide is-final"><small>ÚLTIMA MELODÍA / INTERFERENCIA</small><strong>◯ ONDA → ▰ SURCO → ✦ PULSO</strong><p>Repetí el patrón en los tres pulsadores de la arena.</p><div>{CHAPTER16_PATTERN.map((id,i)=><span key={id} className={i<progress.finalInput.length?"done":""}>{i+1}</span>)}</div></div>}
  </>;
}

export function Chapter16Dialogue({ panel, onNext }) {
  const lines = CHAPTER16_DIALOGUES[panel?.kind];
  if (!lines) return null;
  const entry = lines[panel.index] || lines[0];
  return <div className="ch16-dialogue-backdrop"><section className="ch16-dialogue" role="dialog" aria-modal="true" aria-label="Conversación del capítulo 16"><small>CAPÍTULO 16 / {panel.kind === "intro" ? "EL CORAZÓN DE LA ANOMALÍA" : panel.kind === "defeat" ? "TRANSMISIÓN INTERRUMPIDA" : "FRECUENCIA PROHIBIDA"}</small><strong>{entry.speaker}</strong><p>{entry.text}</p><footer><span>{panel.index+1} / {lines.length}</span><button type="button" onClick={onNext}>{panel.index===lines.length-1 ? "Continuar" : "Siguiente"}</button></footer></section></div>;
}

export function Chapter16Notice({ message, onClose }) { return message && <aside className="ch16-notice" role="status"><Radio size={18}/><p>{message}</p><button type="button" onClick={onClose} aria-label="Cerrar aviso"><X size={16}/></button></aside>; }

export function Chapter16Ending({ onContinue, onExplore }) { return <div className="ch16-dialogue-backdrop"><section className="ch16-ending" role="dialog" aria-modal="true" aria-label="Capítulo 16 completado"><small>CAPÍTULO 16 COMPLETADO</small><h2>LA ÚLTIMA FRECUENCIA</h2><p>TRANSMISIÓN INTERRUMPIDA<br/>DIMENSIONES ESTABILIZADAS<br/>ANOMALÍA CONTENIDA</p><strong>HISTORIA PRINCIPAL FINALIZADA</strong><span>Regreso a la disquería de Tito · Buenos Aires, 1999. La línea temporal se ha estabilizado.</span><div><button onClick={onContinue}>Regresar a 1999</button><button onClick={onExplore}>Seguir explorando</button></div></section></div>; }

export function Chapter16Diary({ progress, onClose }) {
  const ending = progress.completed
    ? "NeonBoy interrumpi\u00f3 la transmisi\u00f3n original en el Coraz\u00f3n de la Anomal\u00eda. Rulo fue derrotado y la conexi\u00f3n entre las dimensiones volvi\u00f3 a estabilizarse."
    : "La cinta original conserva la secuencia de NeonBoy: onda, surco y pulso. Esta resonancia puede interferir con la transmisi\u00f3n dimensional.";
  return <div className="ch16-dialogue-backdrop"><section className="ch16-diary" role="dialog" aria-modal="true" aria-label="Diario del capitulo 16">
    <small>ARCHIVO DE CAMPO / CAPÍTULO 16</small><h2>DIARIO DE NEONBOY</h2>
    <p>{ending}</p>
    <div className="ch16-diary-entries"><span>{progress.pathCrossed ? "RUTA VERDADERA DESCUBIERTA" : "RUTA DIMENSIONAL PENDIENTE"}</span><span>{progress.tapeTaken ? "CINTA ORIGINAL RECUPERADA" : "CINTA ORIGINAL PENDIENTE"}</span><span>{progress.patternKnown ? "RESONANCIA IDENTIFICADA" : "RESONANCIA PENDIENTE"}</span><span>{progress.completed ? "DIMENSIONES ESTABILIZADAS" : "TRANSMISI\u00d3N ACTIVA"}</span></div>
    <button type="button" onClick={onClose}>Cerrar diario</button>
  </section></div>;
}
