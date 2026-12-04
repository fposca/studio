import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NeonBloomGame } from './NeonBloomGame.js';
import { NeonBloomDefeat } from './NeonBloomDefeat.jsx';
import { NeonBloomVictory } from './NeonBloomVictory.jsx';
import { NeonBloomLoading } from './NeonBloomLoading.jsx';
import ScoreRewards from '../neonkart/ScoreRewards.jsx';
import { HEROES, STAGES, WEAPONS } from './NeonBloomData.js';
import { NeonBloomMissionHUD } from './NeonBloomMissionHUD.jsx';
import { BloomIcon, BloomStatus, BloomHealth, BloomArsenal } from './NeonBloomHUD.jsx';
import { NeonBloomShop } from './NeonBloomShop.jsx';
import { NeonBloomVendorDialogue } from './NeonBloomVendorDialogue.jsx';
import './neonbloom.css';
import './neonbloom-mission.css';
import './neonbloom-menu.css';
import './neonbloom-hud.css';
import './neonbloom-brand.css';
import './neonbloom-rewards.css';
import './neonbloom-pause.css';
import './neonbloom-sound.css';
import './neonbloom-city.css';
import './neonbloom-shop.css';
import './neonbloom-vendor.css';
import './neonbloom-menu-v2.css';

const logoUrl = new URL('./assets/branding/zombie-neon-logo.webp', import.meta.url).href;
function BloomLogo({className = ''}) {
  return <img className={'bloom-logo '+className} src={logoUrl} alt="Zombie Neon" width="1200" height="562" draggable="false"/>;
}

const portrait = {
  original: new URL('./assets/heroes/original.webp', import.meta.url).href,
  fast: new URL('./assets/heroes/fast.webp', import.meta.url).href,
  zombie: new URL('./assets/heroes/zombie.webp', import.meta.url).href,
  icecream: new URL('./assets/heroes/icecream.webp', import.meta.url).href,
};
const characterNotes = {
  original: { label: 'ORIGINAL', role: 'EQUILIBRADO', note: 'Versátil y listo para cualquier pelea.' },
  fast: { label: 'VELOZ', role: 'VELOCIDAD', note: 'El primero en entrar. El último en ser alcanzado.' },
  zombie: { label: 'ZOMBIE', role: 'POTENCIA', note: 'Cada disparo pesa más. Avanza a su ritmo.' },
  icecream: { label: 'HELADERO', role: 'RESISTENCIA', note: 'Aguanta el castigo y sigue peleando.' },
};
const heroStatLabels = [
  ['speed', 'VELOCIDAD'],
  ['weaponPower', 'ATAQUE'],
  ['resistance', 'RESISTENCIA'],
];
function SoundControl({ snapshot, onVolume, onMute, variant = '' }) {
  const volume = snapshot.soundVolume ?? 70, muted = snapshot.soundMuted ?? false;
  return <div className={'bloom-sound-control '+variant} role="group" aria-label="Control de sonido">
    <button type="button" onClick={onMute} aria-label={muted?'Activar sonido':'Silenciar sonido'} title={muted?'Activar sonido':'Silenciar sonido'} aria-pressed={muted}>
      <BloomIcon name={muted?'volumeOff':'volume'}/><span>SONIDO</span>
    </button>
    <input type="range" min="0" max="100" step="1" value={volume} onChange={event=>onVolume(Number(event.target.value))} aria-label="Volumen general" aria-valuetext={muted?'Silenciado':volume+' por ciento'}/>
    <output>{muted?'OFF':volume+'%'}</output>
  </div>;
}

