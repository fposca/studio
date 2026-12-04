import React, { useEffect, useRef } from 'react';
import { BloomIcon } from './NeonBloomHUD.jsx';
import { STAGES } from './NeonBloomData.js';
import './neonbloom-victory.css';

const REPORTS = [
  { place: 'NEONBURGUER', outcome: 'DESPEJADO.', copy: 'Sobreviviste al último turno. El depósito sigue a oscuras.', next: 'El encargado te espera entre las cajas.' },
  { place: 'EL DEPÓSITO', outcome: 'DESPEJADO.', copy: 'El encargado cayó. La noche todavía tiene otros planes.', next: 'Cruzá el cementerio. Enfrentá al gigante.' },
  { place: 'RECOLETA', outcome: 'DESPEJADA.', copy: 'El gigante cayó. Esta vez, los muertos se quedan acá.', next: 'La avenida está tomada. Abrite paso hasta la salida.' },
  { place: 'BUENOS AIRES', outcome: 'DESPEJADA.', copy: 'La avenida resistió, pero La Boca está tomada por otra horda.', next: 'Seguí la calle de Caminito hasta la salida.' },
  { place: 'CAMINITO', outcome: 'DESPEJADO.', copy: 'Sobreviviste a las hordas de La Boca y liberaste Caminito.', next: 'Volvé a entrar con otro NeonBoy y superá tu puntaje.' },
];
const ROUTE = ['NEONBURGUER', 'DEPÓSITO', 'RECOLETA', 'BUENOS AIRES', 'CAMINITO'];
const number = value => Number(value || 0).toLocaleString('es-AR');
const pad = value => String(value).padStart(2, '0');
function Check({ className = '' }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>;
}

export function NeonBloomVictory({ snapshot, stage, hero, portrait, logo, onContinue, onMenu }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  const index = snapshot.stage;
  const report = REPORTS[index] || REPORTS[0];
  const next = STAGES[index + 1];
  return <dialog ref={dialog} className="bloom-victory-overlay" aria-labelledby="bloom-victory-title" aria-describedby="bloom-victory-description" onCancel={event => event.preventDefault()}>
    <section className="bloom-victory-panel">
      <header className="bloom-victory-header">
        <img src={logo} alt="Zombie Neon" width="1200" height="562" draggable="false"/>
        <span className="bloom-victory-status"><Check/> MISIÓN CUMPLIDA</span>
      </header>
      <div className="bloom-victory-main">
        <div className="bloom-victory-report">
          <p className="bloom-victory-chapter"><span>{pad(index + 1)} / {pad(STAGES.length)}</span> ESCENARIO COMPLETADO</p>
          <h2 id="bloom-victory-title">{report.place}<span>{report.outcome}</span></h2>
          <p id="bloom-victory-description">{report.copy}</p>
          <dl className="bloom-victory-score"><dt>PUNTAJE TOTAL</dt><dd>{number(snapshot.score)}<small>PTS</small></dd></dl>
          <dl className="bloom-victory-stats">
            <div><dt><BloomIcon name="target"/> OLEADAS</dt><dd>{pad(stage.waves.length)}<small> / {pad(stage.waves.length)}</small><Check/></dd></div>
            <div><dt><span className="bloom-victory-coin" aria-hidden="true">N</span> RECOLECTADAS</dt><dd>{number(snapshot.stageCoins)}<small> / {number(snapshot.stageCoinTotal)}</small></dd></div>
            <div><dt><BloomIcon name="pulse"/> VIDA RESTANTE</dt><dd>{Math.ceil(snapshot.hp)}<small> / {snapshot.maxHp || 100}</small></dd></div>
          </dl>
        </div>
        <div className="bloom-victory-art" style={{ '--victory-accent': hero.accent }}>
          <div className="bloom-victory-orbit" aria-hidden="true"/>
          <span className="bloom-victory-number" aria-hidden="true">{pad(index + 1)}</span>
          <img className="bloom-victory-portrait" src={portrait} alt="" width="768" height="960" draggable="false"/>
          <span className="bloom-victory-seal" aria-hidden="true"><Check/></span>
          <div className="bloom-victory-identity"><span>SUPERVIVIENTE</span><strong>{hero.name}</strong><i aria-hidden="true"/></div>
        </div>
      </div>
      <ol className="bloom-victory-route" aria-label="Ruta de escenarios">
        {ROUTE.map((name, position) => <li key={name} className={position === index ? 'is-complete' : position === index + 1 ? 'is-next' : ''} aria-current={position === index ? 'step' : undefined}><span>{position === index ? <Check/> : pad(position + 1)}</span><b>{name}</b>{position === index && <small>COMPLETADO</small>}{position === index + 1 && <small>SIGUIENTE</small>}</li>)}
      </ol>
      <footer className="bloom-victory-footer">
        <div className="bloom-victory-destination"><span>{next ? 'PRÓXIMO DESTINO' : 'LA NOCHE ES TUYA'}</span><strong>{next?.name || 'HASTA LA PRÓXIMA HORDA.'}</strong><p>{report.next}</p></div>
        <div className="bloom-victory-actions">
          <button type="button" className="bloom-victory-continue" onClick={next ? onContinue : onMenu} autoFocus><span>{next ? 'IR A ' + next.name : 'VOLVER A JUGAR'}</span><BloomIcon name="arrow"/></button>
          {next && <button type="button" className="bloom-victory-menu" onClick={onMenu}>VOLVER AL MENÚ</button>}
        </div>
      </footer>
    </section>
  </dialog>;
}