import React, { useEffect, useRef } from 'react';
import { ItemIcon } from './KartItemHud.jsx';
import { TUTORIAL_CARDS } from './kartTutorialLessons.js';
import './kart-school-feedback.css';

const sparks = Array.from({ length: 18 }, (_, i) => {
  const angle = i * Math.PI / 9, radius = i % 2 ? 135 : 185;
  return { '--spark-x': Math.round(Math.cos(angle) * radius) + 'px',
    '--spark-y': Math.round(Math.sin(angle) * radius) + 'px',
    '--spark-delay': i % 5 * 45 + 'ms', color: i % 3 ? '#ffe292' : '#91f4e2' };
});

function SchoolMedal() {
  return <svg className="nk-school-medal" viewBox="0 0 96 106" aria-hidden="true">
    <path d="M25 67 18 103 38 92 48 105 52 72M54 72 66 105 76 91 92 98 77 63" fill="#208f99" stroke="#7ce5d4" strokeWidth="2"/>
    <path d="m48 4 31 13 13 31-13 31-31 13-31-13L4 48l13-31Z" fill="#b47b2c" stroke="#ffe9ab" strokeWidth="2"/>
    <circle cx="48" cy="48" r="32" fill="#142c3b" stroke="#f5cb73" strokeWidth="3"/>
    <circle cx="48" cy="48" r="26" fill="none" stroke="#f5cb7355" strokeDasharray="2 5"/>
    <path d="m48 25 7 15 17 2-12 12 3 17-15-8-15 8 3-17-12-12 17-2Z" fill="#ffe9a2" stroke="#fff8d8" strokeWidth="1.5"/>
  </svg>;
}

export function SchoolSuccess({ tutorial }) {
  if (tutorial.celebrationRemaining <= 0) return null;
  return <div className="nk-school-success" key={tutorial.completionSerial}>
    <div className="nk-school-sparks" aria-hidden="true">{sparks.map((style, i) => <span key={i} style={style}>&#9733;</span>)}</div>
    <div className="nk-school-success-card">
      <SchoolMedal/>
      <div className="nk-school-success-copy" role="status">
        <small>ESCUELA NE&Oacute;N <i/> OBJETIVO SUPERADO</small>
        <h2>&iexcl;Felicitaciones!</h2>
        <p>{tutorial.current.title}</p>
        <div className="nk-school-success-stars" aria-hidden="true">&#9733; &#9733; &#9733;</div>
      </div>
      <div className="nk-school-success-bottom" aria-hidden="true">
        <span>Pr&oacute;ximo objetivo en <b>{Math.ceil(tutorial.celebrationRemaining)} s</b></span>
        <small>SEGU&Iacute; PROBANDO</small>
        <div className="nk-school-success-rail"><i style={{ transform: 'scaleX(' + tutorial.celebrationRemaining / tutorial.transitionDuration + ')' }}/></div>
      </div>
    </div>
  </div>;
}

export function SchoolNextObjective({ tutorial, touchMode, game }) {
  const button = useRef(null), dialog = useRef(null);
  const step = tutorial.nextStep;
  useEffect(() => {
    const previous = document.activeElement;
    button.current?.focus({ preventScroll: true });
    return () => { if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, []);
  if (!step) return null;
  const trapFocus = event => {
    if (event.key !== 'Tab') return;
    const nodes = [...dialog.current.querySelectorAll('button,summary,[tabindex="0"]')];
    const first = nodes[0], last = nodes.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  return <div className="nk-school-intermission" onKeyDown={trapFocus}>
    <section className="nk-school-next-card" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="nk-school-next-title" aria-describedby="nk-school-next-goal">
      <header><span>ESCUELA NE&Oacute;N <b>{String(tutorial.nextNumber).padStart(2, '0')} / {tutorial.total}</b></span><small><i/> JUEGO EN PAUSA</small></header>
      <div className="nk-school-next-content">
        <div className="nk-school-next-kicker"><span>PR&Oacute;XIMO OBJETIVO</span><b>{step.chapter}</b></div>
        <h2 id="nk-school-next-title">{step.title}</h2>
        <p className="nk-school-next-description">{step.text}</p>
        <div className="nk-school-next-target">
          <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="6"/><path d="M16 1v9M16 22v9M1 16h9M22 16h9"/></svg>
          <div><small>PARA COMPLETARLO</small><strong id="nk-school-next-goal">{step.goal}</strong></div>
        </div>
        <p className="nk-school-next-controls"><b>{touchMode ? 'CONTROLES T\u00c1CTILES' : 'TUS CONTROLES'}</b>{step[touchMode ? 'touch' : 'desktop']}</p>
        {tutorial.briefings.map(lesson => <details className="nk-school-next-briefing" key={lesson.id} open>
          <summary>{lesson.title}</summary>
          <p>{lesson.text}</p>
          <p>{lesson[touchMode ? 'touch' : 'desktop']}</p>
          {lesson.cards && <div className="nk-school-next-items">{TUTORIAL_CARDS[lesson.cards].map(([icon, title, text]) =>
            <article key={title}><ItemIcon type={icon}/><div><strong>{title}</strong><p>{text}</p></div></article>)}</div>}
        </details>)}
        <div className="nk-school-last-goal"><span aria-hidden="true">&#10003;</span><p><small>YA LO LOGRASTE</small>{tutorial.current.title}</p></div>
      </div>
      <footer>
        <button ref={button} type="button" onClick={() => game?.tutorialDirector.action('startNext')}><span aria-hidden="true">&#9654;</span> {step.id === 'finish' ? 'COMENZAR VUELTA LIBRE' : 'COMENZAR PRUEBA'} <span aria-hidden="true">&#8594;</span></button>
        <small>El kart y el reloj esperan tu clic. Sin apuro.</small>
      </footer>
    </section>
  </div>;
}
