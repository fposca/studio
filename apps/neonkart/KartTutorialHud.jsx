import React from 'react';
import { SchoolSuccess, SchoolNextObjective } from './KartSchoolFeedback.jsx';
import { ItemIcon } from './KartItemHud.jsx';
import { TUTORIAL_CARDS } from './kartTutorialLessons.js';
import { NEONBURGUER_LOGO_URL } from './NeonBurguerLogo.js';
import './kart-tutorial.css';

export default function KartTutorialHud({ tutorial, touchMode, game }) {
  if (!tutorial) return null;
  if (tutorial.phase === 'next') return <SchoolNextObjective tutorial={tutorial} touchMode={touchMode} game={game}/>;
  const step = tutorial.current, held = tutorial.held, complete = tutorial.phase === 'complete';
  return <div className={'nk-school ' + (held ? 'is-teaching' : complete ? 'is-celebrating' : 'is-practicing')}>
    {complete && <SchoolSuccess tutorial={tutorial}/>}
    {held && <div className="nk-school-camera" aria-hidden="true"><i/> CÁMARA GUIADA <span>{step.chapter}</span></div>}
    <aside className="nk-tutorial" aria-label="Clase guiada de Escuela Neon" key={step.id + (held ? '-explain' : '-practice')}>
      <div className="nk-tutorial-header"><span>ESCUELA NEON / {String(tutorial.index + 1).padStart(2, '0')}</span><b>{tutorial.index + 1}/{tutorial.total}</b></div>
      <div className="nk-tutorial-body">
        <small className="nk-school-chapter">{complete ? 'OBJETIVO CUMPLIDO · SEGUÍ PROBANDO' : held ? step.chapter : 'AHORA TE TOCA A VOS'}</small>
        {held && step.shopBrand && <img className="nk-school-shop-logo" src={NEONBURGUER_LOGO_URL} alt="NeonBurguer"/>}
        <h2>{step.title}</h2>
        {held && <p>{step.text}</p>}
        <p className="nk-school-controls">{complete && step.id === 'shop' ? 'Ya estás de vuelta en la largada. En 4 segundos veremos el próximo objetivo.' : step[touchMode ? 'touch' : 'desktop']}</p>
        {held && step.cards && <div className="nk-school-cards">
          {TUTORIAL_CARDS[step.cards].map(([icon, title, text]) => <article key={title}><ItemIcon type={icon}/><div><strong>{title}</strong><p>{text}</p></div></article>)}
        </div>}
        {!held && <div className="nk-school-goal"><span>{complete ? '✓ OBJETIVO CUMPLIDO' : 'OBJETIVO'}</span><strong>{step.goal}</strong>
          {step.id === 'footFight' && <small>{tutorial.flags.footShot ? '✓' : '○'} Disparo · {tutorial.flags.kick ? '✓' : '○'} Patada</small>}
          {step.id === 'mission' && !complete && <button type="button" onClick={() => game?.footMission.interact()}>ACTIVAR BALIZA <kbd>G</kbd></button>}
        </div>}
      </div>
      <footer>
        <div className="nk-tutorial-progress" aria-label={`${tutorial.completed} de ${tutorial.total} lecciones completadas`}>
          {tutorial.steps.map(s => <i key={s.id} className={s.done ? 'done' : s.id === step.id ? 'current' : ''} title={s.title}/>)}
        </div>
        {held ? <button className="nk-school-next" type="button" onClick={() => game?.tutorialDirector.action(step.info ? 'next' : 'begin')}>
          {step.info ? 'ENTENDIDO, SIGAMOS' : step.id === 'finish' ? 'INICIAR VUELTA LIBRE' : tutorial.practiceElapsed > 0 ? 'VOLVER A PRACTICAR' : 'PROBAR AHORA'} <span>→</span>
        </button> : <>
          <div className="nk-school-practice-hint">{complete ? 'Pr\u00f3ximo objetivo en ' + Math.ceil(tutorial.celebrationRemaining) + ' s' : 'Complet\u00e1 el objetivo a tu ritmo.'}</div>
          {!complete && <button className="nk-school-review" type="button" onClick={() => game?.tutorialDirector.action('review')}>Repasar con la c&aacute;mara</button>}
        </>}
        <small className="nk-school-safe">{held ? 'AUTO Y RELOJ PAUSADOS · AVANZÁ A TU RITMO' : 'AL LOGRARLO: 4 s PARA PROBAR Y PAUSA'}</small>
      </footer>
    </aside>
  </div>;
}
