import React, { useState } from "react";
import { BookOpen, ExternalLink, Share2, Star } from "lucide-react";
import { rateHalloween, shareHalloween } from "./halloweenSocial.js";

export default function HalloweenAppSettings({ preferences, onChange, onTutorial }) {
  const [feedback, setFeedback] = useState("");
  const update = (field, value) => onChange((current) => ({ ...current, [field]: value }));
  const share = async () => {
    try {
      const result = await shareHalloween();
      setFeedback(result === "copied" ? "Enlace copiado. Ya podés pegarlo donde quieras." : result === "shared" ? "Listo para compartir." : "");
    } catch { setFeedback("No se pudo compartir ni copiar el enlace en este dispositivo."); }
  };
  const rate = async () => {
    try { await rateHalloween(); }
    catch { setFeedback("No se pudo abrir Google Play. Revisá tu conexión."); }
  };
  return <section className="halloween-app-settings" aria-label="Accesibilidad y comunidad">
    <h3>SONIDO Y ACCESIBILIDAD</h3>
    <label className="halloween-setting-range"><span>Música <strong>{Math.round(preferences.musicVolume * 100)}%</strong></span><input type="range" min="0" max="100" value={Math.round(preferences.musicVolume * 100)} aria-label="Volumen de música" onChange={(event) => update("musicVolume", Number(event.target.value) / 100)} /></label>
    <label className="halloween-setting-range"><span>Efectos y voces <strong>{Math.round(preferences.effectsVolume * 100)}%</strong></span><input type="range" min="0" max="100" value={Math.round(preferences.effectsVolume * 100)} aria-label="Volumen de efectos y voces" onChange={(event) => update("effectsVolume", Number(event.target.value) / 100)} /></label>
    <label className="halloween-setting-check"><input type="checkbox" checked={preferences.reduceFlashing} onChange={(event) => update("reduceFlashing", event.target.checked)} /><span>Reducir destellos y movimientos intensos</span></label>
    <label className="halloween-setting-check"><input type="checkbox" checked={preferences.confirmExit} onChange={(event) => update("confirmExit", event.target.checked)} /><span>Confirmar antes de salir en Android</span></label>
    <h3>PRIMEROS PASOS Y COMUNIDAD</h3>
    <div className="halloween-setting-actions">
      <button type="button" onClick={onTutorial}><BookOpen size={18} /> Ver tutorial</button>
      <button type="button" onClick={share}><Share2 size={18} /> Compartir juego</button>
      <button type="button" onClick={rate}><Star size={18} /> Calificar juego <ExternalLink size={14} /></button>
    </div>
    {feedback && <p role="status">{feedback}</p>}
  </section>;
}
