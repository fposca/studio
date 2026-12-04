import React from 'react';
import { getKartSkin } from './kartSkins.js';
import { NEONBURGUER_TOPICS } from './NeonBurguerDialogues.js';
import { shopProductThumbnail } from './NeonBurguerArt.js';
import './neonburguer-conversation.css';

function ServiceMark() {
  return <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path d="M9 21c0-8 6-13 15-13s15 5 15 13H9Z" fill="currentColor" opacity=".25"/>
    <path d="M9 21c0-8 6-13 15-13s15 5 15 13H9ZM8 27h32M10 33h28c0 5-5 7-14 7s-14-2-14-7Z" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="m17 15 1 1m6-3 1 1m6 2 1 1M10 27l7 4 7-4 7 4 7-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>;
}

function Arrow() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

function Speaker({ name, employee, skinId, subtitle }) {
  return <div className="nk-talk-speaker">
    <div className="nk-talk-avatar">{employee?<ServiceMark/>:<img src={getKartSkin(skinId).image} alt="" width="64" height="64"/>}</div>
    <div><span className="nk-talk-eyebrow">{subtitle}</span><strong>{name}</strong></div>
  </div>;
}

const TOPIC_NAMES = { motors:'Motores', wheels:'Ruedas', weapons:'Armamento', shields:'Escudos', savings:'Mis premios', advice:'Consejo rápido' };

export default function NeonBurguerConversation({ current, products, step, total, visitor, skinId, near, choices, touchMode = false, onBegin, onNext, onTopic, onCatalog, onDismiss }) {
  if(current) {
    const employee=current.speaker==='EMPLEADO';
    return <section className={'nk-talk'+(products.length?' has-products':'')} data-speaker={employee?'employee':'player'} aria-label="Conversación con el empleado">
      <header className="nk-talk-head">
        <Speaker name={current.speaker} employee={employee} skinId={skinId} subtitle={employee?'NEONBURGUER / ASESOR DEL GARAGE':'PILOTO / TU TURNO'}/>
        <div className="nk-talk-pagination"><span>{String(step+1).padStart(2,'0')} <i>/ {String(total).padStart(2,'0')}</i></span><div aria-hidden="true">{Array.from({length:total},(_,i)=><b key={i} className={i<=step?'is-read':''}/>)}</div></div>
        <button type="button" className="nk-talk-close" onClick={onDismiss} aria-label="Cerrar conversación y seguir en el local" title="Volver al local">×</button>
      </header>
      <div className="nk-talk-body" key={step+'-'+current.text}>
        <p className="nk-talk-text" aria-live="polite" aria-atomic="true">{current.text}</p>
        {products.length>0&&<div className="nk-talk-recommendations">
          <div className="nk-talk-section-label"><span>EN EL MOSTRADOR</span><span>{products.length} PRODUCTOS</span></div>
          <ul className="nk-talk-products" aria-label="Productos de esta conversación">
            {products.map(item=><li key={item.id}>
              <span className="nk-talk-category">{item.category}</span>
              <img src={shopProductThumbnail(item.id)} alt="" width="180" height="126"/>
              <strong>{item.name}</strong>
              <div className="nk-talk-price">{item.price}<span>MONEDAS</span></div>
            </li>)}
          </ul>
        </div>}
      </div>
      <footer className="nk-talk-actions nk-talk-actions-pair">
        <button type="button" className="nk-talk-secondary" onClick={onCatalog}>VER CATÁLOGO <kbd>B</kbd></button>
        <button type="button" className="nk-talk-primary" onClick={onNext}>{step===total-1?'ELEGIR TEMA':'CONTINUAR'} <Arrow/><kbd>E</kbd></button>
      </footer>
    </section>;
  }
  if(choices) return <section className="nk-talk nk-talk-topics" data-speaker="employee" aria-label="Temas para conversar">
    <header className="nk-talk-head">
      <Speaker name="Armemos tu próximo kart" employee subtitle="NEONBURGUER / ATENCIÓN PERSONAL"/>
      <button type="button" className="nk-talk-close" onClick={onDismiss} aria-label="Cerrar temas y seguir en el local">×</button>
    </header>
    <div className="nk-talk-body">
      <p className="nk-talk-topic-intro">Elegí un tema. Te cuento cómo funciona cada mejora.</p>
      <div className="nk-talk-topic-grid">{NEONBURGUER_TOPICS.map((topic,index)=>{
        const product=topic.lines.find(line=>line.products?.length)?.products[0];
        return <button type="button" key={topic.id} onClick={()=>onTopic(topic.lines)}>
          <div className="nk-talk-topic-art">{product?<img src={shopProductThumbnail(product)} alt="" width="72" height="54"/>:<span aria-hidden="true">✦</span>}</div>
          <div><small>{String(index+1).padStart(2,'0')} / CONSULTAR</small><strong>{TOPIC_NAMES[topic.id]||topic.label}</strong><span>{topic.label}</span></div>
          <Arrow/>
        </button>;
      })}</div>
    </div>
    <footer className="nk-talk-actions"><span className="nk-talk-footer-note">Mejoras para tu vehículo</span><button type="button" className="nk-talk-primary" onClick={onCatalog}>CATÁLOGO Y PRECIOS <Arrow/><kbd>E</kbd></button></footer>
  </section>;
  return <section className="nk-talk nk-talk-welcome" aria-label="Atención en NeonBurguer">
    <div className="nk-talk-welcome-icon"><ServiceMark/></div>
    <div className="nk-talk-welcome-copy"><span className="nk-talk-eyebrow">MOSTRADOR / {near?'EMPLEADO DISPONIBLE':visitor.actor}</span><strong>Tu próxima mejora empieza acá.</strong><p>{touchMode?'Hablá con el empleado o mirá las mejoras disponibles.':<>Hablá con el empleado o abrí la compra rápida con <kbd>B</kbd>.</>}</p></div>
    {touchMode&&<button type="button" className="nk-talk-secondary nk-talk-quick" onClick={onCatalog}>CATÁLOGO</button>}
    <button type="button" className="nk-talk-primary" onClick={onBegin}>{!touchMode&&<kbd>E</kbd>} HABLAR <Arrow/></button>
  </section>;
}