function PauseScreen({ snapshot, stage, onResume, onMenu, onShop, onVolume, onMute }) {
  const hero=HEROES.find(item=>item.id===snapshot.hero)||HEROES[0];
  return <div className="bloom-overlay bloom-pause-overlay">
    <section className="bloom-pause-panel" role="dialog" aria-modal="true" aria-labelledby="bloom-pause-title">
      <div className="bloom-pause-topline"><span><i/> PARTIDA DETENIDA</span><span>{String(snapshot.stage+1).padStart(2,'0')} / {String(STAGES.length).padStart(2,'0')} ESCENARIOS</span></div>
      <div className="bloom-pause-content">
        <div className="bloom-pause-copy">
          <BloomLogo className="bloom-pause-logo"/>
          <p className="bloom-pause-eyebrow">LA NOCHE SIGUE AFUERA</p>
          <h2 id="bloom-pause-title">PAUSA<span>.</span></h2>
          <p className="bloom-pause-description">Tomá aire. Cuando vuelvas, seguís desde el mismo lugar.</p>
          <div className="bloom-pause-progress" aria-label="Progreso de la partida">
            <div><small>ESCENARIO</small><strong>{stage.name}</strong></div>
            <div><small>OLEADA</small><strong>{String(snapshot.wave+1).padStart(2,'0')} <em>/ {String(stage.waves.length).padStart(2,'0')}</em></strong></div>
            <div><small>PUNTOS</small><strong>{snapshot.score.toLocaleString('es-AR')}</strong></div>
          </div>
          <SoundControl snapshot={snapshot} onVolume={onVolume} onMute={onMute} variant="is-pause"/>
          <div className="bloom-pause-actions">
            <button className="bloom-pause-continue" onClick={onResume} autoFocus><span className="bloom-pause-play" aria-hidden="true"/> CONTINUAR <BloomIcon name="arrow"/></button>
            <button className="bloom-pause-shop" onClick={onShop}>N ARMERIA / {snapshot.balance||0} N</button>
            <button className="bloom-pause-menu" onClick={onMenu}><span className="bloom-pause-back" aria-hidden="true"><BloomIcon name="arrow"/></span> VOLVER AL MENU</button>
          </div>
          <div className="bloom-pause-footnote"><kbd>ESC</kbd> CONTINUAR <i/> {hero.name}</div>
        </div>
        <div className="bloom-pause-hero" style={{'--pause-accent':hero.accent}} aria-hidden="true">
          <span className="bloom-pause-hero-number">0{HEROES.findIndex(item=>item.id===hero.id)+1}</span>
          <div className="bloom-pause-hero-halo"/>
          <img src={portrait[hero.id]} alt="" width="768" height="960" draggable="false"/>
          <span className="bloom-pause-hero-label">{hero.name}</span>
        </div>
      </div>
    </section>
  </div>;
}

