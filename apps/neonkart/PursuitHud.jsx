import React from "react";
import { WEREWOLF } from "./kartWerewolfRules.js";
import { FBI_MAX_HEALTH } from "./kartFbiRules.js";
import { POLICE_HITS_TO_DEFEAT } from "./kartThreatRules.js";
import "./pursuit-hud.css";

const notices = {
  detected: "TE DETECTARON · EVADÍ A LA PATRULLA",
  ram: "EMBESTIDA RECIBIDA · PERDISTE ENERGÍA",
  shot: "DISPARO RECIBIDO · PERDISTE ENERGÍA",
};

function PursuitEmblem({ resolved, werewolf }) {
  if (werewolf) return <svg className="nk-pursuit-emblem" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="29" stroke="currentColor" strokeOpacity=".35"/>
    <path d="m17 43 8-27-2 19-6 8Zm13 4 8-34-1 22-7 12Zm13-4 6-25 1 17-7 8Z" fill="currentColor"/>
  </svg>;
  return <svg className="nk-pursuit-emblem" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="30" stroke="currentColor" strokeOpacity=".25" />
    <circle className="nk-pursuit-orbit" cx="32" cy="32" r="26" stroke="currentColor" strokeWidth="2" strokeDasharray="28 9 3 9" />
    <path d="m32 13 15 7v14c0 10-15 17-15 17S17 44 17 34V20Z" stroke="currentColor" strokeWidth="1.5" fill="currentColor" fillOpacity=".07" />
    {resolved ? <path d="m23 32 6 6 12-13" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      : <><path d="m32 23 2.5 5.5 6 .6-4.5 4 1.2 6-5.2-3-5.2 3 1.2-6-4.5-4 6-.6Z" fill="currentColor" /><path d="M10 32H5m54 0h-5M32 5v5m0 44v5" stroke="currentColor" /></>}
  </svg>;
}

export default function PursuitHud({ state }) {
  const reinforcement = state.reinforcement;
  const vehicle = reinforcement?.phase === "active", incoming = reinforcement?.phase === "waiting";
  const army = (vehicle || incoming) && reinforcement.kind === "armyTank";
  const fbi = !vehicle && !incoming && state.fbiHealth > 0;
  const werewolf = state.werewolfHealth > 0;
  const health = werewolf ? state.werewolfHealth : vehicle ? reinforcement.health : fbi ? state.fbiHealth : state.policeHealth;
  const activeCount = [state.werewolfHealth, state.policeHealth, state.fbiHealth, vehicle ? health : 0].filter(value => value > 0).length;
  const maximum = werewolf ? WEREWOLF.health : vehicle ? reinforcement.maximum : fbi ? FBI_MAX_HEALTH : POLICE_HITS_TO_DEFEAT;
  const notice = werewolf || fbi || vehicle || incoming ? null : state.policeNotice, active = health > 0;
  const incomingName = army ? "EJÉRCITO" : "FBI";
  const resolved = !active && (notice?.kind === "escaped" || notice?.kind === "defeated");
  const curse = state.slowRemaining > 0;
  if (!active && !incoming && !resolved && !curse) return null;
  const defeated = notice?.kind === "defeated";
  const title = werewolf ? "HOMBRE LOBO" : incoming ? `${incomingName} EN CAMINO` : vehicle ? army ? "EJÉRCITO / TANQUE" : "FBI / INTERCEPTOR" : fbi ? "FBI / AGENTE HOSTIL" : resolved ? defeated ? "PATRULLA NEUTRALIZADA" : "PERSECUCIÓN EVADIDA" : state.policeVariant === "ice" ? "PATRULLA DE HIELO" : "EN PERSECUCIÓN";
  return <aside className="nk-threat-stack" aria-label="Amenazas activas">
    {(active || incoming || resolved) && <section className={`nk-pursuit-panel${werewolf ? " is-werewolf" : ""}${army ? " is-army" : ""}${incoming ? " is-incoming" : ""}${resolved ? " is-resolved" : ""}${notice?.kind === "ram" || notice?.kind === "shot" ? " is-hit" : ""}`} aria-label={title}>
      <svg className="nk-pursuit-frame" viewBox="0 0 340 116" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <path d="M14 1H339V101L325 115H1V15Z" stroke="currentColor" strokeOpacity=".5" />
        <path d="M1 30V15L15 1H76M264 115h61l14-14V85" stroke="currentColor" strokeWidth="2" />
        <path d="M18 7h40m224 102h40" stroke="currentColor" strokeOpacity=".45" />
      </svg>
      {!werewolf && <div className="nk-pursuit-beacons" aria-hidden="true"><i/><i/></div>}
      <PursuitEmblem resolved={resolved} werewolf={werewolf} />
      <div className="nk-pursuit-content">
        <div className="nk-pursuit-eyebrow"><span>CONTROL DE AMENAZAS</span><b>{incoming ? "REFUERZOS" : resolved ? "FIN" : activeCount > 1 ? `${String(activeCount).padStart(2, "0")} / ACTIVAS` : "01 / ACTIVA"}</b></div>
        <h2>{title}</h2>
        <div className="nk-pursuit-detail" key={notice?.id ?? "tracking"} role="status">
          {werewolf ? state.werewolfPhase === "kick" ? "¡PATADA! · GIRÁ O SALTÁ PARA ESQUIVAR" : "TE PERSIGUE · 3 IMPACTOS PARA VENCERLO" : incoming ? (reinforcement.remaining > 0 ? `LLEGAN EN ${Math.ceil(reinforcement.remaining)} S · PREPARATE` : "REFUERZOS APROXIMÁNDOSE") : vehicle ? army ? "TANQUE HOSTIL · EMBESTIDAS Y CAÑÓN" : "¡FREEZE! · VEHÍCULO ARMADO DEL FBI" : fbi ? "ALERTA POR ATROPELLOS · AGENTE ARMADO" : resolved ? defeated ? "1 IMPACTO · AMENAZA ELIMINADA" : "FUERA DE ALCANCE · SEGUÍ CORRIENDO" : notices[notice?.kind] ?? "PATRULLA HOSTIL · EVADÍ SUS ATAQUES"}
        </div>
        <div className="nk-pursuit-integrity">
          <span>{incoming ? "LLEGADA" : resolved ? "ESTADO" : fbi || werewolf ? "RESISTENCIA" : "BLINDAJE"}</span>
          {incoming ? <strong className="nk-pursuit-clear">{reinforcement.remaining > 0 ? `${Math.ceil(reinforcement.remaining)} S` : "EN CAMINO"}</strong> : resolved ? <strong className="nk-pursuit-clear">{defeated ? "NEUTRALIZADA" : "CONTACTO PERDIDO"}</strong> : <>
            <div className="nk-pursuit-bars" key={health} aria-label={`${health} impactos restantes`}>{Array.from({ length: maximum }, (_, i) => <i className={i < health ? "full" : ""} key={i}/>)}</div>
            <strong>{health}<small>/{maximum}</small></strong>
          </>}
        </div>
      </div>
    </section>}
    {curse && <div className="nk-curse-strip"><span className="nk-curse-symbol" aria-hidden="true">✦</span><span>HECHIZADO <small>VELOCIDAD REDUCIDA</small></span><strong>{state.slowRemaining.toFixed(1)} <small>s</small></strong></div>}
  </aside>;
}
