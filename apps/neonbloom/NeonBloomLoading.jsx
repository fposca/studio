import React from 'react';
import './neonbloom-loading.css';

const BRIEFINGS = [
  { title: ['NEON', 'BURGUER.'], label: 'LA NOCHE DEL LOCAL', description: 'Las persianas bajaron. La horda se quedó adentro.', mode: 'COMBATE A PIE', tip: 'Los barriles explotan. Usalos cuando varios zombis estén cerca.' },
  { title: ['EL', 'DEPÓSITO.'], label: 'EL ENCARGADO', description: 'Entre cajas y sombras, alguien sigue trabajando.', mode: 'COMBATE CERRADO', tip: 'El encargado anuncia su golpe. Salí del círculo antes del impacto.' },
  { title: ['LA', 'RECOLETA.'], label: 'BAJO LA LUNA', description: 'Atravesá los panteones. Algo enorme te espera al fondo.', mode: 'JEFE FINAL', tip: 'Guardá munición pesada para el gigante y esquivá sus marcas verdes.' },
  { title: ['BUENOS', 'AIRES.'], label: 'LA AVENIDA TOMADA', description: 'La 9 de Julio está tomada. Abrite paso hasta tu vehículo.', mode: 'A PIE + AL VOLANTE', tip: 'Después del Obelisco te espera tu vehículo. Atropellá zombis para sumar puntos.' },
  { title: ['CAMI', 'NITO.'], label: 'LA BOCA TOMADA', description: 'Las calles de colores ahora pertenecen a la horda.', mode: 'COMBATE A PIE', tip: 'Avanz? por el adoquinado y us? las esquinas para esquivar los ataques.' },
];
const STEPS = ['PERSONAJE', 'HORDA', 'EQUIPO', 'ESCENARIO'];

export function NeonBloomLoading({ snapshot, stage, hero, portrait, logo }) {
  const stageIndex = snapshot.loadingStage ?? snapshot.stage;
  const briefing = BRIEFINGS[stageIndex] || BRIEFINGS[0];
  const step = Math.max(0, Math.min(STEPS.length - 1, snapshot.loadingStep ?? 0));
  return <div className="bloom-overlay bloom-loading-overlay">
    <section className="bloom-loading-panel" aria-labelledby="bloom-loading-title" aria-busy="true" style={{ '--loading-accent': hero.accent }}>
      <div className="bloom-loading-masthead">
        <img src={logo} className="bloom-loading-logo" alt="Zombie Neon" width="1200" height="562" draggable="false" />
        <span className="bloom-loading-zone"><i aria-hidden="true" /> ZONA INFECTADA</span>
      </div>
      <div className="bloom-loading-layout">
        <div className="bloom-loading-copy">
          <p className="bloom-loading-chapter"><b>0{stageIndex + 1}</b><span>{briefing.label}</span></p>
          <h2 id="bloom-loading-title">{briefing.title[0]}<span>{briefing.title[1]}</span></h2>
          <p className="bloom-loading-description">{briefing.description}</p>
          <div className="bloom-loading-facts"><span><b>{String(stage.waves.length).padStart(2, '0')}</b> OLEADAS</span><i aria-hidden="true"/><span>{briefing.mode}</span></div>
        </div>
        <div className="bloom-loading-visual">
          <span className="bloom-loading-number" aria-hidden="true">0{stageIndex + 1}</span>
          <div className="bloom-loading-halo" aria-hidden="true" />
          <img className="bloom-loading-hero" src={portrait} alt="" width="768" height="960" draggable="false" />
          <div className="bloom-loading-agent"><span>PERSONAJE ELEGIDO</span><strong>{hero.name}</strong></div>
        </div>
      </div>
      <div className="bloom-loading-progress">
        <div className="bloom-loading-progress-head"><span><i aria-hidden="true"/> CARGANDO TU PARTIDA</span><b>ETAPA <strong>0{step + 1}</strong> / 04</b></div>
        <div className="bloom-loading-track" role="progressbar" aria-label="Preparación de la partida" aria-valuemin="0" aria-valuemax="4" aria-valuenow={step} aria-valuetext={`Etapa ${step + 1} de 4: ${STEPS[step].toLowerCase()}`}>
          {STEPS.map((label, index) => <span key={label} className={index < step ? 'is-done' : index === step ? 'is-active' : ''}><i /></span>)}
        </div>
        <ol className="bloom-loading-steps" aria-hidden="true">{STEPS.map((label, index) => <li key={label} className={index < step ? 'is-done' : index === step ? 'is-active' : ''}><span>{index < step ? '✓' : '0' + (index + 1)}</span>{label}</li>)}</ol>
        <p className="bloom-loading-notice" role="status" aria-live="polite">{snapshot.notice || 'Preparando el escenario…'}</p>
      </div>
      <div className="bloom-loading-tip"><span>PARA SOBREVIVIR</span><p>{briefing.tip}</p></div>
    </section>
  </div>;
}