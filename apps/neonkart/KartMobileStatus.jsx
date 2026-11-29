import React from 'react';
import { ItemIcon } from './KartItemHud.jsx';
export default function KartMobileStatus({ state, driverCamera }) {
  const active = state.policeHealth > 0, kind = state.policeNotice?.kind;
  const resolved = !active && ['escaped', 'defeated'].includes(kind);
  return <>
    <aside className={`nk-mobile-status${driverCamera ? '' : ' without-camera'}`} aria-label="Estado de carrera">
      {(active || resolved) && <div className={`nk-mobile-pursuit${resolved ? ' is-clear' : ''}`} role="status" aria-label={active ? `Patrulla en persecución. ${state.policeHealth} impacto para neutralizarla.` : kind === 'defeated' ? 'Patrulla neutralizada' : 'Persecución evadida'}>
        <span className="nk-mini-siren" aria-hidden="true"><i/><i/></span><b>{active ? 'PERSECUCIÓN' : kind === 'defeated' ? 'NEUTRALIZADA' : 'EVADIDA'}</b>{active && <span className="nk-mini-hits">{state.policeHealth}</span>}
      </div>}
      {state.slowRemaining > 0 && <div className="nk-mobile-curse" role="status"><span aria-hidden="true">✦</span><b>HECHIZADO</b><strong>{state.slowRemaining.toFixed(1)} s</strong></div>}
      {state.boostRemaining > 0 && <div className="nk-mobile-boost" role="status"><ItemIcon type="boost"/><b>TURBO</b><strong>{state.boostRemaining.toFixed(1)} s</strong></div>}
    </aside>
    {state.crateHint && <div className={`nk-mobile-crate${state.crateHint.ready ? ' is-ready' : ''}`}><ItemIcon/><span>{state.crateHint.ready ? 'RECOGÉ LA CAJA' : 'CAJA'}</span><b>{state.crateHint.distance} m</b></div>}
  </>;
}
