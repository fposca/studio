import React, { useEffect, useRef } from 'react';
import { BloomIcon } from './NeonBloomHUD.jsx';
import './neonbloom-defeat.css';

export function NeonBloomDefeat({ snapshot, stage, hero, portrait, logo, onRetry, onMenu }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  const wave = Math.min(snapshot.wave + 1, stage.waves.length);
  return <dialog ref={dialog} className="bloom-defeat-overlay" aria-labelledby="bloom-defeat-title" aria-describedby="bloom-defeat-description" onCancel={event => event.preventDefault()}>
    <section className="bloom-defeat-panel">
      <div className="bloom-defeat-art" style={{ '--defeat-accent': hero.accent }}>
        <img className="bloom-defeat-logo" src={logo} alt="Zombie Neon" width="1200" height="562" draggable="false"/>
        <div className="bloom-defeat-orbit" aria-hidden="true"/>
        <span className="bloom-defeat-art-word" aria-hidden="true">K.O.</span>
        <img className="bloom-defeat-portrait" src={portrait} alt="" width="768" height="960" draggable="false"/>
        <div className="bloom-defeat-identity"><span>COMBATIENTE</span><strong>{hero.name}</strong><div><BloomIcon name="pulse"/><span>FUERA DE COMBATE</span><b>0<small>%</small></b></div></div>
      </div>
      <div className="bloom-defeat-report">
        <div className="bloom-defeat-topline"><span><i/> INTENTO TERMINADO</span><span>ESC. {String(snapshot.stage + 1).padStart(2, '0')}</span></div>
        <div className="bloom-defeat-heading"><h2 id="bloom-defeat-title">FIN DEL<span>COMBATE.</span></h2><p id="bloom-defeat-description">La noche sigue. Vos tenés otra oportunidad.</p></div>
        <div className="bloom-defeat-location"><BloomIcon name="map"/><span>{stage.name}</span><span className="bloom-defeat-location-line" aria-hidden="true"/></div>
        <dl className="bloom-defeat-stats">
          <div className="bloom-defeat-score"><dt>PUNTAJE TOTAL</dt><dd>{snapshot.score.toLocaleString('es-AR')}<small>PTS</small></dd></div>
          <div className="bloom-defeat-wave"><dt>OLEADA ALCANZADA</dt><dd>{String(wave).padStart(2, '0')}<small>/ {String(stage.waves.length).padStart(2, '0')}</small></dd><div className="bloom-defeat-steps" aria-hidden="true">{stage.waves.map((_, index) => <i key={index} className={index < wave - 1 ? 'done' : index === wave - 1 ? 'current' : ''}/>)}</div></div>
        </dl>
        <div className="bloom-defeat-actions">
          <button type="button" className="bloom-defeat-retry" onClick={onRetry} autoFocus><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9a8 8 0 1 1 0 6M4 3v6h6"/></svg><span>REINTENTAR</span><BloomIcon name="arrow"/></button>
          <button type="button" className="bloom-defeat-menu" onClick={onMenu}><BloomIcon name="arrow"/><span>VOLVER AL MENÚ</span></button>
        </div>
        <p className="bloom-defeat-note"><span aria-hidden="true">↳</span> Reintentás desde el inicio de este escenario.</p>
      </div>
      <footer className="bloom-defeat-footer"><span>NEONBOY UNIVERSE</span><span>LA HORDA NO DESCANSA <i aria-hidden="true"/></span></footer>
    </section>
  </dialog>;
}
