import React from "react";
import { CoinPerkLegend } from "./CoinPerks.jsx";
import { getCircuitProfile } from "./kartDifficulty.js";
import { progressionHint } from "./kartProgression.js";

function HoloFrame() {
  return <svg className="nk-holo-frame" viewBox="0 0 640 480" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <path className="nk-holo-glass" d="M1 28 28 1H452L470 14H612L639 41V450L610 479H184L166 466H28L1 439Z" />
    <path d="M10 83V32L32 10H174M466 23H608L630 45V120M630 392V446L606 470H484M170 457H32L10 435V372" />
    <path className="nk-holo-wire" d="M28 99V45L45 28H198M612 365V432L592 452H457M40 449H112L129 432H176" />
  </svg>;
}

function RaceEmblem({ paused, won }) {
  return <div className="nk-race-emblem" aria-hidden="true">
    <svg viewBox="0 0 120 120" fill="none">
      <circle className="nk-emblem-orbit" cx="60" cy="60" r="55" strokeDasharray="55 9 5 9" />
      <circle cx="60" cy="60" r="46" strokeDasharray="1 5" />
      <path className="nk-emblem-shield" d="M60 24 87 35V64L60 91 33 64V35Z" />
      {paused ? <path className="nk-emblem-symbol" d="M48 43h8v30h-8zM64 43h8v30h-8z" /> : won ? <>
        <path d="M45 42h30v14a15 15 0 0 1-30 0ZM45 46H36v7a12 12 0 0 0 13 12M75 46h9v7a12 12 0 0 1-13 12M60 71v9M50 81h20" strokeWidth="3" />
        <path className="nk-emblem-symbol" d="m60 46 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1Z" />
      </> : <path d="m47 48 26 24m0-24L47 72" strokeWidth="4" />}
    </svg>
  </div>;
}

