import React from 'react';
import './kart-onfoot.css';
import { getFootVehicle } from './kartOnFootRules.js';
import { COLLECTIBLES } from './KartCollectibles.js';

export default function KartOnFootHud({ state, game }) {
  const vehicle = getFootVehicle(state.skinId);
  if (!vehicle || state.mode !== 'race') return null;
  const mission = state.footMission;
  const combat = state.combat;
  const reward = COLLECTIBLES.find(item => item.id === state.circuit);
  return <>
    {mission?.available && !combat?.active && !(state.onFoot && mission.near) && <aside className={'nk-foot-mission' + (state.onFoot ? ' is-walking' : '')} aria-label="Desafio opcional a pie">
      <div className="nk-foot-mission-top"><span>DESAFÍO OPCIONAL / {mission.name}</span><b>{mission.reward}</b></div>
      <strong>{mission.firstObjective}</strong>
      <small>Premio: {reward?.name}. Al iniciarlo, la carrera pasa a modo supervivencia.</small>
      <small>{state.onFoot ? mission.near ? 'Estás junto a la baliza: pulsá G una vez para empezar ahora.' : 'Baliza a ' + (Number.isFinite(mission.distance) ? mission.distance : '-') + ' m. Acercate caminando para activar el desafío.' : 'Bajá del vehículo con E y acercate a la baliza.'}</small>
    </aside>}
    {mission?.available && state.onFoot && mission.near && !combat?.active && <div className="nk-foot-interact" role="status">
      <span>DESAFÍO LISTO / {mission.name}</span>
      <strong>{mission.firstObjective}</strong>
      <small>PREMIO: {reward?.name}</small>
      <button type="button" onClick={() => game?.footMission.interact()} aria-label="Pulsar G o hacer clic para iniciar el desafío ahora"><kbd>G</kbd> INICIAR AHORA</button>
    </div>}
    {combat?.active && <aside className="nk-foot-mission is-walking nk-combat-challenge" aria-label="Desafio de combate">
      <div className="nk-foot-mission-top"><span>DESAFÍO / {mission?.name}</span><b>{combat.completed ? 'COMPLETADO' : `${combat.stageIndex + 1}/${combat.stages}`}</b></div>
      <strong>{combat.completed ? `OBJETO: ${reward?.name}` : combat.objective}</strong>
      <small>{combat.completed ? 'Coleccionable guardado. Seguí sobreviviendo o volvé al menú.' : (combat.count + '/' + combat.target + ' bajas válidas / ' + (combat.weapon === 'any' ? 'Usá cualquier arma o patadas a pie.' : 'A pie y con el arma indicada.'))}</small>
      <small>{state.circuit === 'space' || state.circuit === 'infernal' ? 'Sin patrullas ni refuerzos en este mundo.' : combat.kills >= 4 ? 'Alerta activa: policía, FBI y ejército pueden perseguirte.' : 'Al superar 3 bajas, llega la patrulla. Derribarla llama al FBI; luego llega el ejército.'}</small>
      {!combat.completed && <div className="nk-foot-mission-meter"><i style={{width: `${Math.round(combat.count / Math.max(1, combat.target) * 100)}%`}}/></div>}
    </aside>}
    {state.onFoot && <>
      <div className="nk-foot-crosshair" aria-hidden="true"><i/><i/><i/><i/><b/></div>
      <aside className="nk-foot-status" aria-label="Modo a pie">
        <small>{vehicle.actor} / EXPLORACIÓN</small><strong>A PIE <span>{state.cameraMode === 'foot-first' ? '1ra PERSONA' : '3ra PERSONA'}</span></strong>
        <div><i/> {vehicle.parked} <b>{state.kartDistance} m</b></div>
        <p>{state.tutorial ? 'Escuela Neon: practicá a tu ritmo. El kart te espera donde lo dejaste.' : combat?.active ? 'Desafio libre: podés subir y bajar. La carrera ya no te elimina.' : `La carrera sigue. Volvé ${vehicle.to} para completar las vueltas.`}</p>
      </aside>
    </>}
    {state.shopHint !== 'ready' && <div className={'nk-foot-actions' + (state.onFoot ? ' is-walking' : '')}>
      {state.onFoot && <button type="button" className="nk-foot-kick" onClick={() => game?.onFoot.attackWith('kick')}><span>PATADA</span><kbd>K</kbd></button>}
      <button type="button" className="nk-foot-enter" onClick={() => game?.onFoot.toggle()} disabled={state.onFoot && !state.canEnterKart}
        title={state.onFoot ? `Acercate ${vehicle.to} para subir` : 'Baja para explorar y combatir a pie'}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M10 4H4v16h6M12 8l5 4-5 4M7 12h13"/></svg>
        <span>{state.onFoot ? state.canEnterKart ? `SUBIR ${vehicle.to.toUpperCase()}` : `${vehicle.name} A ${state.kartDistance} m` : `BAJAR ${vehicle.from.toUpperCase()}`}</span><kbd>E</kbd>
      </button>
    </div>}
  </>;
}
