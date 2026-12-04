import React, { useEffect, useRef, useState } from 'react';
import { BLOOM_CATALOG } from './NeonBloomEconomy.js';
import { BloomIcon } from './NeonBloomHUD.jsx';

const thumbnails=import.meta.glob('./assets/shop/*.webp',{eager:true,query:'?url',import:'default'});
const CATEGORIES=[
  {id:'weapon',label:'ARMAS',icon:'target',note:'Se equipan al comprar. Munici\u00f3n inicial en cada partida.'},
  {id:'upgrade',label:'MEJORAS',icon:'pulse',note:'Mejoras permanentes para tu personaje.'},
  {id:'supply',label:'SUMINISTROS',icon:'spark',note:'Recargas y salud para la partida en curso.'},
];
const FEATURES={grenade:'ALTO DA\u00d1O DE \u00c1REA',flamethrower:'CORTA DISTANCIA',chainsaw:'SIN MUNICIONES',machineGun:'FUEGO R\u00c1PIDO',laser:'POTENCIA MÁXIMA',armorHeavy:'DEFENSA +16%',extraLife:'SALUD M\u00c1XIMA +25',shotgunPower:'DA\u00d1O +35%',rocketPower:'DA\u00d1O +40%',speed:'VELOCIDAD +12%',armor:'DEFENSA +18%',grenadeAmmo:'4 UNIDADES',fuel:'45 DE COMBUSTIBLE',machineGunAmmo:'60 UNIDADES',laserAmmo:'18 CARGAS',shotgunAmmo:'8 CARTUCHOS',rocketAmmo:'2 COHETES',medkit:'RECUPER\u00c1 35 HP'};
const pageCapacity=()=>window.innerHeight<=560?(window.innerWidth>=720?3:2):window.innerWidth<720?4:6;

