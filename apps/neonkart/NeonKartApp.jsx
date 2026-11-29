import React, { useCallback, useEffect, useRef, useState } from "react";
import { NeonKartGame } from "./NeonKartGame.js";
import KartItemHud, { ItemIcon, WeaponSelector } from "./KartItemHud.jsx";
import KartJoystick from "./KartJoystick.jsx";
import KartMobileStatus from "./KartMobileStatus.jsx";
import { usesKartTouchControls } from "./kartTouchInput.js";
import { currentFullscreen, initialFullscreen, setFullscreen } from "./kartDisplay.js";
import { ITEM_TYPES } from "./kartItemRules.js";
import { RaceResultPanel, RaceCountdown } from "./RacePanels.jsx";
import "./race-panels.css";
import KartIntro from "./KartIntro.jsx";
import { getKartSkin } from "./kartSkins.js";
import ScoreRewards from "./ScoreRewards.jsx";
import PursuitHud from "./PursuitHud.jsx";
import KartGraphicsControl from "./KartGraphicsControl.jsx";
import { readGraphics, saveGraphics } from "./kartGraphics.js";
import KartSoundControl from "./KartSoundControl.jsx";
import { useKartSound } from "./useKartSound.js";

const logo = new URL("../../src/assets/neonboy-animaciones/neonkart/logo-neonkart.png", import.meta.url).href;
const cityBack = new URL("./assets/buenosAiresMenu.jpg", import.meta.url).href;
const infernalBack = new URL("./assets/infernalMenu.jpg", import.meta.url).href;
const spaceBack = new URL("./assets/orbitalMenu.jpg", import.meta.url).href;
const cemeteryBack = new URL("./assets/recoleta-menu-v1.webp", import.meta.url).href;
const glacierBack = new URL("./assets/glacierMenu.jpg", import.meta.url).href;
const iguazuBack = new URL("./assets/iguazuMenu.webp", import.meta.url).href;
const caminitoBack = new URL("./assets/caminito-menu-v1.webp", import.meta.url).href;
const floralisBack = new URL("./assets/floralis-menu-v1.webp", import.meta.url).href;
const sevenLakesBack = new URL("./assets/siete-lagos-menu-v1.jpg", import.meta.url).href;
const puertoMaderoBack = new URL("./assets/puerto-madero-menu-v1.jpg", import.meta.url).href;
const puertoMadrynBack = new URL("./assets/puerto-madryn-menu-v1.webp", import.meta.url).href;

function Control({ children, action, game, className = "", disabled = false, style, label }) {
  useEffect(() => () => game?.setControl(action, false), [game, action]);
  useEffect(() => { if (disabled) game?.setControl(action, false); }, [disabled, game, action]);
  return <button className={`nk-control ${className}`} type="button" disabled={disabled} style={style}
    aria-label={label || { left: "Girar izquierda", right: "Girar derecha", brake: "Frenar", jump: "Saltar", fire: game?.items.inventory.weapon?.type === "mine" ? "Soltar mina roja" : "Disparar arma" }[action]}
    onPointerDown={event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); game?.setControl(action, true); }}
    onPointerUp={() => game?.setControl(action, false)}
    onPointerCancel={() => game?.setControl(action, false)}
    onLostPointerCapture={() => game?.setControl(action, false)}>{children}</button>;
}

