import React, { useEffect, useRef } from 'react';
import { GRAPHICS_PROFILES, normalizeGraphics } from './kartGraphics.js';
import './kart-graphics.css';
export default function KartGraphicsControl({ open, onOpen, onClose, settings, onChange, performance, overlay }) {
  const dialog = useRef(null), trigger = useRef(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else if (dialog.current?.open) { dialog.current.close(); trigger.current?.focus(); }
  }, [open]);
  const change = patch => onChange({ ...settings, ...patch });
  return <>
    <button ref={trigger} type="button" className={`nk-graphics-trigger${overlay ? ' is-overlay' : ''}`} aria-label="Ajustes de gráficos" aria-expanded={open} onClick={onOpen} title="Gráficos">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 5h18v12H3zM8 21h8m-4-4v4M6 9h5m-5 4h9"/></svg><span>GRÁFICOS</span>
    </button>
    <dialog ref={dialog} className="nk-graphics-dialog" aria-labelledby="nk-graphics-title" onCancel={event => { event.preventDefault(); onClose(); }} onKeyDown={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}>
      <div className="nk-graphics-heading"><div><small>NEONKART / CONFIGURACIÓN</small><h2 id="nk-graphics-title">Gráficos</h2></div><button type="button" aria-label="Cerrar ajustes de gráficos" onClick={onClose}>×</button></div>
      <p className="nk-graphics-description">Ajustá la imagen a tu dispositivo. Los cambios se aplican al instante y quedan guardados.</p>
      <div className="nk-graphics-fields">
        <label>Calidad<select value={settings.mode} onChange={event => change({ mode: event.target.value })}><option value="auto">Automática</option>{Object.entries(GRAPHICS_PROFILES).map(([id, profile]) => <option key={id} value={id}>{profile.label}</option>)}</select></label>
        <label>Resolución 3D<select value={settings.resolution} onChange={event => change({ resolution: Number(event.target.value) })}><option value="100">100 % · Nítida</option><option value="80">80 % · Equilibrada</option><option value="65">65 % · Rendimiento</option></select></label>
        <label>Sombras<select value={settings.shadows} onChange={event => change({ shadows: event.target.value })}><option value="auto">Según calidad</option><option value="on">Activadas</option><option value="off">Desactivadas</option></select></label>
        <label>Límite de FPS<select value={settings.frameLimit} onChange={event => change({ frameLimit: Number(event.target.value) })}><option value="30">30 FPS · Menor consumo</option><option value="60">60 FPS · Mayor fluidez</option></select></label>
        <label className="nk-graphics-check"><input type="checkbox" checked={settings.driverCamera} onChange={event => change({ driverCamera: event.target.checked })}/>Cámara frontal en vivo</label>
        <label className="nk-graphics-check"><input type="checkbox" checked={settings.showFps} onChange={event => change({ showFps: event.target.checked })}/>Mostrar FPS y resolución</label>
      </div>
      <p className="nk-graphics-status">Perfil activo: <b>{GRAPHICS_PROFILES[performance?.tier]?.label || 'Preparando'}</b>. Automática reduce la calidad si baja el rendimiento. El límite de FPS es un objetivo.</p>
      <div className="nk-graphics-footer"><button type="button" onClick={() => onChange(normalizeGraphics())}>Restablecer</button><button type="button" onClick={onClose}>LISTO ✓</button></div>
    </dialog>
  </>;
}
