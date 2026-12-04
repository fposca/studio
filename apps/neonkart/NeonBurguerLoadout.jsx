import React from 'react';
import { shopItem } from './NeonBurguerCatalog.js';
import { shopProductThumbnail } from './NeonBurguerArt.js';

export default function NeonBurguerLoadout({ vehicle, onStockWheels }) {
  const motor = shopItem(`motor${vehicle.motor}`), wheel = shopItem(vehicle.wheel);
  const ammo = vehicle.raceAmmo || vehicle.ammo;
  return <details className="nk-burger-fitout">
    <summary><span>EQUIPAMIENTO INSTALADO</span><b>{motor ? `Motor ${vehicle.motor}` : 'Motor de serie'} · {wheel?.name || 'Ruedas de serie'}{vehicle.chains ? ' / Cadenas instaladas' : ' / Sin cadenas'} · {vehicle.mounts?.length || 0} armas del kart · {vehicle.footWeapons?.length || 0} a pie · {Object.values(ammo || {}).reduce((sum, value) => sum + value, 0)} cargas · {vehicle.shields || 0} escudos</b></summary>
    <div className="nk-burger-fitout-body">
      <div className="nk-burger-fitout-parts">
        {[{item:motor, fallback:'motor1', name:'Motor de serie'}, {item:wheel, fallback:'jump', name:'Ruedas de serie'}, {item:vehicle.chains?shopItem('snowChains'):null, fallback:'snowChains', name:'Sin cadenas'}].map(part=><div key={part.fallback}>
          <img src={shopProductThumbnail(part.item?.id || part.fallback)} className={part.item?'':'is-stock'} alt="" width="64" height="44"/>
          <span>{part.item?.name || part.name}</span>
        </div>)}
      </div>
      <div className="nk-burger-fitout-parts"><div><img src={shopProductThumbnail('shieldPack')} alt="" width="64" height="44"/><span>Escudo de protección</span><b>{vehicle.shields || 0}/9</b></div></div>
      {wheel&&<button type="button" onClick={onStockWheels}>VOLVER A RUEDAS DE SERIE · GRATIS</button>}
      <div className="nk-burger-fitout-weapons">
        {[['shrapnel','shrapnelMount','Metralleta'],['bazooka','bazookaMount','Bazuca'],['water','waterMount','Pulso de agua'],['harpoon','harpoonMount','Arpón abisal']].map(([id,art,label])=><div key={id}>
          <img src={shopProductThumbnail(art)} className={vehicle.mounts?.includes(id)?'':'is-stock'} alt="" width="54" height="38"/>
          <span>{label}<small>{vehicle.mounts?.includes(id)?'Montura instalada':'Sin montura'}</small></span>
          <b>{ammo?.[id] || 0}<small>{vehicle.raceAmmo?'cargas ahora':'reservadas'}</small></b>
        </div>)}
      </div>
      {vehicle.footWeapons?.length>0&&<div className="nk-burger-fitout-weapons">
        {vehicle.footWeapons.map(type=>{
          const item=shopItem(({shotgun:'footShotgun',flamethrower:'footFlamethrower',rocketLauncher:'footRocketLauncher'})[type]);
          return <div key={type}><img src={shopProductThumbnail(item.id)} alt="" width="54" height="38"/><span>{item.name}<small>A pie / Q elegir / F disparar</small></span><b>{vehicle.footAmmo[type] || 0}<small>guardadas</small></b></div>;
        })}
      </div>}
      {(vehicle.cosmetics?.length>0||vehicle.avatar?.length>0)&&<p>Adornos: {vehicle.cosmetics?.map(id=>shopItem(id)?.name).join(', ')||'ninguno'} ? A pie: {vehicle.avatar?.map(id=>shopItem(id)?.name).join(', ')||'sin mejoras'}.</p>}
      <p>Las mejoras quedan en este vehículo. La munición del kart se carga al largar. Las cargas a pie se conservan hasta dispararlas. Cambiá de arma con Q.</p>
    </div>
  </details>;
}
