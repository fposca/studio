import React, { useEffect, useRef, useState } from 'react';
import { LockKeyhole, Check, X, ArrowUpRight } from 'lucide-react';
import { createPortal } from 'react-dom';
import KartCollectibleArt, { COLLECTIBLE_DESIGN } from './KartCollectibleArt.jsx';
import { COLLECTIBLES, POSTER_THRESHOLDS } from './KartCollectibles.js';
import './kart-collection.css';

const POSTERS = [
  { title: 'NEONBOY', subtitle: 'LA CIUDAD DESPIERTA', color: '#55f5e0', background: '#041b29', image: new URL('./assets/skins/portraits/original.webp', import.meta.url).href },
  { title: 'MAXIMUM', subtitle: 'LA VELOCIDAD ES TUYA', color: '#f5c357', background: '#201425', image: new URL('./assets/skins/portraits/fast.webp', import.meta.url).href },
  { title: 'UNIVERSO', subtitle: 'TODOS LOS MUNDOS', color: '#ec80ef', background: '#170a32', image: new URL('./assets/skins/portraits/icecream.webp', import.meta.url).href },
];

async function downloadPoster(poster, number) {
  const image = new Image(); image.src = poster.image;
  await image.decode();
  const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 1800;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 1200, 1800);
  gradient.addColorStop(0, poster.background); gradient.addColorStop(.65, '#07131f'); gradient.addColorStop(1, '#02070b');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1200, 1800);
  ctx.strokeStyle = poster.color; ctx.globalAlpha = .18;
  for (let i = -1100; i < 1800; i += 70) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1200, i + 600); ctx.stroke(); }
  ctx.globalAlpha = 1;
  const size = Math.max(930 / image.width, 1100 / image.height);
  const w = image.width * size, h = image.height * size;
  ctx.save(); ctx.shadowColor = poster.color; ctx.shadowBlur = 115;
  ctx.drawImage(image, (1200-w)/2, 315 + (1100-h)/2, w, h); ctx.restore();
  const veil = ctx.createLinearGradient(0, 700, 0, 1580);
  veil.addColorStop(0, 'rgba(2,7,11,0)'); veil.addColorStop(1, 'rgba(2,7,11,.94)');
  ctx.fillStyle = veil; ctx.fillRect(0, 700, 1200, 900);
  ctx.fillStyle = poster.color; ctx.fillRect(82, 92, 150, 7); ctx.fillRect(82, 1530, 1036, 5);
  ctx.font = 'bold 35px Arial'; ctx.letterSpacing = '8px'; ctx.fillText('NEONKART  /  COLECCION', 82, 158);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 143px Impact, Arial Black, sans-serif'; ctx.letterSpacing = '4px'; ctx.fillText(poster.title, 76, 1425);
  ctx.fillStyle = poster.color; ctx.font = 'bold 40px Arial'; ctx.letterSpacing = '5px'; ctx.fillText(poster.subtitle, 83, 1500);
  ctx.fillStyle = '#a2bec8'; ctx.font = 'bold 26px Arial'; ctx.letterSpacing = '4px'; ctx.fillText('NEONBOY UNIVERSE  /  POSTER 0' + number, 83, 1630);
  ctx.strokeStyle = poster.color; ctx.lineWidth = 3; ctx.strokeRect(36, 36, 1128, 1728);
  const link = document.createElement('a'); link.download = `NeonKart-NeonBoy-Poster-${number}.png`; link.href = canvas.toDataURL('image/png'); link.click();
}

