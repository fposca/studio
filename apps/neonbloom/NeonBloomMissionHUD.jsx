import React from 'react';
import { BloomIcon } from './NeonBloomHUD.jsx';
import { caminitoPoint, CAMINITO_END } from './NeonBloomCaminitoPath.js';

function FloorPlan({ radar, goal, stage }) {
  if (!radar) return null;
  const cemetery=stage===2,city=stage===3,boca=stage===4;
  const start=stage===1?42:-4, end=stage===1?67:42;
  const scale=cemetery?180/123:city?180/320:180/(end-start);
  const x=v=>boca?8+(v+155)*.36:cemetery?50+(v+125)*3:city?50+v*1.2:50+v*4;
  const z=v=>boca?9+(5-v)*.95:cemetery?10+(16-v)*scale:city?10+(95-v)*scale:10+(v-start)*scale;
  const bocaRoad=boca?Array.from({length:37},(_,i)=>{const p=caminitoPoint(CAMINITO_END*i/36);return `${i?'L':'M'}${x(p.x).toFixed(1)} ${z(p.z).toFixed(1)}`;}).join(' '):null;
  return <svg className="bloom-floorplan" viewBox="0 0 100 200" role="img" aria-label="Plano del sector: tu personaje en blanco, enemigos en rojo y objetivo en amarillo">
    {boca?<><path d={bocaRoad} className="caminito-road"/><path d={bocaRoad} className="caminito-center"/><text x="30" y="12">LA BOCA</text><text x="49" y="110">CAMINITO</text><text x="75" y="189">SALIDA</text></>:city?<><rect x="16" y="10" width="68" height="180" rx="3"/>
      <path d={'M16 '+z(18)+'H84 M16 '+z(-30)+'H84 M16 '+z(-76)+'H84 M16 '+z(-125)+'H84 M16 '+z(-174)+'H84'} className="open"/>
      <text x="50" y={z(50)}>9 DE JULIO</text><text x="50" y={z(-12)}>OBELISCO</text><text x="50" y={z(-102)}>AVENIDA</text>
    </>:cemetery?<><rect x="13" y="10" width="74" height="180" rx="3"/>
      <path d={'M13 '+z(-22)+'H87 M13 '+z(-64)+'H87'} className="open"/>
      <text x="50" y={z(3)}>PORTICO</text><text x="50" y={z(-44)}>PANTEONES</text><text x="50" y={z(-88)}>CRIPTAS</text>
    </>:stage===1?<rect x="6" y="10" width="88" height="180" rx="3"/>:<>
      <rect x="18" y="10" width="64" height={23*scale} rx="3"/>
      <rect x="6" y={z(19)} width="88" height={23*scale} rx="3" className={radar.gateOpen?'':'locked'}/>
      <path d={'M34 '+z(19)+'H66'} className={radar.gateOpen?'open':'gate'}/>
      <text x="50" y={z(2)}>COMEDOR</text><text x="50" y={z(30)}>ARCADE</text>
    </>}
    {radar.enemies.map((p,i)=><circle key={i} cx={x(p.x)} cy={z(p.z)} r={p.warning?2.8:2} className={p.warning?'incoming':'enemy'}/>)}
    {goal?.x!==undefined&&<g transform={'translate('+x(goal.x)+' '+z(goal.z)+')'}><circle r="5" className="target"/><circle r="1.7" fill="#ffe082"/></g>}
    <g transform={'translate('+x(radar.x)+' '+z(radar.z)+') rotate('+(-radar.yaw*180/Math.PI)+')'}><path d="M0 -5 L3.5 4 L0 2 L-3.5 4Z" className="player"/></g>
  </svg>;
}
export function NeonBloomMissionHUD({ snapshot, onInteract }) {
  const {goal,radar,stage,interaction,boss,combo,comboTime}=snapshot;
  return <>
    {goal&&<aside className="bloom-mission">
      <div className="bloom-mission-heading"><span><BloomIcon name="target"/> OBJETIVO ACTUAL</span><b>{goal.distance!==undefined?goal.distance+' m':'EN CURSO'}</b></div>
      <h2>{goal.title}</h2><p>{goal.hint}</p>
      <details className="bloom-map"><summary><span className="bloom-map-label"><BloomIcon name="map"/> VER PLANO</span><span className="bloom-map-toggle">+</span></summary><div><FloorPlan radar={radar} goal={goal} stage={stage}/><ul><li className="you">Vos</li><li className="danger">Horda</li><li className="goal">Objetivo</li></ul></div></details>
    </aside>}
    {interaction&&<button className="bloom-interact" onClick={onInteract}><kbd>E</kbd><span>{interaction.label}<small>TOCÁ O PRESIONÁ E</small></span><BloomIcon name="arrow"/></button>}
    {comboTime>0&&combo>1&&<div className="bloom-combo"><strong>×{combo}</strong><span>COMBO<small>PUNTOS EXTRA</small></span><i style={{width:100*comboTime/6+'%'}}/></div>}
    {boss&&<aside className="bloom-boss" data-casting={boss.casting} aria-label={'Jefe: '+boss.name}>
      <div><b><BloomIcon name="skull"/> {boss.name}</b><span>{Math.ceil(100*boss.hp/boss.maxHp)}% VIDA</span></div>
      <div className="bloom-track" role="progressbar" aria-label={'Vida de '+boss.name} aria-valuemin={0} aria-valuemax={boss.maxHp} aria-valuenow={Math.ceil(boss.hp)}><i style={{width:Math.max(0,100*boss.hp/boss.maxHp)+'%'}}/></div>
      <small className="bloom-boss-cue">{boss.casting?'HECHIZO DE TIERRA / MOVETE DE LA MARCA':boss.hint}</small>
    </aside>}
  </>;
}