export function RaceResultPanel({ state, onRestart, onResume, onNextCircuit, nextCircuitId, onMenu }) {
  const paused = state.mode === "pause", won = state.mode === "win";
  const summary = state.raceSummary;
  const profile = getCircuitProfile(state.circuit);
  const unlocked = state.progressionResult?.unlocked;
  const format = value => Number(value || 0).toLocaleString("es-AR");

  return <section className={`nk-race-panel ${won ? "nk-race-won" : paused ? "nk-race-paused" : "nk-race-over"}`} data-circuit={state.circuit} role="dialog" aria-modal="true" aria-labelledby="nk-race-title">
    <div className="nk-race-glass" aria-hidden="true" />
    <HoloFrame />
    <div className="nk-race-topline"><span><i /> NEONKART / RACE CONTROL</span><b>{profile.name} / {profile.special ? "ESPECIAL" : profile.number}</b></div>
    <div className="nk-race-hero">
      <RaceEmblem paused={paused} won={won} />
      <div className="nk-race-copy">
        <div className="nk-eyebrow">{state.circuit === "tutorial" && won ? "ENTRENAMIENTO COMPLETADO" : paused ? "CARRERA EN PAUSA" : state.objectiveMode === "survival" ? "DESAFIO DE COMBATE" : won ? "BANDERA A CUADROS" : "CARRERA FINALIZADA"}</div>
        <h2 id="nk-race-title">{paused ? "EN PAUSA" : state.circuit === "tutorial" && won ? "¡LISTO PARA CORRER!" : state.objectiveMode === "survival" ? "DESAFIO TERMINADO" : won ? "¡VICTORIA!" : "OTRA VUELTA"}</h2>
        <div className="nk-race-subtitle">{paused ? "Tu lugar en la pista te espera." : state.circuit === "tutorial" && won ? `${state.tutorial?.completed || 0}/${state.tutorial?.total || 7} lecciones completadas. La 9 de Julio ya te espera.` : won ? "PRIMER PUESTO / NEONBOY" : state.finish}</div>
      </div>
    </div>
    <div className="nk-finish-stripe" aria-hidden="true" />
    <dl className="nk-race-results">
      <div><dt>TIEMPO TOTAL</dt><dd>{state.time.toFixed(1)}<span>s</span></dd></div>
      <div><dt>MONEDAS</dt><dd>{state.coins || 0}<span>/{state.totalCoins ?? 0}</span></dd>{state.combat?.active && <small>DESAFIO / {state.combat.kills} BAJAS</small>}</div>
      <div><dt>{won ? "TOTAL" : "PUNTOS"}</dt><dd>{format(won && summary ? summary.total : state.score)}</dd></div>
    </dl>
    {won && summary && state.circuit !== "tutorial" && <div className="nk-race-score-detail" aria-label="Desglose de la puntuaci\u00f3n final">
      <div className="nk-race-score-formula">
        <span>PISTA <b>{format(summary.trackPoints)}</b></span>
        <span>TIEMPO <b>+{format(summary.speedBonus)}</b></span>
        <span>MONEDAS COMPLETAS <b>+{format(summary.collectionBonus)}</b></span>
      </div>
      <div className="nk-race-record">
        <strong>{summary.newRecord ? "NUEVO R\u00c9CORD" : summary.saved ? "MARCA REGISTRADA" : "MARCA DE ESTA CARRERA"}</strong>
        <span>{summary.previousBest ? "Mejor anterior: " + format(summary.previousBest.total) + " pts" : "Primera carrera completada"}</span>
        {summary.previous && <span>{"Anterior: " + format(summary.previous.total) + " pts"}</span>}
        <span>{"Puesto hist\u00f3rico: " + summary.place + " / " + summary.plays}</span>
      </div>
    </div>}
    {state.combat?.active && <div className="nk-race-progression"><strong>COLECCION {state.collectibles?.count || 0}/{state.collectibles?.total || 15}</strong><span>{state.combat.completed ? "Objetivo del circuito completado y objeto guardado." : "El objeto del circuito requiere completar todas las etapas."}</span><small>Posters disponibles: {state.collectibles?.posters || 0}/3</small></div>}
    {state.circuit === "tutorial" ? <div className="nk-school-result">
      <strong>{won ? "TU RECORRIDO POR LA ESCUELA" : "APRENDÉ A TU RITMO"}</strong>
      <p>{won ? "Conducción, cámaras, objetos, combate a pie, misiones y NeonBurguer." : "Continuá la lección donde la dejaste. No hay límite de tiempo."}</p>
      {won && <div>{state.tutorial?.steps.map(step => <span key={step.id}>{step.done ? "✓" : "○"} {step.title}</span>)}</div>}
      <small>Practicar no gasta reservas ni altera tu racha. Las compras del local sí descuentan monedas y quedan guardadas.</small>
    </div> : <CoinPerkLegend perks={state.coinPerks}/>} 
    {state.circuit !== "tutorial" && <div className="nk-race-progression" role="status"><strong>{unlocked ? `¡${getCircuitProfile(unlocked).name} DESBLOQUEADO!` : !paused && !won && state.objectiveMode !== "survival" ? "RACHA INTERRUMPIDA" : "TU PROGRESO"}</strong><span>{progressionHint(state.progression)}</span><small>{paused ? "Reiniciar o volver al menú corta la racha." : unlocked === "space" ? "Conseguí otras 5 victorias seguidas para abrir el Infierno." : "Los circuitos desbloqueados quedan disponibles."}</small></div>}
    <div className="nk-race-actions">
      <button className="nk-primary" type="button" onClick={paused ? onResume : onRestart}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d={paused ? "m9 5 10 7-10 7Z" : "M4 10a8 8 0 1 1 1 7M4 4v6h6"} /></svg>
        {paused ? "CONTINUAR" : state.circuit === "tutorial" ? "REPETIR ESCUELA" : "REINICIAR CARRERA"}<span>↗</span>
      </button>
      {paused && <button className="nk-secondary" type="button" onClick={onRestart}>REINICIAR CARRERA</button>}
      {won && nextCircuitId && <button className="nk-secondary nk-next-circuit" type="button" onClick={onNextCircuit}>{unlocked ? "PROBAR" : "SIGUIENTE NIVEL"} / {getCircuitProfile(nextCircuitId).name} <span>→</span></button>}
      <button className="nk-secondary nk-main-menu" type="button" onClick={onMenu} aria-label="Volver al menú principal y elegir circuito">MENÚ PRINCIPAL <span>⌂</span></button>
    </div>
    <footer className="nk-race-footer"><span>{state.circuit === "tutorial" ? "TUTORIAL" : profile.special ? "ESPECIAL" : `NIVEL ${profile.number}`} / {profile.name}</span><span>{paused ? "EN ESPERA" : "FIN DE TRANSMISIÓN"} <i /></span></footer>
  </section>;
}

export function RaceCountdown({ value }) {
  const go = value === 0;
  return <div className={`nk-countdown${go ? " nk-countdown-go" : ""}`} role="status" aria-live="assertive" aria-atomic="true" aria-label={go ? "¡Ya! Comenzó la carrera" : `Largada en ${value}`}>
    <div className="nk-countdown-caption">{go ? "PISTA LIBRE" : "SECUENCIA DE LARGADA"}</div>
    <div className="nk-start-lights" aria-hidden="true">{[0, 1, 2].map(i => <i key={i} className={go || i < 4 - value ? "on" : ""} />)}</div>
    <div className="nk-countdown-dial" aria-hidden="true">
      <svg viewBox="0 0 180 180" fill="none"><circle cx="90" cy="90" r="83" strokeDasharray="100 8 3 8" /><circle cx="90" cy="90" r="71" strokeDasharray="1 7" /><path d="M3 60V31L31 3h29M120 177h29l28-28v-29" /></svg>
      <strong key={value}>{go ? "¡YA!" : value}</strong>
    </div>
    <div className="nk-countdown-caption nk-countdown-hint">{go ? "ACELERÁ" : "PREPARATE PARA ACELERAR"}</div>
  </div>;
}