export default function KartCollection({ collection }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState('city');
  const dialogRef = useRef(null), triggerRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    dialogRef.current?.querySelector('[data-collection-close]')?.focus();
    const close = event => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); } };
    window.addEventListener('keydown', close);
    return () => { window.removeEventListener('keydown', close); triggerRef.current?.focus(); };
  }, [open]);
  const ids = new Set(collection?.ids || []), count = collection?.count || 0;
  const item = COLLECTIBLES.find(value => value.id === selected) || COLLECTIBLES[0];
  const design = COLLECTIBLE_DESIGN[item.id], owned = ids.has(item.id);
  const index = COLLECTIBLES.indexOf(item), bonus = item.id === 'fbiCar' || item.id === 'armyTank';
  const nextPoster = POSTER_THRESHOLDS.find(value => value > count);
  const inspectItem = id => {
    setSelected(id);
    const modal = dialogRef.current;
    if (modal && modal.scrollTop > 150) {
      modal.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  };
  const focusWithin = event => {
    if (event.key !== 'Tab') return;
    const buttons = [...dialogRef.current.querySelectorAll('button:not(:disabled)')];
    const first = buttons[0], last = buttons.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };
  return <>
    <button ref={triggerRef} type="button" className="nk-collection-open" onClick={() => setOpen(true)}>
      <span>OBJETOS COLECCIONABLES</span><strong>{count}/{COLLECTIBLES.length}</strong><small>POSTERS {collection?.posters || 0}/3 &nbsp; VER INVENTARIO <ArrowUpRight size={14}/></small>
    </button>
    {open && createPortal(<div className="nk-collection-backdrop" onPointerDown={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section ref={dialogRef} className="nk-collection-modal" role="dialog" aria-modal="true" aria-label="Inventario de coleccionables" onKeyDown={focusWithin}>
        <header className="nk-collection-header">
          <div><small>NEONKART / COLECCIONABLES / SERIE 01</small><h2>EL ARCHIVO <em>NEON</em></h2><p>Una carrera. Una historia. Un objeto para recordarla.</p></div>
          <div className="nk-collection-total"><strong>{String(count).padStart(2, '0')}<span> / {COLLECTIBLES.length}</span></strong><small>PIEZAS REUNIDAS</small></div>
          <button type="button" className="nk-collection-close" data-collection-close onClick={() => setOpen(false)} aria-label="Cerrar inventario"><X size={20}/></button>
        </header>
        <div className="nk-collection-progress" role="progressbar" aria-label="Objetos reunidos" aria-valuenow={count} aria-valuemin={0} aria-valuemax={COLLECTIBLES.length}>{COLLECTIBLES.map(value => <span key={value.id} className={ids.has(value.id) ? 'is-filled' : ''} style={{ '--item-accent': COLLECTIBLE_DESIGN[value.id].color }}/>)}</div>
        <div className={`nk-collection-inspector ${owned ? 'is-owned' : 'is-locked'}`} style={{ '--item-accent': design.color, '--item-dark': design.dark }}>
          <div className="nk-collection-stage">
            <span className="nk-collection-stage-label">ARCHIVO / {String(index+1).padStart(2, '0')}</span>
            <div className="nk-collection-orbit"/><div className="nk-collection-plinth"/>
            <KartCollectibleArt key={item.id} id={item.id}/>
            <span className="nk-collection-stage-status">{owned ? <Check size={12}/> : <LockKeyhole size={12}/>} {owned ? 'EN TU COLECCIÓN' : 'VISTA PREVIA'}</span>
          </div>
          <div className="nk-collection-detail" aria-live="polite" aria-atomic="true">
            <span className="nk-collection-edition">{bonus ? 'TROFEO DE PERSECUCIÓN' : 'RECUERDO DE CIRCUITO'} <i/> {String(index+1).padStart(2, '0')} / {COLLECTIBLES.length}</span>
            <h3>{item.name}</h3><span className="nk-collection-material">{design.material}</span>
            <p>{design.detail}</p>
            <div className="nk-collection-origin"><span>PROCEDENCIA</span><strong>{design.place}</strong></div>
            <div className={`nk-collection-unlock ${owned ? 'is-owned' : ''}`}>
              {owned ? <Check size={20}/> : <LockKeyhole size={20}/>}
              <div><strong>{owned ? 'PIEZA CONSEGUIDA' : 'CÓMO CONSEGUIRLA'}</strong><p>{owned ? 'Guardada en tu inventario. Cuenta para desbloquear los posters de NeonBoy.' : bonus ? `Derrotá ${item.id === 'fbiCar' ? 'al FBI' : 'al ejército'} durante un desafío opcional a pie.` : `Completá las etapas del desafío opcional a pie en ${design.place}.`}</p></div>
            </div>
          </div>
        </div>
        <div className="nk-collection-grid-heading"><h3>LAS {COLLECTIBLES.length} PIEZAS</h3><p>Seleccioná una pieza para verla en detalle.</p></div>
        <div className="nk-collection-grid">{COLLECTIBLES.map((value, itemIndex) => {
          const hasItem = ids.has(value.id), itemDesign = COLLECTIBLE_DESIGN[value.id];
          return <article key={value.id} className={`${hasItem ? 'is-owned' : 'is-locked'} ${item.id === value.id ? 'is-selected' : ''}`} style={{ '--item-accent': itemDesign.color, '--item-dark': itemDesign.dark }}>
            <button type="button" onClick={() => inspectItem(value.id)} aria-pressed={item.id === value.id} aria-label={`${value.name}. ${hasItem ? 'Conseguido' : 'Bloqueado'}. Ver detalle.`}>
              <div className="nk-collection-card-top"><span>{String(itemIndex+1).padStart(2, '0')}</span><span className="nk-collection-card-state">{hasItem ? <Check size={12}/> : <LockKeyhole size={12}/>} {hasItem ? 'OBTENIDO' : 'PENDIENTE'}</span></div>
              <div className="nk-collection-card-art"><KartCollectibleArt id={value.id}/></div>
              <div className="nk-collection-card-copy"><small>{['fbiCar', 'armyTank'].includes(value.id) ? 'BONUS / PERSECUCIÓN' : itemDesign.place}</small><strong>{value.name}</strong></div>
            </button>
          </article>;
        })}</div>
        <div className="nk-collection-posters"><div className="nk-collection-poster-heading"><div><small>RECOMPENSAS DE COLECCIÓN</small><h3>POSTERS DE NEONBOY <span>{collection?.posters || 0}/3</span></h3></div><p>{nextPoster ? `${nextPoster - count} objetos más para el próximo poster.` : 'Colección completa. Los tres posters son tuyos.'}</p></div><p>Reuní 5, 10 y 15 piezas para desbloquear las ediciones descargables en PNG.</p><div className="nk-collection-poster-grid">{POSTERS.map((poster, posterIndex) => {
          const unlocked = count >= POSTER_THRESHOLDS[posterIndex];
          return <article key={poster.title} style={{ '--poster-accent': poster.color, '--poster-background': poster.background }} className={unlocked ? 'is-unlocked' : ''}>
            <div className="nk-poster-art"><img src={poster.image} alt=""/><span>NEONKART / POSTER 0{posterIndex+1}</span><strong>{unlocked ? poster.title : 'BLOQUEADO'}</strong><small>{unlocked ? poster.subtitle : `${POSTER_THRESHOLDS[posterIndex]} OBJETOS`}</small></div>
            <button type="button" disabled={!unlocked} onClick={() => downloadPoster(poster, posterIndex+1)}>{unlocked ? <ArrowUpRight size={14}/> : <LockKeyhole size={14}/>} DESCARGAR PNG</button>
          </article>;
        })}</div></div>
      </section>
    </div>, document.fullscreenElement || document.body)}
  </>;
}
