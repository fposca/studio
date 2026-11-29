import React from "react";
import { ITEM_TYPES, BOOST_SECONDS } from "./kartItemRules.js";

export function ItemIcon({ type = "box" }) {
  const paths = {
    box: <><path d="m12 3 8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10"/><path d="m8 5 8 4"/></>,
    fire: <path d="M13 2c1 7-5 7-3 12-3-1-3-3-3-4-7 8 0 13 5 12 9-1 10-10 1-20Z"/>,
    water: <><path d="M12 2C9 7 4 12 4 16a8 8 0 0 0 16 0c0-4-5-9-8-14Z"/><path d="M8 15c0 3 1 4 4 4"/></>,
    shrapnel: <><path d="m6 5 2-3 2 3v13H6zM14 9l2-3 2 3v12h-4zM6 15h4M14 18h4"/><path d="m2 9 2-1M20 4l2-2"/></>,
    mine: <><ellipse cx="12" cy="16" rx="9" ry="4"/><path d="M3 16v3c0 2 18 2 18 0v-3M7 13V9h10v4M12 2v3M4 6l2 2M20 6l-2 2"/></>,
    bazooka: <><path d="M4 10h12l4-3v10l-4-3H4zM7 14v5h5l2-5M3 9v6M20 9h2v6h-2"/></>,
    boost: <path d="m14 2-9 12h6l-1 8 9-12h-6z"/>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{paths[type] || paths.box}</svg>;
}

export function WeaponSelector({ weapons = [], selectedType, game, compact = false }) {
  if (weapons.length < 2) return null;
  return <div className={"nk-weapon-selector" + (compact ? " is-mobile" : "")} role="group" aria-label="Armas acumuladas">
    {weapons.map(({ type, ammo }) => <button type="button" key={type} className={type === selectedType ? "is-selected" : ""}
      style={{ "--select-color": ITEM_TYPES[type].color }} aria-label={ITEM_TYPES[type].name + ": " + ammo + " cargas. Equipar"} aria-pressed={type === selectedType}
      onClick={() => game?.selectWeapon(type)} title={ITEM_TYPES[type].name}>
      <ItemIcon type={type}/><b>{ammo}</b>
    </button>)}
    {!compact && <small>Q CAMBIAR</small>}
  </div>;
}

export default function KartItemHud({ weapon, weapons = [], boostRemaining = 0, crateHint, game }) {
  const item = weapon ? ITEM_TYPES[weapon.type] : null;
  const mine = weapon?.type === "mine", ammo = weapon?.ammo ?? 0;
  const capacity = Math.min(6, Math.max(item?.charges ?? 3, ammo));
  const unit = mine ? "MINAS" : weapon ? "DISPAROS" : "CARGAS";
  const description = weapon ? `${item.name}: ${ammo} ${mine ? ammo === 1 ? "mina" : "minas" : ammo === 1 ? "disparo" : "disparos"} ${ammo === 1 ? "disponible" : "disponibles"}` : "Sin arma. Pasá por una caja del piso para conseguir una.";
  return <>
    <section className={`nk-item-card ${weapon ? "nk-item-ready" : "nk-item-empty"}`} style={{ "--item-color": item?.color || "#9bb8cb" }} aria-label="Armamento disponible">
      <div className="nk-weapon-heading"><span>ARMAMENTO</span><b>{weapon ? ammo === 1 ? "ÚLTIMA CARGA" : "LISTO PARA USAR" : "SIN EQUIPAR"}</b></div>
      <div className="nk-weapon-readout" role="status" aria-live="polite" aria-atomic="true" aria-label={description}>
        <div className="nk-item-icon"><ItemIcon type={weapon?.type} /></div>
        <div className="nk-item-info"><strong>{item?.name || "SIN ARMA"}</strong><span>{mine ? "Trampa de proximidad" : weapon ? "Arma equipada" : "Buscá una caja"}</span></div>
        <div className="nk-ammo-count" aria-hidden="true"><strong key={`${weapon?.type || "empty"}-${ammo}`}>{String(ammo).padStart(2, "0")}</strong><span>{unit}</span></div>
      </div>
      <div className="nk-ammo" aria-hidden="true">{Array.from({ length: capacity }, (_, i) => <i className={i < ammo ? "full" : ""} key={i}/>)}</div>
      <WeaponSelector weapons={weapons} selectedType={weapon?.type} game={game}/>
      {weapon ? <>
        <button className="nk-item-trigger" type="button" onClick={() => game?.fireWeapon()} aria-label={mine ? "Soltar mina roja" : `Disparar ${item.name}`}><span>{mine ? "SOLTAR MINA" : "DISPARAR"}</span><kbd>F</kbd></button>
        <div className="nk-weapon-touch-hint">{mine ? "Tocá MINA para soltarla" : "Tocá DISPARAR para usarla"}</div>
        {mine && <div className="nk-mine-hint">Tus minas también te dañan</div>}
      </> : <div className="nk-weapon-empty-hint">Pasá por una caja</div>}
      {crateHint && <div className={`nk-crate-hint${crateHint.ready ? " is-ready" : ""}`}>
        <span>{crateHint.ready ? "PASÁ POR LA CAJA" : "CAJA ADELANTE"}</span><b>{crateHint.distance} m</b>
      </div>}
    </section>
    {boostRemaining > 0 && <div className="nk-boost" role="status" aria-label="Turbo activo">
      <ItemIcon type="boost"/><div><span>TURBO <b>{boostRemaining.toFixed(1)} s</b></span><progress max={BOOST_SECONDS} value={boostRemaining} aria-label="Tiempo de turbo restante"/></div>
    </div>}
  </>;
}
