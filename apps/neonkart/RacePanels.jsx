import React from "react";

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

export function RaceResultPanel({ state, onRestart, onResume, onNextCircuit, onMenu }) {
  const paused = state.mode === "pause", won = state.mode === "win", infernal = state.circuit === "infernal", space = state.circuit === "space", cemetery = state.circuit === "cemetery", glacier = state.circuit === "glacier", iguazu = state.circuit === "iguazu", caminito = state.circuit === "caminito", floralis = state.circuit === "floralis", sevenLakes = state.circuit === "sevenLakes", puertoMadero = state.circuit === "puertoMadero", puertoMadryn = state.circuit === "puertoMadryn";
  const summary = state.raceSummary;
  const format = value => Number(value || 0).toLocaleString("es-AR");

  return <section className={`nk-race-panel ${won ? "nk-race-won" : paused ? "nk-race-paused" : "nk-race-over"}`} data-circuit={state.circuit} role="dialog" aria-modal="true" aria-labelledby="nk-race-title">
    <div className="nk-race-glass" aria-hidden="true" />
    <HoloFrame />
    <div className="nk-race-topline"><span><i /> NEONKART / RACE CONTROL</span><b>{puertoMadryn ? "PUERTO MADRYN / 11" : puertoMadero ? "PUERTO MADERO / 10" : sevenLakes ? "SIETE LAGOS / 09" : floralis ? "FLORALIS / 08" : caminito ? "CAMINITO / 07" : iguazu ? "CATARATAS DEL IGUAZÚ / 06" : glacier ? "GLACIAR ARGENTINO / 05" : cemetery ? "RECOLETA / 04" : space ? "ÓRBITA FINAL / 03" : infernal ? "INFRAMUNDO / 02" : "BA · 2049"}</b></div>
    <div className="nk-race-hero">
      <RaceEmblem paused={paused} won={won} />
      <div className="nk-race-copy">
        <div className="nk-eyebrow">{paused ? "CARRERA EN PAUSA" : won ? "BANDERA A CUADROS" : "CARRERA FINALIZADA"}</div>
        <h2 id="nk-race-title">{paused ? "EN PAUSA" : won ? "¡VICTORIA!" : "OTRA VUELTA"}</h2>
        <div className="nk-race-subtitle">{paused ? "Tu lugar en la pista te espera." : won ? "PRIMER PUESTO / NEONBOY" : state.finish}</div>
      </div>
    </div>
    <div className="nk-finish-stripe" aria-hidden="true" />
    <dl className="nk-race-results">
      <div><dt>TIEMPO TOTAL</dt><dd>{state.time.toFixed(1)}<span>s</span></dd></div>
      <div><dt>MONEDAS</dt><dd>{state.coins || 0}<span>/{state.totalCoins ?? 0}</span></dd></div>
      <div><dt>{won ? "TOTAL" : "PUNTOS"}</dt><dd>{format(won && summary ? summary.total : state.score)}</dd></div>
    </dl>
    {won && summary && <div className="nk-race-score-detail" aria-label="Desglose de la puntuaci\u00f3n final">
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
    <div className="nk-race-actions">
      <button className="nk-primary" type="button" onClick={paused ? onResume : onRestart}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d={paused ? "m9 5 10 7-10 7Z" : "M4 10a8 8 0 1 1 1 7M4 4v6h6"} /></svg>
        {paused ? "CONTINUAR" : "REINICIAR CARRERA"}<span>↗</span>
      </button>
      {paused && <button className="nk-secondary" type="button" onClick={onRestart}>REINICIAR CARRERA</button>}
      {won && !puertoMadryn && <button className="nk-secondary nk-next-circuit" type="button" onClick={onNextCircuit}>SIGUIENTE NIVEL / {puertoMadero ? "PUERTO MADRYN" : sevenLakes ? "PUERTO MADERO" : floralis ? "SIETE LAGOS" : caminito ? "FLORALIS" : iguazu ? "CAMINITO" : glacier ? "CATARATAS DEL IGUAZÚ" : cemetery ? "GLACIAR ARGENTINO" : space ? "RECOLETA" : infernal ? "ÓRBITA FINAL" : "INFRAMUNDO"} <span>→</span></button>}
      <button className="nk-secondary nk-main-menu" type="button" onClick={onMenu} aria-label="Volver al menú principal y elegir circuito">MENÚ PRINCIPAL <span>⌂</span></button>
    </div>
    <footer className="nk-race-footer"><span>{puertoMadryn ? "CIRCUITO 11 / PUERTO MADRYN" : puertoMadero ? "CIRCUITO 10 / PUERTO MADERO" : sevenLakes ? "CIRCUITO 09 / SIETE LAGOS" : floralis ? "CIRCUITO 08 / FLORALIS" : caminito ? "CIRCUITO 07 / CAMINITO" : iguazu ? "CIRCUITO 06 / CATARATAS DEL IGUAZÚ" : glacier ? "CIRCUITO 05 / GLACIAR ARGENTINO" : cemetery ? "CIRCUITO 04 / RECOLETA" : space ? "CIRCUITO 03 / ÓRBITA FINAL" : infernal ? "CIRCUITO 02 / INFRAMUNDO" : "CIRCUITO 01 / 9 DE JULIO"}</span><span>{paused ? "EN ESPERA" : "FIN DE TRANSMISIÓN"} <i /></span></footer>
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
