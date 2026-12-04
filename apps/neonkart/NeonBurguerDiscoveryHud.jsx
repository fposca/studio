import React from 'react';
import { NEONBURGUER_LOGO_URL } from './NeonBurguerLogo.js';
import './neonburguer-discovery.css';

export default function NeonBurguerDiscoveryHud({ notice, touchMode }) {
  if (!notice) return null;
  const beacon = notice.beacon;
  return <>
    {beacon && <div className={`nk-shop-beacon${beacon.offscreen ? ' is-offscreen' : ''}`} aria-hidden="true"
      style={{ left: `${beacon.x}%`, top: `${beacon.y}%` }}>
      <div className="nk-shop-beacon-label"><b>NEONBURGUER</b><span>{beacon.distance} m · TIENDA DE MEJORAS</span></div>
      <div className="nk-shop-beacon-light"><svg viewBox="0 0 48 48" style={{ transform: `rotate(${beacon.angle}deg)` }}>
        <path d="M24 6 7 23h10v18h14V23h10Z" fill="currentColor"/><path d="m13 23 11-11 11 11" fill="none" stroke="#fff8d4" strokeWidth="2"/>
      </svg></div>
    </div>}
    <aside className="nk-shop-discovery" role="status" aria-live="polite" aria-label="NeonBurguer, tienda de mejoras">
    <div className="nk-shop-discovery-heading"><i aria-hidden="true"/><span>9 DE JULIO / PARADA OPCIONAL</span></div>
    <img src={NEONBURGUER_LOGO_URL} alt="NeonBurguer" />
    <strong>Tu tienda de mejoras</strong>
    <p>Comprá motores, ruedas, armas y escudos con tus monedas. Las mejoras quedan guardadas.</p>
    <div className="nk-shop-discovery-route">
      <span className="nk-shop-discovery-distance" aria-hidden="true">{beacon ? `${beacon.distance} m` : "↗"}</span>
      <div><b>SEGUÍ LA BALIZA AL LOCAL</b><span>Entrá por AUTO NEON y frená en la ventanilla.</span></div>
    </div>
    <div className="nk-shop-discovery-controls">{touchMode
      ? <span>Al frenar: <b>ENTRAR AL LOCAL</b> o <b>ATENCIÓN RÁPIDA</b></span>
      : <span>Al frenar: <kbd>E</kbd> Entrar <i aria-hidden="true"/><kbd>B</kbd> Compra rápida</span>}
    </div>
    <small>También desde el menú · Parada en carrera: +8 s</small>
    <div className="nk-shop-discovery-time" aria-hidden="true"><i style={{ transform: 'scaleX(' + notice.remaining / notice.duration + ')' }}/></div>
  </aside></>;
}