export function NeonBloomShop({ hero, wallet, inGame, atVendor=false, onBuy, onClose }) {
  const [message,setMessage]=useState(''),[category,setCategory]=useState('weapon'),[page,setPage]=useState(0),[capacity,setCapacity]=useState(pageCapacity);
  const panel=useRef(null),close=useRef(onClose);close.current=onClose;
  useEffect(()=>{
    const resize=()=>{setCapacity(pageCapacity());setPage(0);};window.addEventListener('resize',resize);
    const previous=document.activeElement;panel.current?.querySelector('[role="tab"]')?.focus();
    const key=event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close.current();return;}
      if(event.key!=='Tab')return;
      const targets=[...panel.current.querySelectorAll('button:not(:disabled):not([tabindex="-1"])')];
      const first=targets[0],last=targets.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
    };
    document.addEventListener('keydown',key,true);
    return()=>{window.removeEventListener('resize',resize);document.removeEventListener('keydown',key,true);previous?.focus();};
  },[]);
  function buy(id){
    const result=onBuy(id);
    setMessage(result?.ok ? result.item.name+' comprado para '+hero.name+'.' : result?.reason||'No se pudo completar la compra.');
  }
  function selectCategory(id){setCategory(id);setPage(0);}
  function tabKey(event,index){
    let next;
    if(event.key==='ArrowRight')next=(index+1)%CATEGORIES.length;
    if(event.key==='ArrowLeft')next=(index+CATEGORIES.length-1)%CATEGORIES.length;
    if(event.key==='Home')next=0;if(event.key==='End')next=CATEGORIES.length-1;
    if(next===undefined)return;event.preventDefault();event.stopPropagation();
    selectCategory(CATEGORIES[next].id);document.getElementById('bloom-shop-tab-'+CATEGORIES[next].id)?.focus();
  }
  const items=BLOOM_CATALOG.filter(item=>item.kind===category),pages=Math.ceil(items.length/capacity),currentPage=Math.min(page,pages-1);
  const shown=items.slice(currentPage*capacity,(currentPage+1)*capacity),activeCategory=CATEGORIES.find(item=>item.id===category);
  return <div className="bloom-shop-overlay" onMouseDown={event=>{if(event.target===event.currentTarget)onClose();}}>
    <section ref={panel} className="bloom-shop-panel" role="dialog" aria-modal="true" aria-labelledby="bloom-shop-title">
      <header className="bloom-shop-header">
        <div><span className="bloom-shop-kicker">{atVendor?'NEONBURGUER / VENDEDOR':'NEONBOY UNIVERSE / ARMER\u00cdA'}</span><h2 id="bloom-shop-title">EQUIPATE PARA LA <span>NOCHE.</span></h2><p><i/> EQUIPAMIENTO DE <b>{hero.name}</b></p></div>
        <div className="bloom-shop-wallet"><small>TUS MONEDAS</small><strong><i aria-hidden="true">N</i>{wallet.balance?.toLocaleString('es-AR')||0}<em>N</em></strong></div>
        <button className="bloom-shop-close" onClick={onClose} aria-label="Cerrar tienda">&times;</button>
      </header>
      <nav className="bloom-shop-tabs" role="tablist" aria-label="Categor&iacute;as de la armer&iacute;a">
        {CATEGORIES.map((tab,index)=><button key={tab.id} id={'bloom-shop-tab-'+tab.id} type="button" role="tab" aria-selected={category===tab.id} aria-controls="bloom-shop-products" tabIndex={category===tab.id?0:-1} onClick={()=>selectCategory(tab.id)} onKeyDown={event=>tabKey(event,index)}><BloomIcon name={tab.icon}/><span>{tab.label}</span><b>{String(BLOOM_CATALOG.filter(item=>item.kind===tab.id).length).padStart(2,'0')}</b></button>)}
      </nav>
      <div className="bloom-shop-body" id="bloom-shop-products" role="tabpanel" aria-labelledby={'bloom-shop-tab-'+category}>
        <div className="bloom-shop-section"><span>{activeCategory.note}</span><small>{items.length} PRODUCTOS</small></div>
        <div className="bloom-shop-grid" key={category+'-'+currentPage}>
          {shown.map(item=>{
            const owned=item.kind!=='supply'&&wallet.upgrades?.[item.id];
            const lockedSupply=item.kind==='supply'&&item.weapon&&!wallet.upgrades?.[item.weapon];
            const unavailable=item.kind==='supply'&&!inGame;
            const disabled=owned||lockedSupply||unavailable||wallet.balance<item.price;
            const status=owned?'EQUIPADA':lockedSupply?'REQUIERE EL ARMA':unavailable?'DURANTE LA PARTIDA':wallet.balance<item.price?'FALTAN '+(item.price-wallet.balance)+' N':'COMPRAR';
            return <article className={'bloom-shop-item'+(owned?' is-owned':'')} key={item.id}>
              <div className="bloom-shop-thumbnail">
                <span className="bloom-shop-item-tag">{FEATURES[item.id]}</span>
                <img src={thumbnails['./assets/shop/'+item.id+'.webp']} alt="" width="480" height="240" draggable="false"/>
                <span className="bloom-shop-item-price">{item.price} <small>N</small></span>
                {owned&&<span className="bloom-shop-owned-mark" aria-label="Comprada">&#10003;</span>}
              </div>
              <div className="bloom-shop-item-copy"><h3>{item.name}</h3><p>{item.detail}</p></div>
              <button disabled={disabled} onClick={()=>buy(item.id)}><span>{owned&&<span aria-hidden="true">&#10003; </span>}{status}</span>{!disabled&&<BloomIcon name="arrow"/>}</button>
            </article>;
          })}
        </div>
      </div>
      <footer className="bloom-shop-footer">
        <span className="bloom-shop-receipt" role="status" aria-live="polite">{message||'Compras guardadas autom\u00e1ticamente.'}</span>
        <div className="bloom-shop-pagination" aria-label="P&aacute;ginas de productos"><button disabled={currentPage===0} onClick={()=>setPage(currentPage-1)} aria-label="P&aacute;gina anterior"><BloomIcon name="chevron"/></button><span aria-live="polite"><b>{currentPage+1}</b> / {pages}</span><button disabled={currentPage>=pages-1} onClick={()=>setPage(currentPage+1)} aria-label="P&aacute;gina siguiente"><BloomIcon name="chevron"/></button></div>
        <button className="bloom-shop-back" onClick={onClose}>VOLVER <BloomIcon name="arrow"/></button>
      </footer>
    </section>
  </div>;
}
