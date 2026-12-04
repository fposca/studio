import React, { useState } from 'react';
import { BloomIcon } from './NeonBloomHUD.jsx';

const LINES = [
  { speaker: 'EMPLEADO', text: 'Bienvenido a NeonBurguer. Esta noche no vendemos solo hamburguesas.' },
  { speaker: 'NEONBOY', text: 'Necesito algo más fuerte para abrirme paso entre los zombis.' },
  { speaker: 'EMPLEADO', text: 'Tengo granadas, lanzallamas, motosierra, ametralladora y un cañón de plasma. También armadura y vida extra. Pagás con las monedas N que juntaste.' },
];

export function NeonBloomVendorDialogue({ balance, hero, onShop, onClose }) {
  const [line, setLine] = useState(0);
  const current = LINES[line];
  return <div className="bloom-vendor-overlay">
    <section className="bloom-vendor-panel" role="dialog" aria-modal="true" aria-label="Conversación con el vendedor">
      <div className="bloom-vendor-tag"><span className="bloom-vendor-light"/> NEONBURGUER / MOSTRADOR <span>01 / 03</span></div>
      <div className="bloom-vendor-conversation">
        <div className="bloom-vendor-avatar" aria-hidden="true"><span>NB</span><small>EMPLEADO</small></div>
        <div className="bloom-vendor-copy"><small>{current.speaker==='NEONBOY'?hero.name:'EMPLEADO'} / {String(line+1).padStart(2,'0')}</small><p>{current.text}</p></div>
        <div className="bloom-vendor-balance"><span>TUS MONEDAS</span><strong>◉ {balance} N</strong></div>
      </div>
      <div className="bloom-vendor-actions">
        <button className="bloom-vendor-back" onClick={onClose}>VOLVER AL JUEGO</button>
        {line<LINES.length-1?<button className="bloom-vendor-next" onClick={()=>setLine(line+1)}>SEGUIR <BloomIcon name="arrow"/></button>
          :<button className="bloom-vendor-next" onClick={onShop}>VER ARMAMENTO <BloomIcon name="arrow"/></button>}
      </div>
    </section>
  </div>;
}
