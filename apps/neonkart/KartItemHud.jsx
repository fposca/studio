import React from "react";
import { ITEM_TYPES, BOOST_SECONDS } from "./kartItemRules.js";

export function ItemIcon({ type = "box" }) {
  const paths = {
    health: <path d="M12 21S2 15 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 7-10 13-10 13Z"/>,
    coin: <><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="7"/><path d="M9 16V8l6 8V8"/></>,
    shotgun: <><path d="M2 8h20v3H9l-2 8H3l2-8H2zM13 11h7v3h-7zM15 8V6M18 8V6"/></>,
    flamethrower: <><rect x="2" y="9" width="5" height="11" rx="2"/><path d="M7 10h10v4H7M10 14l-1 6h4l1-6M18 9c-1-3 3-3 3-6 5 6 0 10-3 6Z"/></>,
    rocketLauncher: <><path d="M3 7h17v8H3zM2 5v12M20 5h2v12h-2M8 15v6h4l1-6M10 7V3h6v4"/></>,
    pistol: <><path d="M3 6h17v5h-9l-1 8H5l1-8H3zM12 11v4H9M18 6V4M5 6V4"/></>,
    ice: <><path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4M18 19l-1-4 4-2"/></>,
    swarm: <><ellipse cx="12" cy="14" rx="3" ry="6"/><path d="M10 9C-2-1 0 17 9 14M14 9C26-1 24 17 15 14M10 8 8 3M14 8l2-5M9 16l-4 4M15 16l4 4"/><circle cx="12" cy="8" r="2"/></>,
    orb: <><circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-35 12 12)"/><path d="m12 3 1 2M11 19l1 2"/></>,
    box: <><path d="m12 3 8 4v10l-8 4-8-4V7zM4 7l8 4 8-4M12 11v10"/><path d="m8 5 8 4"/></>,
    fire: <path d="M13 2c1 7-5 7-3 12-3-1-3-3-3-4-7 8 0 13 5 12 9-1 10-10 1-20Z"/>,
    water: <><path d="M12 2C9 7 4 12 4 16a8 8 0 0 0 16 0c0-4-5-9-8-14Z"/><path d="M8 15c0 3 1 4 4 4"/></>,
    harpoon: <><path d="m4 20 13-13M13 5l8-2-2 8-2-4-4-2ZM3 14l7 7M5 12l7 7M8 15l3-3"/></>,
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
      style={{ "--select-color": ITEM_TYPES[type].color }} aria-label={ITEM_TYPES[type].name + ": " + (ammo === Infinity ? "ilimitadas" : ammo) + " cargas. Equipar"} aria-pressed={type === selectedType}
      onClick={() => game?.selectWeapon(type)} title={ITEM_TYPES[type].name}>
      <ItemIcon type={type}/><b>{ammo === Infinity ? "∞" : ammo}</b>
    </button>)}
    {!compact && <small>Q CAMBIAR</small>}
  </div>;
}

export default function KartItemHud({ weapon, weapons = [], boostRemaining = 0, crateHint, game, mounts = [] }) {
  const item = weapon ? ITEM_TYPES[weapon.type] : null;
  const mine = weapon?.type === "mine", ammo = weapon?.ammo ?? 0;
  const capacity = Math.min(6, Math.max(3, item?.charges ?? 3, ammo));
  const unit = mine ? "MINAS" : weapon ? "DISPAROS" : "CARGAS";
  const installedEmpty = !weapon && mounts.length > 0;
  const description = ammo === Infinity ? "Pistola con munición ilimitada" : weapon ? `${item.name}: ${ammo} ${mine ? ammo === 1 ? "mina" : "minas" : ammo === 1 ? "disparo" : "disparos"} ${ammo === 1 ? "disponible" : "disponibles"}` : installedEmpty ? "Montura instalada sin munición. Comprá recargas en NeonBurguer." : "Sin arma. Pasá por una caja del piso para conseguir una.";
  return <>
    <section className={`nk-item-card ${weapon ? "nk-item-ready" : "nk-item-empty"}`} style={{ "--item-color": item?.color || "#9bb8cb" }} aria-label="Armamento disponible">
      <div className="nk-weapon-heading"><span>ARMAMENTO</span><b>{weapon ? ammo === 0 ? "SIN MUNICIONES" : ammo === 1 ? "ÚLTIMA CARGA" : "LISTO PARA USAR" : installedEmpty ? "MONTURA INSTALADA" : "SIN EQUIPAR"}</b></div>
      <div className="nk-weapon-readout" role="status" aria-live="polite" aria-atomic="true" aria-label={description}>
        <div className="nk-item-icon"><ItemIcon type={weapon?.type} /></div>
        <div className="nk-item-info"><strong>{item?.name || (installedEmpty ? "SIN MUNICIÓN" : "SIN ARMA")}</strong><span>{ammo === Infinity ? "Munición ilimitada · A pie" : ammo === 0 && weapon ? "Recargá en NeonBurguer" : item?.projectile ? "A pie · Munición guardada" : mine ? "Trampa de proximidad" : weapon ? "Arma equipada" : installedEmpty ? "Comprá recargas en NeonBurguer" : "Buscá una caja"}</span></div>
        <div className="nk-ammo-count" aria-hidden="true"><strong key={`${weapon?.type || "empty"}-${ammo}`}>{ammo === Infinity ? "∞" : String(ammo).padStart(2, "0")}</strong><span>{unit}</span></div>
      </div>
      <div className="nk-ammo" aria-hidden="true">{Array.from({ length: capacity }, (_, i) => <i className={i < ammo ? "full" : ""} key={i}/>)}</div>
      <WeaponSelector weapons={weapons} selectedType={weapon?.type} game={game}/>
      {weapon ? <>
        <button className="nk-item-trigger" type="button" onPointerDown={event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); game?.setControl("fire", true); }}
          onPointerUp={() => game?.setControl("fire", false)} onPointerCancel={() => game?.cancelFireControl()} onLostPointerCapture={() => { if (game?.touch.fire) game.cancelFireControl(); }}
          onClick={event => { if (event.detail === 0) game?.fireWeapon(); }} aria-label={mine ? "Soltar mina roja" : `Disparar ${item.name}`}><span>{mine ? "SOLTAR MINA" : "DISPARAR"}</span><kbd>F</kbd></button>
        <div className="nk-weapon-touch-hint">{mine ? "Tocá MINA para soltarla" : "Tocá DISPARAR para usarla"}</div>
        {mine && <div className="nk-mine-hint">Tus minas también te dañan</div>}
      </> : <div className="nk-weapon-empty-hint">{installedEmpty ? "Montura lista · recargá en NeonBurguer o usá una caja" : "Pasá por una caja"}</div>}
      {crateHint && <div className={`nk-crate-hint${crateHint.ready ? " is-ready" : ""}`}>
        <span>{crateHint.ready ? "PASÁ POR LA CAJA" : "CAJA ADELANTE"}</span><b>{crateHint.distance} m</b>
      </div>}
    </section>
    {boostRemaining > 0 && <div className="nk-boost" role="status" aria-label="Turbo activo">
      <ItemIcon type="boost"/><div><span>TURBO <b>{boostRemaining.toFixed(1)} s</b></span><progress max={BOOST_SECONDS} value={boostRemaining} aria-label="Tiempo de turbo restante"/></div>
    </div>}
  </>;
}
