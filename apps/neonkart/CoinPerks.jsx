import { signatureFor } from './kartSignatureRules.js';
import { ItemIcon } from './KartItemHud.jsx';
import React from 'react';
import { Flame, Radio } from 'lucide-react';
import { SIDE_FLAME } from './kartVehiclePerkRules.js';
import { COIN_MILESTONES, ORB_COOLDOWN_SECONDS, coinPerks } from './kartCoinPerks.js';

export function CoinPerkLegend({ perks = coinPerks(), compact = false }) {
  const earned = perks.unlockedTotal ?? perks.total;
  return <section className="nk-perk-legend" aria-label="Premios por monedas">
    <div className="nk-perk-heading"><strong>HITOS DE MONEDAS</strong><b>{perks.total} <span>DISPONIBLES</span></b></div>
    <div className="nk-perk-steps">{COIN_MILESTONES.map(m => <div key={m.coins} className={earned >= m.coins ? 'is-earned' : ''}>
      <b>{earned >= m.coins ? '✓ ' : ''}{m.coins}</b><span>{compact && m.coins === 1500 ? "Fuego x2" : m.label}</span>
    </div>)}</div>
    <p className="nk-perk-earned">{compact ? <>No se pierden al comprar · Récord <b>{earned} N</b></> : <>Mayor saldo alcanzado: <b>{earned} N</b> · Los hitos ganados no se pierden al comprar.</>}</p>
    {!compact && <><p>Las monedas disponibles se gastan en NeonBurguer. Cada corazón nuevo recupera una vida y aumenta tu capacidad.</p>
    <p><b>1000 / HALO LED:</b> un haz de luz animado rodea tu vehículo automáticamente.</p>
    <p><b>1500 / LANZALLAMAS DOBLE:</b> <kbd>R</kbd> o FUEGO LATERAL. Fuego hacia ambos costados, 3 usos por carrera. Se reponen al comenzar una nueva carrera. Solo desde el vehículo.</p>
    <p><b>600 / PODER EXCLUSIVO:</b> mantené <kbd>F</kbd> o DISPARAR durante 1,2 s; recarga de 20 s. Negro: orbe. Deportivo: nitro. Heladero: hielo. Zombie: moscas. Un toque usa el arma equipada. Comprar en la tienda no quita este desbloqueo.</p></>}
  </section>;
}

export function CoinPerkHud({ perks = coinPerks(), orb = { remaining: 0, charge: 0 }, signature = signatureFor('original'), onFoot = false }) {
  const next = perks.next, earned = perks.unlockedTotal ?? perks.total;
  const blocked = onFoot && !signature.onFoot;
  const active = signature.active || 0;
  const status = blocked ? 'SUBÍ AL VEHÍCULO' : orb.charge > 0 ? 'CARGANDO' : active > 0 ? 'ACTIVO' : orb.remaining > 0 ? 'RECARGANDO' : 'LISTO';
  const title = perks.orbUnlocked ? signature.name : next?.label.toUpperCase();
  const value = perks.orbUnlocked ? orb.charge > 0 ? orb.charge : 1 - orb.remaining / ORB_COOLDOWN_SECONDS : earned / (next?.coins || 600);
  return <aside className={`nk-perk-hud${perks.orbUnlocked ? ' has-orb' : ''}${orb.charge > 0 || active > 0 ? ' is-charging' : ''}`} style={{ '--power-color': signature.color }} aria-label="Poder exclusivo del vehículo">
    <div><strong className="nk-power-title"><ItemIcon type={signature.icon}/>{title}</strong><b>{perks.orbUnlocked ? active > 0 ? `${active.toFixed(1)} s` : orb.remaining > 0 ? `${Math.ceil(orb.remaining)} s` : orb.charge > 0 ? `${Math.round(orb.charge * 100)}%` : '✦' : `${earned}/${next?.coins}`}</b></div>
    <progress max="1" value={value} aria-label={title}/>
    {perks.orbUnlocked && <span className="nk-power-status">{status}</span>}
    <small>{perks.orbUnlocked ? blocked ? 'Poder equipado en tu auto' : orb.remaining > 0 ? `Recarga ${Math.ceil(orb.remaining)} s · Podés usar otras armas` : 'Mantené F / DISPARAR · 1,2 s' : 'Poder exclusivo al alcanzar 600 N'}</small>
    {perks.ledUnlocked && <span className="nk-led-status"><Radio size={11}/> HALO LED ACTIVO</span>}
    {perks.orbUnlocked && next && <small className="nk-next-perk">{earned}/{next.coins} · {next.label}</small>}
  </aside>;
}

export function SideFlameControl({ game, state, compact = false }) {
  if (!state.coinPerks?.sideFlameUnlocked) return null;
  const flame = state.sideFlame || { ammo: SIDE_FLAME.charges, cooldown: 0, active: 0 };
  const blocked = state.mode !== 'race' || state.onFoot || flame.ammo <= 0 || flame.cooldown > 0;
  const label = state.onFoot ? 'SUBÍ AL VEHÍCULO' : flame.active > 0 ? 'DESCARGANDO' : flame.ammo <= 0 ? 'SIN CARGAS' : flame.cooldown > 0 ? `ENFRIANDO ${Math.ceil(flame.cooldown)} s` : 'FUEGO LATERAL';
  return <button type="button" className={`nk-side-flame${compact ? ' is-compact' : ''}${flame.active > 0 ? ' is-firing' : ''}`}
    disabled={blocked} onClick={() => game?.fireSideFlames()}
    aria-label={`Lanzallamas doble: ${flame.ammo} de 3 cargas. ${label}. Tecla R.`}>
    <Flame size={compact ? 20 : 25}/><div><strong>{compact ? 'LATERAL' : label}</strong>
      <span>{compact ? `${flame.ammo}/3` : `${flame.ammo} / 3 CARGAS POR CARRERA`}</span>
      {!compact && <div className="nk-side-flame-ammo" aria-hidden="true">{[0,1,2].map(i => <i key={i} className={i < flame.ammo ? 'full' : ''}/>)}</div>}
    </div>{!compact && <kbd>R</kbd>}
    {compact && flame.cooldown > 0 && <small>{Math.ceil(flame.cooldown)} s</small>}
  </button>;
}
