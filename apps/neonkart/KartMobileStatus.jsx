import React from 'react';
import { ItemIcon } from './KartItemHud.jsx';
export default function KartMobileStatus({ state, driverCamera }) {
  const active = state.policeHealth > 0, kind = state.policeNotice?.kind;
  const reinforcement = state.reinforcement, incoming = reinforcement?.phase === 'waiting', pursuing = reinforcement?.phase === 'active';
  const army = reinforcement?.kind === 'armyTank', reinforcementName = army ? 'EJÉRCITO' : 'FBI';
  const resolved = !active && !incoming && !pursuing && ['escaped', 'defeated'].includes(kind);
  return <>
    <aside className={`nk-mobile-status${driverCamera ? '' : ' without-camera'}`} aria-label="Estado de carrera">
      {(incoming || pursuing) && <div className={`nk-mobile-pursuit${army ? ' is-army' : ''}`} role="status"
        aria-label={incoming ? `${reinforcementName} en camino: ${Math.ceil(reinforcement.remaining)} segundos` : `${reinforcementName}: ${reinforcement.health} impactos restantes`}>
        <span className="nk-mini-siren" aria-hidden="true"><i/><i/></span>
        <b>{incoming ? `${reinforcementName} LLEGA` : army ? 'EJÉRCITO' : 'FBI · AUTO'}</b>
        <span className="nk-mini-hits">{incoming ? `${Math.ceil(reinforcement.remaining)} s` : `${reinforcement.health}/${reinforcement.maximum}`}</span>
      </div>}
      {state.werewolfHealth > 0 && <div className="nk-mobile-pursuit is-werewolf" role="status" aria-label={`Hombre lobo: ${state.werewolfHealth} impactos restantes`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m3 20 6-17-2 13-4 4Zm7 1 6-19-2 14-4 5Zm7-1 5-16-1 12-4 4Z"/></svg>
        <b>{state.werewolfPhase === 'kick' ? '¡PATADA!' : 'HOMBRE LOBO'}</b><span className="nk-mini-hits">{state.werewolfHealth}/3</span>
      </div>}
      {state.fbiHealth > 0 && <div className="nk-mobile-pursuit" role="status" aria-label={`FBI: ${state.fbiHealth} impactos restantes`}>
        <span className="nk-mini-siren" aria-hidden="true"><i/><i/></span><b>FBI · AGENTE</b><span className="nk-mini-hits">{state.fbiHealth}/6</span>
      </div>}
      {(active || resolved) && <div className={`nk-mobile-pursuit${resolved ? ' is-clear' : ''}`} role="status" aria-label={active ? `Patrulla en persecución. ${state.policeHealth} impacto para neutralizarla.` : kind === 'defeated' ? 'Patrulla neutralizada' : 'Persecución evadida'}>
        <span className="nk-mini-siren" aria-hidden="true"><i/><i/></span><b>{active ? state.policeVariant === 'ice' ? 'POLICÍA DE HIELO' : 'PERSECUCIÓN' : kind === 'defeated' ? 'NEUTRALIZADA' : 'EVADIDA'}</b>{active && <span className="nk-mini-hits">{state.policeHealth}</span>}
      </div>}
      {state.slowRemaining > 0 && <div className="nk-mobile-curse" role="status"><span aria-hidden="true">✦</span><b>HECHIZADO</b><strong>{state.slowRemaining.toFixed(1)} s</strong></div>}
      {state.boostRemaining > 0 && <div className="nk-mobile-boost" role="status"><ItemIcon type="boost"/><b>TURBO</b><strong>{state.boostRemaining.toFixed(1)} s</strong></div>}
    </aside>
    {state.crateHint && <div className={`nk-mobile-crate${state.crateHint.ready ? ' is-ready' : ''}`}><ItemIcon/><span>{state.crateHint.ready ? 'RECOGÉ LA CAJA' : 'CAJA'}</span><b>{state.crateHint.distance} m</b></div>}
  </>;
}
