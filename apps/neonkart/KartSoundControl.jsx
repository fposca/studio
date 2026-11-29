import React, { useEffect, useId, useRef, useState } from 'react';
import { KART_MUSIC } from './KartMusic.js';
import './kart-sound.css';

function Speaker({ off }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/>{off ? <path d="m16 9 6 6m0-6-6 6"/> : <><path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/></>}</svg>;
}
export default function KartSoundControl({ sound, overlay, menu }) {
  const [open, setOpen] = useState(false), root = useRef(null), trigger = useRef(null), id = useId();
  const { settings, status, change } = sound, off = settings.muted || settings.volume === 0;
  const track = KART_MUSIC[status.track];
  useEffect(() => {
    if (!open) return;
    const outside = event => { if (!root.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  return <div className={`nk-sound-control${overlay ? ' is-overlay' : ''}${menu ? ' is-menu' : ''}`} ref={root}
    onKeyDown={event => { event.stopPropagation(); if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); } }}
    onKeyUp={event => event.stopPropagation()}>
    <button ref={trigger} className={`nk-sound-trigger${off ? ' is-muted' : ''}`} type="button" onClick={() => { sound.unlock(); setOpen(!open); }}
      aria-label="Ajustes de sonido" aria-expanded={open} aria-controls={id} title="Sonido y volumen">
      <Speaker off={off}/><b>{off ? 'OFF' : `${settings.volume}%`}</b>
    </button>
    {menu && !status.unlocked && !settings.muted && !open && <span className="nk-sound-unlock">Tocá para escuchar la intro</span>}
    {open && <section className="nk-sound-panel" id={id} aria-label="Control de sonido">
      <div className="nk-sound-heading"><div><small>NEONKART / AUDIO</small><h2>Sonido</h2></div>
        <button type="button" className={`nk-sound-toggle${!settings.muted ? ' is-on' : ''}`} onClick={() => change({ muted: !settings.muted })}
          aria-label={settings.muted ? 'Activar sonido' : 'Silenciar sonido'} aria-pressed={!settings.muted}><i/>{settings.muted ? 'OFF' : 'ON'}</button>
      </div>
      <div className="nk-sound-track"><span className={`nk-sound-equalizer${status.playing ? ' is-playing' : ''}`} aria-hidden="true"><i/><i/><i/><i/></span>
        <div><small>{track.scene}</small><strong>{track.title}</strong><span>{status.error ? 'No se pudo cargar la melodía' : !status.unlocked ? 'Tocá ON para activar el audio' : settings.muted || settings.volume === 0 ? 'Sonido desactivado' : settings.musicVolume === 0 ? 'Música silenciada' : status.playing ? 'REPRODUCIENDO' : 'EN PAUSA'}</span></div>
      </div>
      <label className="nk-sound-slider" htmlFor={`${id}-master`}><span>Volumen general <output>{settings.volume}%</output></span>
        <input id={`${id}-master`} type="range" min="0" max="100" step="1" value={settings.volume} aria-label="Volumen general" aria-valuetext={`${settings.volume} por ciento`}
          style={{ '--volume': `${settings.volume}%` }} onChange={event => change({ volume: Number(event.target.value) })}/>
      </label>
      <label className="nk-sound-slider is-music" htmlFor={`${id}-music`}><span>Música <output>{settings.musicVolume}%</output></span>
        <input id={`${id}-music`} type="range" min="0" max="100" step="1" value={settings.musicVolume} aria-label="Volumen de música" aria-valuetext={`${settings.musicVolume} por ciento`}
          style={{ '--volume': `${settings.musicVolume}%` }} onChange={event => change({ musicVolume: Number(event.target.value) })}/>
      </label>
      <div className="nk-sound-footer"><span>Configuración guardada</span><button type="button" onClick={() => { setOpen(false); trigger.current?.focus(); }}>LISTO <span aria-hidden="true">✓</span></button></div>
    </section>}
  </div>;
}