export default function NeonKartApp() {
  const mount = useRef(null), gameRef = useRef(null);
  const [circuit,setCircuit] = useState("city");
  const [selectedSkin, setSelectedSkin] = useState("original");
  const selectedSkinRef = useRef("original");
  const [game, setGame] = useState(null);
  const [touchMode, setTouchMode] = useState(usesKartTouchControls);
  const [screenFull, setScreenFull] = useState(initialFullscreen);
  const [screenBusy, setScreenBusy] = useState(false);
  const nativeApp = Boolean(globalThis.Capacitor?.isNativePlatform?.());
  useEffect(() => {
    const sync = () => { currentFullscreen().then(setScreenFull).catch(() => {}); };
    sync(); document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggleScreen = async () => {
    if (screenBusy) return;
    setScreenBusy(true);
    try { setScreenFull(await setFullscreen(!screenFull)); }
    catch (error) { console.warn("NeonKart display", error); }
    finally { setScreenBusy(false); }
  };
  useEffect(() => { const media = window.matchMedia("(pointer: coarse)"); const update = () => setTouchMode(usesKartTouchControls()); media.addEventListener("change", update); return () => media.removeEventListener("change", update); }, []);
  const [graphics, setGraphics] = useState(readGraphics);
  const [graphicsOpen, setGraphicsOpen] = useState(false);
  const graphicsOpenRef = useRef(false); graphicsOpenRef.current = graphicsOpen;
  const [state, setState] = useState({ mode: "menu", health: 3, score: 0, lap: 1, lapsTotal: 3, rank: 1, speed: 0, time: 0, loaded: 0, ready: false, flash: "", scoreRewards: [], muted: false });

  const sound = useKartSound(state, game, gameRef);

  useEffect(() => {
    if (!mount.current) return;
    const instance = new NeonKartGame(mount.current, setState, circuit, selectedSkinRef.current);
    gameRef.current = instance; setGame(instance);
    instance.setVolume(sound.settingsRef.current.volume);
    if (sound.settingsRef.current.muted) instance.setMuted(true);
    return () => { instance.dispose(); gameRef.current = null; };
  }, [circuit]);

  useEffect(() => { saveGraphics(graphics); game?.setGraphics(graphics); }, [graphics, game]);
  useEffect(() => {
    const back = () => {
      if (graphicsOpenRef.current) setGraphicsOpen(false);
      else if (["race", "countdown"].includes(gameRef.current?.mode)) gameRef.current.togglePause();
    };
    window.addEventListener("neonkart-back", back);
    return () => window.removeEventListener("neonkart-back", back);
  }, []);
  const openGraphics = () => { if (["race", "countdown"].includes(game?.mode)) game.togglePause(); setGraphicsOpen(true); };
  const driverCameraRef = useCallback(element => game?.driverCamera.setElement(element), [game]);

  const racing = state.mode === "race" || state.mode === "countdown", menu = state.mode === "menu", stunned = state.stunRemaining > 0, protectedNow = state.protectionRemaining > 0;
  const policeAlert = state.policeHealth > 0 || ["escaped", "defeated"].includes(state.policeNotice?.kind);
  const selectSkin = id => {
    const next = getKartSkin(id);
    selectedSkinRef.current = next.id; setSelectedSkin(next.id);
    const instance = gameRef.current;
    instance?.setSkin(next.id).then(ok => {
      if (!ok && gameRef.current === instance && selectedSkinRef.current === next.id) {
        selectedSkinRef.current = instance.skin.id; setSelectedSkin(instance.skin.id);
      }
    });
  };
  const restart = () => game?.start();
  const goMenu = () => { setGraphicsOpen(false); game?.returnToMenu(); };
  const nextCircuit = () => setCircuit(circuit === "city" ? "infernal" : circuit === "infernal" ? "space" : circuit === "space" ? "cemetery" : circuit === "cemetery" ? "glacier" : circuit === "glacier" ? "iguazu" : circuit === "iguazu" ? "caminito" : circuit === "caminito" ? "floralis" : circuit === "floralis" ? "sevenLakes" : circuit === "sevenLakes" ? "puertoMadero" : "puertoMadryn");
  const overlay = menu || state.mode === "pause" || state.mode === "win" || state.mode === "over";
  return <main onPointerDownCapture={sound.unlock} onKeyDownCapture={sound.unlock} className={`neonkart${touchMode ? " nk-mobile-ui" : ""}${menu ? " nk-menu-mode" : ""}${nativeApp && !screenFull ? " nk-windowed" : ""}${state.cameraMode === "cockpit" ? " nk-cockpit" : ""}${state.circuit === "infernal" ? " nk-infernal" : state.circuit === "space" ? " nk-space" : state.circuit === "cemetery" ? " nk-cemetery" : state.circuit === "glacier" ? " nk-glacier" : state.circuit === "iguazu" ? " nk-iguazu" : state.circuit === "caminito" ? " nk-caminito" : state.circuit === "floralis" ? " nk-floralis" : state.circuit === "puertoMadryn" ? " nk-puerto-madryn" : state.circuit === "puertoMadero" ? " nk-puerto-madero" : state.circuit === "sevenLakes" ? " nk-seven-lakes" : ""}${state.slowRemaining > 0 || policeAlert ? " nk-has-threat" : ""}${policeAlert ? " nk-police-alert" : ""}${state.slowRemaining > 0 ? " nk-curse-active" : ""}${stunned ? " nk-stunned" : ""}${protectedNow ? " nk-protected" : ""}${state.scoreRewards?.length ? " nk-has-score-reward" : ""}`} style={{ "--menu-back": `url("${state.circuit === "puertoMadryn" ? puertoMadrynBack : state.circuit === "puertoMadero" ? puertoMaderoBack : state.circuit === "sevenLakes" ? sevenLakesBack : state.circuit === "floralis" ? floralisBack : state.circuit === "caminito" ? caminitoBack : state.circuit === "iguazu" ? iguazuBack : state.circuit === "glacier" ? glacierBack : state.circuit === "cemetery" ? cemeteryBack : state.circuit === "space" ? spaceBack : state.circuit === "infernal" ? infernalBack : cityBack}")` }}>
    <button className="nk-display-toggle" type="button" onClick={toggleScreen} disabled={screenBusy}
      aria-label={screenFull ? "Salir de pantalla completa" : "Activar pantalla completa"}
      title={screenFull ? "Salir de pantalla completa" : "Activar pantalla completa"} aria-pressed={screenFull}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {screenFull ? <><path d="M4 9h5V4M15 4v5h5M4 15h5v5M15 20v-5h5" /></> : <><path d="M9 4H4v5M15 4h5v5M4 15v5h5M20 15v5h-5" /></>}
      </svg>
    </button>
    <KartSoundControl sound={sound} overlay={overlay} menu={menu} />
    <KartGraphicsControl open={graphicsOpen} onOpen={openGraphics} onClose={() => setGraphicsOpen(false)} settings={graphics} onChange={setGraphics} performance={state.performance} overlay={overlay}/>
    {graphics.showFps && !menu && <output className="nk-performance">{state.performance?.fps || "--"} FPS / {state.performance?.width || "--"}×{state.performance?.height || "--"} / {state.performance?.calls || 0} draws</output>}
    <div className="nk-world" ref={mount} aria-label={`Circuito 3D ${state.circuit === "puertoMadryn" ? "de Puerto Madryn y el Golfo Nuevo" : state.circuit === "puertoMadero" ? "de Puerto Madero y el Puente de la Mujer" : state.circuit === "sevenLakes" ? "de la Ruta de los Siete Lagos en Bariloche" : state.circuit === "floralis" ? "de la Floralis Genérica y la Facultad de Derecho" : state.circuit === "caminito" ? "de Caminito y La Bombonera" : state.circuit === "iguazu" ? "de las cataratas del Iguazú" : state.circuit === "glacier" ? "del glaciar argentino" : state.circuit === "cemetery" ? "del Cementerio de la Recoleta" : state.circuit === "space" ? "orbital" : state.circuit === "infernal" ? "infernal" : "de Buenos Aires"}`} />
    {!menu && <header className="nk-hud">
      <div className="nk-brand"><img src={logo} alt="NeonKart" /><span>{state.circuit === "puertoMadryn" ? "PUERTO MADRYN" : state.circuit === "puertoMadero" ? "PUERTO MADERO" : state.circuit === "sevenLakes" ? "SIETE LAGOS" : state.circuit === "floralis" ? "FLORALIS" : state.circuit === "caminito" ? "CAMINITO" : state.circuit === "iguazu" ? "CATARATAS DEL IGUAZÚ" : state.circuit === "glacier" ? "GLACIAR ARGENTINO" : state.circuit === "cemetery" ? "RECOLETA" : state.circuit === "space" ? "ÓRBITA FINAL" : state.circuit === "infernal" ? "INFRAMUNDO" : "BUENOS AIRES"} <b>{state.circuit === "puertoMadryn" ? "NIVEL 11" : state.circuit === "puertoMadero" ? "NIVEL 10" : state.circuit === "sevenLakes" ? "NIVEL 09" : state.circuit === "floralis" ? "NIVEL 08" : state.circuit === "caminito" ? "NIVEL 07" : state.circuit === "iguazu" ? "NIVEL 06" : state.circuit === "glacier" ? "NIVEL 05" : state.circuit === "cemetery" ? "NIVEL 04" : state.circuit === "space" ? "NIVEL 03" : state.circuit === "infernal" ? "NIVEL 02" : "2049"}</b></span></div>
      <div className="nk-stats">
        <div className="nk-stat"><small>POSICIÓN</small><strong>{state.rank}<em>/4</em></strong></div>
        <div className="nk-stat"><small>VUELTA</small><strong>{state.lap}<em>/{state.lapsTotal}</em></strong></div>
        <div className="nk-stat"><small>TIEMPO</small><strong>{state.time.toFixed(1)}<em>s</em></strong></div>
        <div className="nk-stat nk-score"><small>PUNTOS</small><strong key={state.score} className={state.score ? "nk-score-total-pop" : ""}>{state.score}</strong></div>
        <div className="nk-stat nk-coins" aria-label={String(state.coins || 0) + " de " + String(state.totalCoins ?? 0) + " monedas"}>
          <small>MONEDAS</small><strong key={state.coins || 0} className={state.coins ? "nk-coin-pop" : ""}>{state.coins || 0}<em>/{state.totalCoins ?? 0}</em></strong>
        </div>
        <div className="nk-health" aria-label={`Energía ${state.health.toFixed(2)} de 3`}><small>ENERGÍA</small><span>{[0, 1, 2].map(index => { const fill = Math.max(0, Math.min(1, state.health - index)); return <i key={index} className={fill >= 1 ? "full" : fill > 0 ? "partial" : ""} style={fill > 0 && fill < 1 ? { "--health-fill": `${fill * 100}%` } : undefined}>♥</i>; })}</span></div>
      </div>
      <div className="nk-hud-actions">
        <button type="button" className="nk-camera-button" onClick={() => game?.cameraRig.cycleView()} aria-label="Cambiar vista de cámara" title="V: interior / desde atrás" aria-pressed={state.cameraMode === "cockpit"}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 7h4l2-3h4l2 3h4v13H4z"/><circle cx="12" cy="13" r="4"/></svg>
          <span>{state.cameraMode === "cockpit" ? "INTERIOR" : state.cameraMode === "orbit" ? "LIBRE" : "CÁMARA"}</span>
        </button>
        <span className="nk-sound-spacer" aria-hidden="true" />
        <button type="button" className="nk-pause-button" aria-label="Pausar carrera" onClick={() => game?.togglePause()}>Ⅱ <span>PAUSA</span></button>
      </div>
    </header>}
    {!menu && graphics.driverCamera && <aside className="nk-driver-camera" ref={driverCameraRef} aria-label="Cámara frontal en vivo de NeonBoy">
      <div className="nk-driver-caption"><span><i /> NEONBOY</span><small>{protectedNow ? `PROTEGIDO ${state.protectionRemaining.toFixed(1)} s` : stunned ? "MAREADO" : "CAM 01 / EN VIVO"}</small></div>
    </aside>}
    {(state.mode === "countdown" || (state.mode === "race" && state.go)) && <RaceCountdown value={state.mode === "countdown" ? state.countdown : 0} />}
    {racing && <>
      {touchMode ? <KartMobileStatus state={state} driverCamera={graphics.driverCamera}/> : <>
        <KartItemHud crateHint={state.crateHint} weapon={state.weapon} weapons={state.weapons} boostRemaining={state.boostRemaining} game={game} />
        <PursuitHud state={state} />
      </>}
      <div className="nk-speed"><strong>{state.speed}</strong><span>KM/H</span></div>
      <div className="nk-tip">WASD / FLECHAS · ACELERAR Y GIRAR <b>ESPACIO · SALTAR / F · DISPARAR</b></div>
      <div className="nk-camera-help">
        <span>{state.cameraMode === "cockpit" ? "VISTA INTERIOR · Arrastrá para mirar" : "Arrastrá para girar la cámara"} <em>{state.cameraMode === "cockpit" ? "· V: cambiar vista" : "· V: interior · Rueda: zoom"}</em></span>
        <button type="button" onClick={() => game?.cameraRig.centerLook()} title="C: centrar cámara">Centrar <kbd>C</kbd></button>
      </div>
      {stunned && <div className="nk-stun-status" role="status" aria-label="Recuperando el control tras el choque">
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M5 14c5-10 9-1 11 1 3-3 8-10 11-1M7 23c5 5 15 5 20-1" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="m24 19 4 3-5 1" stroke="currentColor" strokeWidth="2"/></svg>
        <div><span>RECUPERANDO EL CONTROL <b>{state.stunRemaining.toFixed(1)} s</b></span>
          <progress max={state.stunDuration || 1} value={(state.stunDuration || 0) - state.stunRemaining} aria-label="Recuperación del mareo" />
          <small>El kart vuelve a responder en un momento</small></div>
      </div>}
      {state.flash && <div className="nk-flash" role="status">{state.flash}</div>}
      {touchMode && <KartJoystick game={game}/>}
      <div className="nk-touch nk-touch-right">
        {touchMode && <WeaponSelector weapons={state.weapons} selectedType={state.weapon?.type} game={game} compact/>}
        {(touchMode || state.weapon) && <Control action="fire" game={game} className="nk-fire" disabled={!state.weapon}
          style={{ "--item-color": ITEM_TYPES[state.weapon?.type]?.color || "#9cb7c9" }}
          label={state.weapon ? `${state.weapon.type === "mine" ? "Soltar" : "Disparar"} ${ITEM_TYPES[state.weapon.type].name}: ${state.weapon.ammo} cargas disponibles` : "Sin arma equipada"}>
          <ItemIcon type={state.weapon?.type}/><b className="nk-fire-ammo" key={`${state.weapon?.type}-${state.weapon?.ammo}`} aria-hidden="true">{state.weapon?.ammo || 0}</b>
          <span>{({ fire: "FUEGO", water: "AGUA", shrapnel: "METRALLA", mine: "MINA", bazooka: "BAZUCA" })[state.weapon?.type] || "SIN ARMA"}</span>
        </Control>}
        <Control action="brake" game={game} className="nk-brake">FRENO</Control><Control action="jump" game={game} className="nk-jump">SALTO</Control>
      </div>
    </>}
    {!menu && <ScoreRewards rewards={state.scoreRewards} paused={state.mode === "pause"} onFinish={id => game?.finishScoreReward(id)} />}
    {overlay && <section className={`nk-overlay ${menu ? "nk-menu nk-intro" : "nk-end"}`}
      onPointerMove={menu ? event => { const r = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty("--intro-x", `${(event.clientX - r.left - r.width / 2) / r.width * 10}px`); event.currentTarget.style.setProperty("--intro-y", `${(event.clientY - r.top - r.height / 2) / r.height * 6}px`); } : undefined}
      onPointerLeave={menu ? event => { event.currentTarget.style.setProperty("--intro-x", "0px"); event.currentTarget.style.setProperty("--intro-y", "0px"); } : undefined}>
      <div className="nk-overlay-scrim" />
      {menu ? <KartIntro logo={logo} state={state} skinId={selectedSkin} onStart={restart} onSelectCircuit={setCircuit} onSelectSkin={selectSkin} /> : <RaceResultPanel state={state} onRestart={restart} onResume={() => game?.togglePause()} onNextCircuit={nextCircuit} onMenu={goMenu} />}
    </section>}
  </main>;
}

