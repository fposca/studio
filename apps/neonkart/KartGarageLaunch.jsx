import React, { useEffect, useRef } from "react";
import { KART_MENU_SKINS } from "./kartSkins.js";
import "./kart-garage-launch.css";

export default function KartGarageLaunch({ selectedId, activeSkinId, ready, chainRequired, chainsReady, onSelect, onConfirm, onShop, onClose }) {
  const dialog = useRef(null);
  const firstCard = useRef(null);
  const selected = KART_MENU_SKINS.find(skin => skin.id === selectedId);
  const canContinue = Boolean(selected && ready && activeSkinId === selectedId);
  const needChains = Boolean(selected && chainRequired && !chainsReady);

  useEffect(() => {
    const element = dialog.current;
    if (!element.open) element.showModal();
    const focusFrame = requestAnimationFrame(() => firstCard.current?.focus());
    return () => {
      cancelAnimationFrame(focusFrame);
      if (element.open) element.close();
    };
  }, []);

  return <dialog ref={dialog} className="nk-garage-gate" aria-labelledby="nk-garage-gate-title" aria-describedby="nk-garage-gate-help" onClose={onClose}>
    <div className="nk-garage-gate-sheet">
      <header className="nk-garage-gate-header">
        <div><small>GARAJE NEONKART / PASO OBLIGATORIO</small><h2 id="nk-garage-gate-title">ELEG&Iacute; TU PERSONAJE</h2><p id="nk-garage-gate-help">Cuatro personajes, cuatro poderes. Toc&aacute; uno para preparar tu carrera.</p></div>
        <button type="button" className="nk-garage-gate-close" onClick={() => dialog.current?.close()} aria-label="Volver a circuitos">&times;</button>
      </header>
      <div className="nk-garage-gate-body" role="group" aria-label="Cuatro personajes disponibles">
        {KART_MENU_SKINS.map((skin, index) => <button key={skin.id} ref={index === 0 ? firstCard : undefined} type="button"
          className={"nk-garage-choice" + (selectedId === skin.id ? " is-chosen" : "")}
          style={{ "--garage-accent": skin.accent }} aria-pressed={selectedId === skin.id}
          onClick={() => onSelect(skin.id)}>
          <span className="nk-garage-choice-top"><b>{String(index + 1).padStart(2, "0")} / 04</b><span>{selectedId === skin.id ? "ELEGIDO" : "ELEGIR"}</span></span>
          <img src={skin.image} alt="" draggable="false" />
          <strong>{skin.name}</strong><small>{skin.ability}</small>
        </button>)}
      </div>
      <footer className="nk-garage-gate-footer">
        <span role="status" aria-live="polite">{!selected ? "Eleg\u00ed un personaje para habilitar la largada." : !ready ? "Preparando " + selected.name + "..." : activeSkinId !== selectedId ? "No se pudo cargar este personaje. Eleg\u00ed otro." : needChains ? "Faltan cadenas en " + selected.name + ". Compralas en NeonBurguer." : "Listo para correr: " + selected.name}</span>
        <button type="button" className="nk-garage-confirm" disabled={!canContinue} onClick={needChains ? onShop : onConfirm}>{needChains ? "COMPRAR CADENAS" : "CONFIRMAR Y LARGAR"} <span aria-hidden="true">&rarr;</span></button>
      </footer>
    </div>
  </dialog>;
}
