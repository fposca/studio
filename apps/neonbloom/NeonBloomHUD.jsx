import React from 'react';
import { ADVANCED_WEAPON_IDS } from './NeonBloomData.js';

export function BloomIcon({ name, className = '' }) {
  const shapes = {
    camera: <><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="12" cy="12" r="3.5"/><path d="M7 5l1-2h8l1 2"/></>,
    pause: <><path d="M8 5v14M16 5v14" strokeWidth="3"/></>,
    volume: <><path d="M3 9v6h4l5 4V5L7 9H3Z"/><path d="M16 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12"/></>,
    volumeOff: <><path d="M3 9v6h4l5 4V5L7 9H3Z"/><path d="m16 9 5 6m0-6-5 6"/></>,
    pulse: <><path d="M3 12h4l3-7 4 14 3-7h4"/><path d="M4 5H2v14h2M20 5h2v14h-2" opacity=".35"/></>,
    target: <><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></>,
    map: <><path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2V5Z"/><path d="M9 3v16M15 5v16"/></>,
    arrow: <><path d="M4 12h15m-6-6 6 6-6 6"/></>,
    orb: <><circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-35 12 12)"/><ellipse cx="12" cy="12" rx="5" ry="10" transform="rotate(-35 12 12)"/></>,
    spark: <><path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/></>,
    chevron: <><path d="m9 5 7 7-7 7"/></>,
    skull: <><path d="M5 14a9 9 0 1 1 14 0l-2 1v5H7v-5l-2-1Z"/><circle cx="9" cy="10" r="1"/><circle cx="15" cy="10" r="1"/><path d="M11 20v-3m3 3v-3"/></>,
  };
  return <svg className={'bloom-icon '+className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name] || shapes.spark}</svg>;
}

function WeaponGlyph({ type }) {
  const parts={
    pistol:<><path d="M10 8h43v9H31l-4 13H15l4-13h-9V8Z"/><path d="M14 12h35M18 23l8 2"/></>,
    shotgun:<><path d="M3 19h13l7-6h35v6H28l-8 6H8l-5-6Z"/><path d="M28 13V9h31M33 13v6m7-6v6m7-6v6"/></>,
    rocketLauncher:<><path d="M7 10h45l7 4v6l-7 4H7V10Z"/><path d="M12 10v14m36-14v14M25 24v7h8v-7M25 10V5h12v5"/></>,
    grenade:<><path d="M28 10h8l5 7v10l-5 5h-9l-5-5V17l6-7ZM28 10V6h7v4M27 4h10l6 10v13M23 18h17M23 23h17M25 28h14M28 13v17m7-17v17"/><ellipse cx="24" cy="8" rx="3" ry="4"/></>,
    flamethrower:<><path d="M7 15h38v8H7zM40 13h19v6H40M12 23v8h8v-8M22 23v8h7v-8M50 11l8-4M56 5l3 2"/><path d="M12 9h18v6H12z"/></>,
    chainsaw:<><path d="M6 14h30v12H6zM35 16h20v8H35M9 26v5h10v-5M22 14V8h13v6"/><path d="M38 14l3-4 3 4 3-4 3 4 3-4 3 4M38 26l3 4 3-4 3 4 3-4 3 4"/></>,
    machineGun:<><path d="M5 12h34v10H5zM38 14h21v5H38M12 22v8h10v-8M27 22v8h8v-8M11 12V8h20v4"/><circle cx="29" cy="27" r="5"/></>,
    laser:<><path d="M5 9l5-4h30l7 5v15l-7 4H10l-5-5V9ZM12 29v4h9v-4M10 10h27M10 24h27M15 5V2h18v3"/><ellipse cx="45" cy="17" rx="6" ry="10"/><path d="M51 13h12M51 17h12M51 21h12M14 14h13v6H14z"/></>,
  };
  return <svg className="bloom-weapon-glyph" viewBox="0 0 64 34" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">{parts[type]||parts.pistol}</svg>;
}

