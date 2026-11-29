import React from "react";
import { ArrowLeft, Backpack, BookOpen, Disc3 } from "lucide-react";
import GameToolbar from "./GameToolbar.jsx";
import { CHAPTER16_EPILOGUE_DIALOGUES } from "./chapter16Epilogue.js";
import { CREDITS_CONTENT } from "./creditsContent.js";
import "./chapter16Epilogue.css";

export function EpilogueHud({ progress, nearby, locked, onInventory, onDiary, onPause, onInteract, onCredits }) {
  const allTalked = progress.epilogueTalked.length === 3;
  const objective = !allTalked ? "Hablá con Tito, Roxy y Hugo." : !progress.farewellSeen ? "Despedite de la Desconectada junto al portal." : !progress.songPlayed ? "Acercate a la rockola y reproducí la canción." : "La historia principal terminó. Podés recorrer la disquería.";
  return <>
    <header className="studio-header ch16-epilogue-header"><div><span>NEONBOY UNIVERSE / EPÍLOGO</span><h2>OTRA VEZ EN CASA</h2><p>Disquería de Tito · Buenos Aires, 1999 · Línea temporal estabilizada</p></div><GameToolbar onPause={onPause}><button type="button" onClick={onInventory} disabled={locked}><Backpack size={17}/> Inventario</button><button type="button" onClick={onDiary} disabled={locked}><BookOpen size={17}/> Diario</button></GameToolbar></header>
    <div className="studio-control-hint">WASD · CAMINAR &nbsp; V · VISTA &nbsp; E · HABLAR / INTERACTUAR</div>
    <section className="ch16-epilogue-objective" aria-label="Objetivo del epílogo"><small>EPÍLOGO / 1999</small><strong>{progress.songPlayed ? "HISTORIA PRINCIPAL FINALIZADA" : "EL REGRESO"}</strong><p>{objective}</p><div>{["tito","roxy","hugo"].map(id=><span key={id} className={progress.epilogueTalked.includes(id)?"done":""}>{progress.epilogueTalked.includes(id)?"✓":"○"} {id.toUpperCase()}</span>)}</div></section>
    {nearby && !locked && (nearby.kind === "npc" || nearby.kind === "jukebox" || nearby.id === "epilogue-portal") && <button type="button" className="ch16-epilogue-cue" onClick={onInteract}>E · {nearby.kind === "npc" ? `Hablar con ${nearby.id === "hugo" ? "Hugo" : nearby.id === "roxy" ? "Roxy" : nearby.id === "desconectada" ? "la Desconectada" : "Tito"}` : nearby.kind === "jukebox" ? progress.farewellSeen ? "REPRODUCIR LA CANCIÓN" : "Examinar rockola" : "Despedirse de la Desconectada"}</button>}
    {progress.creditsAvailable && <button type="button" className="ch16-epilogue-credits-link" onClick={onCredits}><Disc3 size={16}/> Ver créditos</button>}
  </>;
}

export function EpilogueDialogue({ panel, onNext }) {
  const lines = CHAPTER16_EPILOGUE_DIALOGUES[panel?.kind]; if (!lines) return null;
  const entry = lines[panel.index] || lines[0];
  return <div className="ch16-dialogue-backdrop ch16-epilogue-dialogue-backdrop"><section className="ch16-dialogue ch16-epilogue-dialogue" role="dialog" aria-modal="true" aria-label="Conversación del epílogo"><small>DISQUERÍA DE TITO / 1999</small><strong>{entry.speaker}</strong><p>{entry.text}</p><footer><span>{panel.index+1} / {lines.length}</span><button type="button" onClick={onNext}>{panel.index === lines.length - 1 ? "Continuar" : "Siguiente"}</button></footer></section></div>;
}

export function EpilogueFinale({ stage, onCredits, onSkip }) {
  if (!stage) return null;
  return <div className="ch16-epilogue-finale" role="status" aria-live="polite"><div className="ch16-epilogue-finale-title"><small>BUENOS AIRES · 1999</small><h2>NEONBOY UNIVERSE</h2><strong>FIN</strong></div><div className="ch16-epilogue-finale-actions"><button type="button" onClick={onCredits}>Ver créditos</button><button type="button" onClick={onSkip}>Omitir</button></div></div>;
}

export function Chapter16FinalCredits({ onMenu, onClose }) {
  return <div className="ch16-final-credits" role="dialog" aria-modal="true" aria-label="Créditos finales"><div className="ch16-final-credits-inner"><small>HISTORIA PRINCIPAL FINALIZADA</small><h2>NEONBOY UNIVERSE</h2><p>La última frecuencia quedó en silencio. La música sigue.</p><div className="ch16-final-credits-grid">{CREDITS_CONTENT.map(entry=><p key={entry.role}><strong>{entry.role}</strong><span>{entry.name}</span></p>)}</div><div className="ch16-final-credits-actions"><button type="button" onClick={onMenu}><ArrowLeft size={16}/> Menú principal</button><button type="button" onClick={onClose}>Volver a la disquería</button></div></div></div>;
}
