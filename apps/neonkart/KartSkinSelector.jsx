import { ItemIcon } from './KartItemHud.jsx';
import { signatureFor } from './kartSignatureRules.js';
import React from "react";
import { KART_MENU_SKINS } from "./kartSkins.js";
import "./kart-skins.css";

export default function KartSkinSelector({ skinId, onSelect }) {
  const skin = KART_MENU_SKINS.find(choice => choice.id === skinId) || KART_MENU_SKINS[0];
  const index = KART_MENU_SKINS.indexOf(skin);
  const move = direction => onSelect(KART_MENU_SKINS[(index + direction + KART_MENU_SKINS.length) % KART_MENU_SKINS.length].id);
  return <section className="nk-skin-showcase" style={{ "--skin-accent": skin.accent, "--portrait-scale": skin.portraitScale || 1.15 }} aria-label="Elegir vehículo de NeonBoy">
    <div className="nk-skin-heading"><span>GARAJE NEONKART</span><b>{String(index + 1).padStart(2, "0")} / {String(KART_MENU_SKINS.length).padStart(2, "0")}</b></div>
    <div className="nk-skin-stage">
      <button className="nk-skin-arrow" type="button" onClick={() => move(-1)} aria-label="Vehículo anterior">‹</button>
      <div className="nk-skin-portrait" key={skin.id}>
        <div className="nk-skin-halo" aria-hidden="true" />
        <img src={skin.image} alt={skin.name} draggable="false" />
        <span className="nk-skin-shadow" aria-hidden="true" />
      </div>
      <button className="nk-skin-arrow" type="button" onClick={() => move(1)} aria-label="Vehículo siguiente">›</button>
    </div>
    <div className="nk-skin-info" aria-live="polite">
      <div className="nk-skin-name"><span>PERSONAJE EN VISTA PREVIA</span><h2>{skin.name}</h2></div>
      <div className="nk-skin-ability"><strong className="nk-signature-label"><ItemIcon type={signatureFor(skin.id).icon}/>{skin.ability}</strong><p>{skin.description}</p><div className="nk-signature-controls"><span>600 N / DESBLOQUEO PERMANENTE</span><span><kbd>F</kbd> MANTENER 1,2 s · RECARGA 20 s</span></div><small>{skin.tradeoff}</small></div>
    </div>
    <div className="nk-skin-rail" role="group" aria-label="Todos los vehículos">
      {KART_MENU_SKINS.map((choice, position) => <button type="button" key={choice.id}
        className={choice.id === skin.id ? "is-selected" : ""}
        style={{ "--thumb-accent": choice.accent }}
        aria-label={choice.name} aria-pressed={choice.id === skin.id}
        title={choice.name} onClick={() => onSelect(choice.id)}>
        <img src={choice.image} alt="" loading="eager" /><span>{String(position + 1).padStart(2, "0")}</span>
      </button>)}
    </div>
    <div className="nk-skin-hint">Compará los cuatro personajes · La elección se confirma al largar</div>
  </section>;
}