export function BloomStatus({ snapshot, stage }) {
  return <div className="bloom-status" aria-label="Estado de la partida">
    <div className="bloom-score"><span>{stage.caption}</span><div><strong className="nk-score-total-pop" key={snapshot.score}>{snapshot.score.toLocaleString('es-AR')}</strong><small>PTS</small></div><small className="bloom-currency">N {snapshot.balance||0} <span>{snapshot.stageCoins||0}/{snapshot.stageCoinTotal||0} EN ESTE ESCENARIO</span></small></div>
    <div className="bloom-wave"><div className="bloom-wave-heading"><span>OLEADA</span><b>{String(snapshot.wave+1).padStart(2,'0')}<em> / {String(stage.waves.length).padStart(2,'0')}</em></b></div><div className="bloom-wave-steps" aria-hidden="true">{stage.waves.map((_,i)=><i key={i} className={i<snapshot.wave?'done':i===snapshot.wave?'current':''}/>)}</div><small className={snapshot.remaining===0?'is-clear':''}><i/>{snapshot.remaining===0?'SECTOR DESPEJADO':snapshot.remaining+' ENEMIGOS RESTANTES'}</small></div>
  </div>;
}

export function BloomHealth({ hp, maxHp=100, name, armor=false }) {
  const health=Math.max(0,Math.min(maxHp,hp)),percent=100*health/maxHp;
  return <div className={'bloom-health'+(percent<=30?' is-critical':'')}>
    <div className="bloom-health-symbol"><BloomIcon name="pulse"/></div>
    <div className="bloom-health-content"><div className="bloom-hud-label"><span>{name}</span><b>{Math.ceil(health)}<small>/{maxHp}</small></b></div><div className="bloom-track" role="progressbar" aria-label="Salud" aria-valuemin={0} aria-valuemax={maxHp} aria-valuenow={Math.ceil(health)}><i style={{width:percent+'%'}}/></div><small className="bloom-health-state">{percent<=30?'SALUD CRÍTICA':armor?'ARMADURA EQUIPADA':'SIGNOS VITALES ESTABLES'}</small></div>
  </div>;
}

export function BloomArsenal({ weapons, snapshot, orbCooldown, onSelect, onOrb }) {
  const ready=orbCooldown<=0;
  const equipped=Object.entries(weapons).filter(([id])=>!ADVANCED_WEAPON_IDS.includes(id)||snapshot.upgrades?.[id]);
  return <aside className="bloom-arms" aria-label="Armamento">
    <div className="bloom-arms-heading"><span>ARMAMENTO</span><small><i/> EQUIPADO</small></div>
    <div className={'bloom-arm-list'+(equipped.length>3?' is-expanded':'')}>{equipped.map(([id,w])=><button key={id} className={snapshot.weapon===id?'active':''} onClick={()=>onSelect(id)} aria-label={'Equipar '+w.label} aria-pressed={snapshot.weapon===id} title={w.label+' · tecla '+(Object.keys(weapons).indexOf(id)+1)}><kbd>{Object.keys(weapons).indexOf(id)+1}</kbd><WeaponGlyph type={id}/><b>{w.label}</b><span className="bloom-ammo"><em>{w.ammo===Infinity?'∞':snapshot.ammo[id]??0}</em><small>{w.ammo===Infinity?'ILIMITADA':'CARGAS'}</small></span></button>)}</div>
    <button className={'bloom-orb'+(ready?' is-ready':'')} onClick={onOrb} disabled={!ready} aria-label={ready?'Lanzar orbe de energía':'Orbe recargando'} title="Orbe de energía · L"><BloomIcon name="orb"/><span><b>ORBE DE ENERGÍA</b><small>{ready?'LISTO PARA LANZAR':'RECARGANDO · '+Math.ceil(orbCooldown)+' s'}</small></span><kbd>L</kbd><i className="bloom-orb-charge" style={{width:Math.max(0,100*(1-orbCooldown/8))+'%'}}/></button>
  </aside>;
}