function App() {
  const mount=useRef(null),game=useRef(null);
  const [selected,setSelected]=useState('original');
  const [shopOpen,setShopOpen]=useState(false);
  const [snapshot,setSnapshot]=useState({phase:'menu',stage:0,wave:0,score:0,hp:100,weapon:'pistol',ammo:{shotgun:20,rocketLauncher:4},remaining:0,view:'third',locked:false});
  useEffect(()=>{const instance=new NeonBloomGame(mount.current,setSnapshot);game.current=instance;return()=>{game.current=null;instance.dispose();};},[]);
  const phase=snapshot.phase,stage=STAGES[snapshot.stage]||STAGES[0];
  useEffect(()=>{if(phase!=='menu'&&phase!=='paused')setShopOpen(false);},[phase]);
  const chosen=HEROES.find(h=>h.id===selected)||HEROES[0];
  const chosenIndex=HEROES.findIndex(h=>h.id===chosen.id)+1;
  const waveCount=STAGES.reduce((total,item)=>total+item.waves.length,0);
  const touch=(code)=>({onPointerDown:e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);game.current?.setTouch(code,true);},
    onPointerUp:e=>{e.preventDefault();game.current?.setTouch(code,false);},onPointerCancel:()=>game.current?.setTouch(code,false)});
  const action=(fn)=>({onPointerDown:e=>{e.preventDefault();fn();}});
  const activeHero=HEROES.find(hero=>hero.id===snapshot.hero)||HEROES[0];
  const shopHero=phase==='menu'?chosen:activeHero;
  return <div className={(phase==='menu'?'bloom-app is-menu':'bloom-app')+(snapshot.rewards?.length?' has-rewards':'')}>
    <div className="bloom-stage" ref={mount} aria-label="Escenario 3D de NeonBloom" />
    <div className="bloom-vignette" />
    {snapshot.damageFlash>0&&<div className="bloom-damage-flash" key={snapshot.damageFlash} aria-hidden="true" />}
    <header className="bloom-top">
      <div className="bloom-brand"><BloomLogo className="bloom-brand-logo"/><small>NEONBOY UNIVERSE · BEAT ’EM UP 3D</small></div>
      {phase!=='menu'&&phase!=='loading'&&<BloomStatus snapshot={snapshot} stage={stage}/>}
      <div className="bloom-top-actions"><SoundControl snapshot={snapshot} onVolume={value=>game.current?.setSoundVolume(value)} onMute={()=>game.current?.toggleSound()}/>{phase==='playing'&&<><button className="bloom-camera" onClick={()=>game.current?.toggleView()} aria-label={snapshot.view==='first'?'Activar vista en tercera persona':'Activar vista en primera persona'}><BloomIcon name="camera"/><span>{snapshot.view==='first'?'1ª PERSONA':'3ª PERSONA'}</span><kbd>V</kbd></button><button className="bloom-pause" onClick={()=>game.current?.pause()} aria-label="Pausar juego"><BloomIcon name="pause"/><span>PAUSA</span></button></>}</div>
    </header>
    {phase==='playing'&&<div className="bloom-hud">
      {!snapshot.driving&&snapshot.view==='first'&&<div className="bloom-crosshair" aria-hidden="true"><i/><i/><i/><i/></div>}
      <BloomHealth hp={snapshot.hp} maxHp={snapshot.maxHp||100} armor={Boolean(snapshot.upgrades?.armor||snapshot.upgrades?.armorHeavy)} name={HEROES.find(h=>h.id===snapshot.hero)?.name||'NEONBOY'}/>
      {!snapshot.driving&&<BloomArsenal weapons={WEAPONS} snapshot={snapshot} orbCooldown={game.current?.orbCooldown||0} onSelect={id=>game.current?.selectWeapon(id)} onOrb={()=>game.current?.orb()}/>}
      {snapshot.driving&&<aside className="bloom-drive-hud"><small>RUTA DE EVACUACION / BUENOS AIRES</small><strong>{snapshot.vehicleName}</strong><div><b>{Math.round(snapshot.vehicleSpeed*3.6)} <small>KM/H</small></b><span>{snapshot.runovers} ATROPELLADOS</span></div><p>W ACELERAR &middot; S MARCHA ATRAS &middot; A/D GIRAR &middot; V VISTA INTERNA &middot; C CENTRAR &middot; E BAJAR</p></aside>}
      <NeonBloomMissionHUD snapshot={snapshot} onInteract={()=>game.current?.interact()}/>
      {snapshot.notice&&!snapshot.rewards?.length&&<div className="bloom-notice" key={snapshot.notice+snapshot.wave} role="status"><BloomIcon name="spark"/><span>{snapshot.notice}</span></div>}
      <div className="bloom-controls">{snapshot.driving?'W / FLECHA ARRIBA ACELERAR \u00b7 S / FLECHA ABAJO RETROCEDER \u00b7 A/D GIRAR \u00b7 V VISTA INTERNA / EXTERNA \u00b7 C CENTRAR C\u00c1MARA \u00b7 E BAJAR / INTERACTUAR \u00b7 ATROPELL\u00c1 PARA SUMAR PUNTOS':snapshot.view==='first'?`W/S AVANZAR · A/D GIRAR · Z/X LATERAL · RATÓN MIRAR${snapshot.locked?' · ESC LIBERAR':' · CLIC CAPTURA'} · CLIC/J DISPARAR · K PATADA · L ORBE · E INTERACTUAR · V VISTA`:'W/S AVANZAR · A/D GIRAR · Z/X LATERAL · SHIFT CORRER · ARRASTRAR RATÓN CÁMARA · RUEDA ZOOM · CLIC/J DISPARAR · K PATADA · L ORBE · E INTERACTUAR · V VISTA'}</div>
      <div className="bloom-touch"><div className="bloom-pad"><button className="up" {...touch('up')}>▲</button><button className="left" {...touch('left')}>◀</button><button className="down" {...touch('down')}>▼</button><button className="right" {...touch('right')}>▶</button></div>{snapshot.driving&&<div className="bloom-touch-actions"><button {...action(()=>game.current?.interact())}>{snapshot.interaction?.id==='city-exit'?'FINALIZAR / E':'BAJAR / E'}</button></div>}{!snapshot.driving&&<div className="bloom-touch-actions"><button {...touch('fire')}>DISPARAR</button><button {...action(()=>game.current?.kick())}>PATADA</button><button {...action(()=>game.current?.orb())}>ORBE</button></div>}</div>
    </div>}
    {(phase==='playing'||phase==='paused')&&<ScoreRewards className="bloom-rewards" rewards={snapshot.rewards} paused={phase==='paused'} onFinish={id=>game.current?.finishReward(id)}/>}
    {phase==='menu'&&<main className="bloom-menu bloom-menu-v2" style={{'--selected-accent':chosen.accent}}>
      <section className="bloom-menu-copy" aria-labelledby="bloom-menu-title">
        <div className="bloom-menu-intro">
          <p className="bloom-eyebrow"><i/> NEONBOY UNIVERSE <span>SUPERVIVENCIA / 3D</span></p>
          <h1 id="bloom-menu-title"><BloomLogo className="bloom-menu-logo"/></h1>
          <p className="bloom-menu-hook"><span>EL TURNO TERMINÓ.</span><strong>LA NOCHE EMPIEZA.</strong></p>
          <p className="bloom-lead">NeonBurguer bajó las persianas. Los zombis se quedaron. Abrite paso hasta la última orden.</p>
          <div className="bloom-menu-facts"><span><b>{String(STAGES.length).padStart(2,'0')}</b> ESCENARIOS</span><span><b>{String(waveCount).padStart(2,'0')}</b> OLEADAS</span><span><b>01</b> MISIÓN</span></div>
        </div>
        <div className="bloom-menu-loadout">
          <div className="bloom-select-head"><span><em>01</em> ELEGÍ TU NEONBOY</span><b>{String(chosenIndex).padStart(2,'0')} <i>/</i> 04</b></div>
          <div className="bloom-heroes" role="group" aria-label="Elegí tu personaje">
            {HEROES.map((hero,index)=><button key={hero.id} className={selected===hero.id?'bloom-hero selected':'bloom-hero'} style={{'--hero-accent':hero.accent}} onClick={()=>setSelected(hero.id)} aria-label={hero.name} aria-pressed={selected===hero.id}>
              <small className="bloom-hero-index">0{index+1}</small>
              <img src={portrait[hero.id]} alt="" width="768" height="960" draggable="false"/>
              <span className="bloom-hero-label"><strong>{characterNotes[hero.id].label}</strong><small>{characterNotes[hero.id].role}</small></span><i className="bloom-selected-dot" aria-hidden="true"/>
            </button>)}
          </div>
          <div className="bloom-hero-stats" aria-label={'Atributos de '+chosen.name} aria-live="polite">
            {heroStatLabels.map(([key,label])=><div className="bloom-hero-stat" key={key}>
              <div><span>{label}</span><strong>{chosen.stats[key]}%</strong></div>
              <i className="bloom-hero-stat-track" aria-hidden="true"><i style={{width:chosen.stats[key]+'%'}}/></i>
            </div>)}
          </div>
        </div>
        <div className="bloom-menu-actions">
          <button className="bloom-start bloom-menu-start" onClick={()=>game.current?.loadGame(selected)}><span className="bloom-play-icon" aria-hidden="true">▷</span><span className="bloom-main-action-copy"><small>01 / EMPEZAR LA HISTORIA</small><strong>ENTRAR A NEONBURGUER</strong></span><span className="bloom-action-arrow" aria-hidden="true">↗</span></button>
          <button className="bloom-shop-launch" onClick={()=>setShopOpen(true)}><span className="bloom-coin-mark" aria-hidden="true">N</span><span className="bloom-shop-copy"><small>PREPARÁ TU EQUIPO</small><strong>ARMERÍA Y MEJORAS</strong></span><b>{snapshot.balance||0} N <span aria-hidden="true">→</span></b></button>
          <div className="bloom-preview-row" aria-label="Acceso directo a escenarios">
            <button className="bloom-preview" onClick={()=>game.current?.loadGame(selected,2)}><span className="bloom-preview-index">03</span><span className="bloom-preview-copy"><small>IR AL ESCENARIO</small><strong>PROBAR RECOLETA</strong></span><span className="bloom-preview-arrow" aria-hidden="true">↗</span></button>
            <button className="bloom-preview" onClick={()=>game.current?.loadGame(selected,3)}><span className="bloom-preview-index">04</span><span className="bloom-preview-copy"><small>IR AL ESCENARIO</small><strong>PROBAR BUENOS AIRES</strong></span><span className="bloom-preview-arrow" aria-hidden="true">↗</span></button>
            <button className="bloom-preview" onClick={()=>game.current?.loadGame(selected,4)}><span className="bloom-preview-index">05</span><span className="bloom-preview-copy"><small>IR AL ESCENARIO</small><strong>PROBAR CAMINITO</strong></span><span className="bloom-preview-arrow" aria-hidden="true">↗</span></button>
          </div>
        </div>
      </section>
      <section className="bloom-character" aria-label="Personaje seleccionado">
        <div className="bloom-character-topline"><span>PERSONAJE ACTIVO</span><b>{String(chosenIndex).padStart(2,'0')} / 04</b></div>
        <div className="bloom-character-halo" aria-hidden="true"/>
        <div className="bloom-character-number" aria-hidden="true">0{chosenIndex}</div>
        <div className="bloom-character-ground" aria-hidden="true"/>
        <img className="bloom-character-render" key={chosen.id} src={portrait[chosen.id]} alt={chosen.name+' de pie'} width="768" height="960" draggable="false"/>
        <div className="bloom-character-caption" aria-live="polite">
          <span className="bloom-character-label"><i/> LISTO PARA EL COMBATE</span>
          <h2>{chosen.name}</h2><p>{characterNotes[chosen.id].note}</p>
          <div className="bloom-menu-arsenal" aria-label="Arsenal disponible"><span>PISTOLA</span><span>ESCOPETA</span><span>BAZOOKA</span><span>PATADA</span><span>ORBE</span></div>
        </div>
      </section>
      <footer className="bloom-menu-footer"><div><b>01</b> NEONBURGUER <span>→</span> <b>02</b> EL DEPÓSITO <span>→</span> <b>03</b> RECOLETA <span>→</span> <b>04</b> BUENOS AIRES <span>→</span> <b>05</b> CAMINITO</div><span>LA CIUDAD ESPERA <i/> SOBREVIVÍ A LA ÚLTIMA ORDEN</span></footer>
    </main>}
    {shopOpen&&(phase==='menu'||phase==='paused')&&<NeonBloomShop atVendor={Boolean(snapshot.vendorOpen)} hero={shopHero} wallet={game.current?.getShopState(shopHero.id)||snapshot} inGame={phase==='paused'} onBuy={id=>game.current?.buyItem(id,shopHero.id)} onClose={()=>{setShopOpen(false);if(snapshot.vendorOpen)game.current?.resume();}}/>}
    {phase==='loading'&&<NeonBloomLoading snapshot={snapshot} stage={STAGES[snapshot.loadingStage ?? snapshot.stage]||stage} hero={activeHero} portrait={portrait[activeHero.id]} logo={logoUrl}/>}
    {phase==='paused'&&snapshot.vendorOpen&&!shopOpen&&<NeonBloomVendorDialogue balance={snapshot.balance||0} hero={activeHero} onShop={()=>setShopOpen(true)} onClose={()=>game.current?.resume()}/>}
    {phase==='paused'&&!shopOpen&&!snapshot.vendorOpen&&<PauseScreen snapshot={snapshot} stage={stage} onResume={()=>game.current?.resume()} onMenu={()=>{setShopOpen(false);game.current?.returnToMenu();}} onShop={()=>setShopOpen(true)} onVolume={value=>game.current?.setSoundVolume(value)} onMute={()=>game.current?.toggleSound()}/>}
    {phase==='dead'&&<NeonBloomDefeat snapshot={snapshot} stage={stage} hero={activeHero} portrait={portrait[activeHero.id]} logo={logoUrl} onRetry={()=>game.current?.retry()} onMenu={()=>game.current?.returnToMenu()}/>}
    {phase==='clear'&&<NeonBloomVictory snapshot={snapshot} stage={stage} hero={activeHero} portrait={portrait[activeHero.id]} logo={logoUrl} onContinue={()=>game.current?.startStage(snapshot.stage+1)} onMenu={()=>game.current?.returnToMenu()}/>}
    {phase==='error'&&<div className="bloom-overlay"><div className="bloom-card"><BloomLogo className="bloom-card-logo"/><span className="bloom-eyebrow">ERROR DE CARGA</span><h2>NO SE PUDO INICIAR</h2><p>{snapshot.notice}</p><button className="bloom-start" onClick={()=>location.reload()}>VOLVER A JUGAR <span>↻</span></button></div></div>}
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
