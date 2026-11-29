import React from "react";
import { Pause } from "lucide-react";

// One toolbar owns pause in every scene, so it participates in layout instead of overlapping tools.
export default function GameToolbar({ children, className = "", onPause, ...props }) {
  return <nav {...props} className={"game-toolbar " + className} aria-label={props["aria-label"] || "Herramientas del juego"}>
    {children}
    {onPause && <button type="button" className="game-pause" aria-label="Pausar juego" onClick={() => onPause(true)}><Pause size={17} /><span>Pausa</span></button>}
  </nav>;
}
