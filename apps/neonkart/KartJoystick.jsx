import React, { useEffect, useRef } from 'react';
import { kartStickInput } from './kartTouchInput.js';

export default function KartJoystick({ game, onFoot = false }) {
  const root = useRef(null), pointer = useRef(null);
  const release = () => {
    pointer.current = null;
    game?.setJoystick(0, 0);
    root.current?.style.setProperty('--stick-x', '0px');
    root.current?.style.setProperty('--stick-y', '0px');
    root.current?.removeAttribute('data-active');
  };
  useEffect(() => {
    const hidden = () => { if (document.hidden) release(); };
    window.addEventListener('blur', release); document.addEventListener('visibilitychange', hidden);
    return () => { window.removeEventListener('blur', release); document.removeEventListener('visibilitychange', hidden); release(); };
  }, [game]);
  const move = event => {
    if (pointer.current !== event.pointerId) return;
    const r = root.current.getBoundingClientRect();
    const stick = kartStickInput(event.clientX - r.left - r.width / 2, event.clientY - r.top - r.height / 2, r.width * .29);
    root.current.style.setProperty('--stick-x', `${stick.px}px`);
    root.current.style.setProperty('--stick-y', `${stick.py}px`);
    game?.setJoystick(stick.x, stick.y);
  };
  return <div className="nk-joystick-dock">
    <button ref={root} type="button" className="nk-joystick" aria-label={onFoot ? "Joystick para caminar: adelante, atrás y lateralmente" : "Joystick de conducción: arriba acelerar, abajo frenar, lados girar"}
      onPointerDown={event => { event.preventDefault(); if (pointer.current !== null) return; pointer.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); event.currentTarget.dataset.active = 'true'; move(event); }}
      onPointerMove={move} onPointerUp={event => { if (pointer.current === event.pointerId) release(); }}
      onPointerCancel={event => { if (pointer.current === event.pointerId) release(); }}
      onLostPointerCapture={event => { if (pointer.current === event.pointerId) release(); }}>
      <svg viewBox="0 0 100 100" fill="none" aria-hidden="true"><circle cx="50" cy="50" r="43" stroke="currentColor" strokeOpacity=".4" strokeDasharray="42 5 3 5"/><path d="m44 19 6-5 6 5m-12 62 6 5 6-5M19 44l-5 6 5 6m62-12 5 6-5 6" stroke="currentColor" strokeWidth="1.6"/><circle cx="50" cy="50" r="29" stroke="currentColor" strokeOpacity=".2"/></svg>
      <span className="nk-joystick-thumb" aria-hidden="true"><i/></span>
    </button>
    <span className="nk-joystick-label" aria-hidden="true">{onFoot ? "CAMINAR" : "\u2193 FRENAR"}</span>
  </div>;
}
