import React from 'react';
import { ItemIcon } from './KartItemHud.jsx';
import { describeKartNotice } from './kartNotice.js';
import './kart-notice.css';

function NoticeIcon({ type }) {
  const paths = {
    heart: <path d="M20.8 5.3a5.5 5.5 0 0 0-7.8 0L12 6.4l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.9a5.5 5.5 0 0 0 0-7.8Z"/>,
    warning: <><path d="m12 3 10 18H2Z"/><path d="M12 9v5m0 3v.1"/></>,
    snow: <><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1"/></>,
    shield: <><path d="m12 2 9 4v6c0 6-9 10-9 10S3 18 3 12V6Z"/><path d="m7 12 3 3 7-7"/></>,
    flag: <><path d="M4 22V3c5-4 10 4 16 0v12c-6 4-11-4-16 0"/><path d="M9 3v11m6-9v11M4 9c5-4 10 4 16 0"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/></>,
  };
  return paths[type] ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]}</svg> : <ItemIcon type={type}/>;
}

function NoticeCard({ message, remaining, duration = 1.8, touch }) {
  const data = describeKartNotice(message, touch);
  const progress = Math.max(0, Math.min(1, (remaining ?? duration) / Math.max(.1, duration)));
  return <article className={`nk-notice-card is-${data.tone}${progress < .14 ? ' is-leaving' : ''}`}
    style={{ '--notice-accent': data.color, '--notice-progress': progress }} aria-hidden="true">
    <div className="nk-notice-heading"><span><i/>{data.category}</span><b>NEONKART <em>///</em></b></div>
    <div className="nk-notice-body">
      <div className="nk-notice-icon"><NoticeIcon type={data.icon}/><i/></div>
      <div className="nk-notice-copy"><h2>{data.title}</h2>{data.detail && <p>{data.detail}</p>}</div>
      {data.metric && <div className="nk-notice-metric"><strong>{data.metric}</strong><small>{data.unit}</small></div>}
    </div>
    {data.action && <div className="nk-notice-action"><span>LISTO PARA USAR</span><b>{data.action.key && <kbd>{data.action.key}</kbd>}{data.action.label}</b></div>}
    <div className="nk-notice-lifetime"><i/></div>
  </article>;
}

export default function KartNotice({ message, eventKey, remaining, duration, touch = false }) {
  return <div className="nk-notices" role="status" aria-live="polite" aria-atomic="true">
    <span className="nk-notice-announcement">{message || ''}</span>
    {message && <NoticeCard key={eventKey || message} message={message} remaining={remaining} duration={duration} touch={touch}/>}
  </div>;
}
