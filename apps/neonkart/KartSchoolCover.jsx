import React from "react";
import "./kart-school-cover.css";

const LESSONS = [
  { id: "01", icon: "drive", title: "Dominá el kart", description: "Acelerá, girá y practicá los saltos." },
  { id: "02", icon: "box", title: "Descubrí los poderes", description: "Monedas, cajas y armas: aprendé a usarlas." },
  { id: "03", icon: "explore", title: "Explorá a pie", description: "Bajá del kart. Conocé las misiones y la tienda." },
];

function LessonIcon({ type }) {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {type === "drive" ? <><circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="3"/><path d="m4 14 9 1m6 0 9-1M16 19v9M8 10a10 10 0 0 1 16 0"/></>
      : type === "box" ? <><path d="m16 3 12 7v13l-12 7-12-7V10Zm0 14 12-7M16 17 4 10m12 7v13"/><path d="m10 6 12 7v6"/></>
      : <><circle cx="16" cy="16" r="12"/><path d="m21 11-3 7-7 3 3-7ZM16 4v3m0 18v3M4 16h3m18 0h3"/></>}
  </svg>;
}

export default function KartSchoolCover() {
  return <section className="nk-school-cover" aria-labelledby="nk-school-cover-title">
    <header className="nk-school-cover-welcome">
      <span className="nk-school-cover-eyebrow"><i aria-hidden="true"/> ACADEMIA DE PILOTOS / 00</span>
      <h2 id="nk-school-cover-title">Tu primera vuelta.<br/><em>A tu ritmo.</em></h2>
      <p>Neonboy te guía. Vos tomás el volante.</p>
      <div className="nk-school-cover-badges"><span>Sin enemigos</span><span>Práctica libre sin reloj</span><span>Práctica al atardecer</span></div>
    </header>
    <div className="nk-school-cover-program">
      <p>LO QUE VAS A APRENDER <span aria-hidden="true"/></p>
      <ol>
        {LESSONS.map(lesson => <li key={lesson.id}>
          <div className="nk-school-cover-lesson-top"><LessonIcon type={lesson.icon}/><span>{lesson.id}</span></div>
          <h3>{lesson.title}</h3><p>{lesson.description}</p>
        </li>)}
      </ol>
    </div>
  </section>;
}
