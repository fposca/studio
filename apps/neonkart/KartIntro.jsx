import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, Boxes, Coins, Flag, Store } from "lucide-react";
import "./kart-intro.css";
import { CIRCUIT_ORDER, getCircuitProfile } from "./kartDifficulty.js";
import { FINAL_PREREQUISITES, isCircuitUnlocked, isDevelopmentCircuit, progressionHint } from "./kartProgression.js";
import KartSkinSelector from "./KartSkinSelector.jsx";
import KartGarageLaunch from "./KartGarageLaunch.jsx";
import { requiresSnowChains } from "./kartIceAccess.js";
import "./underwater-intro.css";
import KartSchoolCover from "./KartSchoolCover.jsx";

const CIRCUIT_PREVIEWS = {
  tutorial: new URL("./assets/escuela-neon-menu-v1.jpg", import.meta.url).href,
  underwater: new URL("./assets/underwater-card-v2.webp", import.meta.url).href,
  casaRosada: new URL("./assets/casa-rosada-night-v2-card.webp", import.meta.url).href,
  city: new URL("./assets/buenosAiresMenu.jpg", import.meta.url).href,
  infernal: new URL("./assets/infernalMenu.jpg", import.meta.url).href,
  space: new URL("./assets/orbitalMenu.jpg", import.meta.url).href,
  cemetery: new URL("./assets/recoleta-night-menu-v1.webp", import.meta.url).href,
  glacier: new URL("./assets/glacierMenu.jpg", import.meta.url).href,
  iguazu: new URL("./assets/iguazuMenu.webp", import.meta.url).href,
  caminito: new URL("./assets/caminito-menu-v1.webp", import.meta.url).href,
  floralis: new URL("./assets/floralis-menu-v1.webp", import.meta.url).href,
  sevenLakes: new URL("./assets/siete-lagos-menu-v1.jpg", import.meta.url).href,
  puertoMadero: new URL("./assets/puerto-madero-night-v2-card.webp", import.meta.url).href,
  valleDeLaLuna: new URL("./assets/valle-de-la-luna-menu-v2.jpg", import.meta.url).href,
  marDelPlata: new URL("./assets/mar-del-plata-menu-v1.jpg", import.meta.url).href,
  puertoMadryn: new URL("./assets/puerto-madryn-menu-v1.webp", import.meta.url).href,
};

const CIRCUITS = {
  casaRosada: { number: '01', location: 'BUENOS AIRES', kicker: 'LA PLAZA ES TU PISTA', title: 'CASA ROSADA', suffix: '01', description: 'Corré de noche por Plaza de Mayo junto a tres karts rivales y abrí paso entre las barreras de la manifestación. Juntá monedas, usá las rampas y, si querés, bajá para completar un desafío sencillo con la pistola.', feature: 'RIVALES + RAMPAS + MISIÓN OPCIONAL', origin: 'PLAZA DE MAYO / BUENOS AIRES', label: 'CASA ROSADA', terrain: 'NOCHE · PLAZA · AVENIDA' },
  tutorial: { number: "00", location: "BUENOS AIRES", kicker: "TU PRIMERA VUELTA", title: "ESCUELA NEON", suffix: "00", description: "Una escuela con Neonboy, cámaras guiadas y ejercicios. Conocé las armas, las cajas, las misiones a pie y NeonBurguer. Cerrá la clase con una vuelta sin enemigos ni límite de tiempo.", feature: "GUÍA PASO A PASO", origin: "9 DE JULIO / ENTRENAMIENTO", label: "TUTORIAL", terrain: "1 VUELTA · SIN ENEMIGOS" },
  underwater: { number: "14", location: "FONDO DEL MAR", kicker: "EL ABISMO ES TU PISTA", title: "ABISMO SUBMARINO", suffix: "14", description: "Corre por una ruta sumergida entre arrecifes. Peces carnivoros salen de los lados para embestirte y plantas carnivoras se levantan desde el fondo. Es el circuito final: se desbloquea al ganar todos los anteriores. Disponible ya en esta version de desarrollo.", feature: "TIBURÓN BLANCO + DEPREDADORES", origin: "NIVEL FINAL / ABISMO", label: "ABISMO SUBMARINO", terrain: "ARRECIFE / DEPREDADORES / PROFUNDIDAD" },
  valleDeLaLuna: { number: "11", location: "SAN JUAN", kicker: "EL DESIERTO ES TU PISTA", title: "VALLE DE LA LUNA", suffix: "11", description: "Corré de día por Ischigualasto entre dunas, estratos rojos y formaciones erosionadas. Bombas de fuego del árabe, piedras de los androides lanzarrocas y persecución desde la primera vuelta: policía, FBI y ejército.", feature: "DUNAS + FARALLONES + PERSECUCIÓN", origin: "ISCHIGUALASTO / SAN JUAN", label: "VALLE DE LA LUNA", terrain: "DÍA · DESIERTO · RIPIO" },
  marDelPlata: { number: "10", location: "BUENOS AIRES", kicker: "LA RAMBLA ES TU PISTA", title: "MAR DEL PLATA", suffix: "10", description: "Corré de noche junto al Atlántico, el Casino Central, el lobo marino y el Torreón del Monje. Muchos hombres mortero te esperan en la rambla; esquivá también a los peatones y derribá la camioneta musical que bloquea la calle. Cuidado con las palomas en picada: esquivá la marca en el suelo.", feature: "CASINO + TORREÓN + ATLÁNTICO", origin: "MAR DEL PLATA / BUENOS AIRES", label: "MAR DEL PLATA", terrain: "NOCHE · PLAYA · RAMBLA" },
  puertoMadryn: { number: "11", location: "CHUBUT", kicker: "EL MAR ES TU PISTA", title: "PUERTO MADRYN", suffix: "11", description: "Corré junto al Golfo Nuevo entre acantilados claros, costa de canto rodado y la rambla. Mirá las ballenas francas en el mar, los pingüinos y los lobos marinos mientras disputás tres vueltas. Cuidado con las palomas en picada: esquivá la marca en el suelo.", feature: "BALLENAS + FAUNA PATAGÓNICA", origin: "PUERTO MADRYN / CHUBUT", label: "PUERTO MADRYN", terrain: "MAR · ACANTILADOS · FAUNA" },
  puertoMadero: { number: "10", location: "PUERTO MADERO", kicker: "LOS DIQUES SON TU PISTA", title: "PUERTO MADERO", suffix: "10", description: "Corré de noche junto a los diques y el Puente de la Mujer iluminado. Pasá frente al gran velero, los botes del puerto interior, los viejos depósitos de ladrillo y las torres de vidrio. Cuidado con las palomas en picada: esquivá la marca en el suelo.", feature: "PUENTE + BARCOS + DIQUES", origin: "PUERTO MADERO / BUENOS AIRES", label: "PUERTO MADERO", terrain: "NOCHE · DIQUES · PUENTE" },
  sevenLakes: { number: "09", location: "BARILOCHE", kicker: "LA PATAGONIA ES TU PISTA", title: "SIETE LAGOS", suffix: "09", description: "Corré por una ruta panorámica entre lagos turquesa, bosques andinos, muelles de madera y cumbres nevadas. Tres vueltas con rivales, monedas, cajas y saltos. Necesitás cadenas para largar; se compran en NeonBurguer.", feature: "SIETE LAGOS + MIRADORES", origin: "BARILOCHE / PATAGONIA", label: "RUTA DE LOS SIETE LAGOS", terrain: "LAGOS · BOSQUE · CORDILLERA" },
  floralis: { number: "08", location: "RECOLETA", kicker: "LA FLOR ES TU PISTA", title: "FLORALIS GENÉRICA", suffix: "08", description: "Una carrera nocturna junto a la Floralis y la Facultad de Derecho. Lluvia, relámpagos y reflejos sobre la pista: tres vueltas entre jacarandás, rivales y monedas. Cuidado con las palomas en picada: esquivá la marca en el suelo.", feature: "FLORALIS + FACULTAD DE DERECHO", origin: "RECOLETA / BUENOS AIRES", label: "FLORALIS", terrain: "NOCHE · LLUVIA · TORMENTA" },
  caminito: { number: "07", location: "LA BOCA", kicker: "LOS COLORES SON TU PISTA", title: "CAMINITO", suffix: "07", description: "Corré por las calles adoquinadas de La Boca entre casas de chapa, balcones y faroles. La Bombonera se ve detrás de los techos mientras disputás tres vueltas con monedas, cajas y trampolines. Cuidado con las palomas en picada: esquivá la marca en el suelo.", feature: "CASAS DE COLOR + BOMBONERA", origin: "LA BOCA / BUENOS AIRES", label: "CAMINITO", terrain: "ADOQUINES · CHAPA · AZUL Y ORO" },
  iguazu: { number: "06", location: "MISIONES", kicker: "LA SELVA ES TU PISTA", title: "CATARATAS DEL IGUAZÚ", suffix: "06", description: "Corré junto al río y las cataratas entre la selva misionera. El aviso ámbar anuncia una crecida: cambiá de carril, porque saltar no evita la cortina de agua. Los torrentes te empujan y frenan; cuidado también con los troncos.", feature: "CASCADAS + TRONCOS", origin: "MISIONES / ARGENTINA", label: "CATARATAS DEL IGUAZÚ", terrain: "AGUA · SELVA · BASALTO" },
  city: { number: "01", location: "ARGENTINA", kicker: "LA CIUDAD ES TU PISTA", title: "BUENOS AIRES", suffix: "2049", description: "NeonBoy contra Diablo, Reptil y Zombie. Acelerá alrededor del Obelisco, saltá y abrí camino hasta la meta. Cuidado con las palomas en picada: esquivá la marca en el suelo.", feature: "VIEJAS +50 / VIEJOS +100", origin: "BUENOS AIRES / 2049", label: "9 DE JULIO", terrain: "CIRCUITO URBANO · NOCTURNO" },
  infernal: { number: "02", location: "INFRAMUNDO", kicker: "EL INFIERNO ES TU PISTA", title: "CIRCUITO INFERNAL", suffix: "02", description: "NeonBoy enfrenta otra vez a Diablo, Reptil y Zombie. Corré entre lava, columnas de fuego y bolas incandescentes en una pista más grande.", feature: "DEMONIOS + LAVA", origin: "CAPÍTULO 11 / INFRAMUNDO", label: "CIRCUITO INFERNAL", terrain: "LAVA · FUEGO · ACANTILADOS" },
  glacier: { number: "05", location: "PATAGONIA", kicker: "EL HIELO ES TU PISTA", title: "GLACIAR ARGENTINO", suffix: "05", description: "Una carrera sobre hielo junto a un lago turquesa. El kart patina al girar y tarda más en frenar: esquivá carámbanos que caen desde los arcos y bolas de nieve que cruzan la pista. Necesitás cadenas para largar; se compran en NeonBurguer.", feature: "HIELO + NIEVE", origin: "PATAGONIA ARGENTINA / GLACIAR", label: "GLACIAR ARGENTINO", terrain: "HIELO · LAGO · VENTISCA" },
  cemetery: { number: "04", location: "BUENOS AIRES", kicker: "CEMENTERIO DE LA RECOLETA", title: "RECOLETA", suffix: "04", description: "Corré de noche bajo la luna llena entre mausoleos de piedra, faroles y pasajes cubiertos de neblina. Esquivá fantasmas animados, zombies que lanzan piedras y manos que emergen del suelo hasta cruzar el pórtico de llegada.", feature: "FANTASMAS + ZOMBIES", origin: "BUENOS AIRES / ARGENTINA", label: "RECOLETA", terrain: "NOCHE · LUNA LLENA · NEBLINA" },
  space: { number: "03", location: "ÓRBITA", kicker: "EL UNIVERSO ES TU PISTA", title: "ÚLTIMA FRECUENCIA", suffix: "03", description: "Un circuito orbital entre nebulosas, metal forjado y la esfera de energía del capítulo 16. Competí contra Diablo, Reptil y Zombie sobre una plataforma suspendida en el espacio.", feature: "REPTILES + SUSTANCIA VERDE", origin: "CAPÍTULO 16 / UNIVERSO", label: "ÓRBITA FINAL", terrain: "METAL · ENERGÍA · VACÍO" },
};

import { CoinPerkLegend } from "./CoinPerks.jsx";
import KartCollection from "./KartCollection.jsx";

const PAGE_SIZE = 6;
const COMPACT_MENU = "(max-width: 750px), (max-height: 540px)";

function IntroDetails({ circuit, profile, progress, perks, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="nk-intro-details" onClose={onClose}
    aria-labelledby="nk-intro-details-title" onClick={event => { if (event.target === event.currentTarget) ref.current.close(); }}>
    <div className="nk-intro-details-sheet">
      <header><div><small>GUÍA DE CARRERA</small><h2 id="nk-intro-details-title">{circuit.title}</h2></div>
        <button type="button" autoFocus onClick={() => ref.current.close()} aria-label="Cerrar detalles">×</button></header>
      <div className="nk-intro-details-body">
        <p>{circuit.description}</p>
        <div className="nk-intro-features"><span>{circuit.terrain}</span><span>{circuit.feature}</span></div>
        <div className="nk-difficulty-brief"><strong>{profile.title}</strong><span>{profile.description}</span></div>
        <div className="nk-progression"><strong>{progressionHint(progress)}</strong>
          <small>Ganá en primer puesto. Cinco victorias seguidas abren Órbita y otras cinco, Inframundo. Ganar todos los circuitos abre el Abismo. En desarrollo podés probarlo ahora.</small></div>
        <CoinPerkLegend perks={perks}/>
      </div>
    </div>
  </dialog>;
}

export default function KartIntro({ logo, state, skinId, onStart, onShop, onInventory, onSelectCircuit, onSelectSkin }) {
  const profile = getCircuitProfile(state.circuit);
  const circuit = { ...(CIRCUITS[state.circuit] || CIRCUITS.city), number: profile.special ? "ESPECIAL" : profile.number };
  const progress = state.progression;
  const equipped = [["shrapnel", "Metralleta"], ["bazooka", "Bazuca"], ["water", "Cañón de marea"], ["harpoon", "Arpón"]]
    .filter(([type]) => state.shop?.mounts?.includes(type))
    .map(([type, name]) => ({ name, ammo: state.shop?.ammo?.[type] || 0 }));
  const readyWeapons = equipped.filter(item => item.ammo > 0);
  const missingChains = requiresSnowChains(state.circuit) && !state.shop?.chains;
  const [tab, setTab] = useState("circuits");
  const [page, setPage] = useState(() => Math.max(0, Math.floor(CIRCUIT_ORDER.indexOf(state.circuit) / PAGE_SIZE)));
  const [details, setDetails] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);
  const [garageChoice, setGarageChoice] = useState(null);
  const [compact, setCompact] = useState(() => window.matchMedia(COMPACT_MENU).matches);
  useEffect(() => {
    const media = window.matchMedia(COMPACT_MENU);
    const update = () => setCompact(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    setPage(Math.max(0, Math.floor(CIRCUIT_ORDER.indexOf(state.circuit) / PAGE_SIZE)));
  }, [state.circuit]);
  const activeTab = tab === "garage" && (!compact || state.circuit === "tutorial") ? "circuits" : tab;
  const tabs = [{ id: "circuits", label: "CIRCUITOS" }, ...(compact && state.circuit !== "tutorial" ? [{ id: "garage", label: "GARAJE" }] : []), { id: "progress", label: "MI PROGRESO" }];
  const pages = Math.ceil(CIRCUIT_ORDER.length / PAGE_SIZE);
  const launch = () => {
    if (state.circuit === "tutorial") onStart();
    else { setGarageChoice(null); setGarageOpen(true); }
  };
  const changeTab = (id, focus = false) => {
    setTab(id);
    if (focus) document.getElementById("nk-intro-tab-" + id)?.focus();
  };
  const tabKeys = event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = tabs.findIndex(item => item.id === activeTab);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    changeTab(tabs[next].id, true);
  };
  return <>
    <div className="nk-intro-art" aria-hidden="true"><div /></div>
    <div className="nk-intro-atmosphere" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ "--particle": i }} />)}
      <div className="nk-intro-speedlines" />
    </div>
    {state.circuit === "underwater" && <aside className="nk-abyss-encounter" aria-label="Tiburón blanco: 6 puntos de vida">
      <div><span>ENCUENTRO DEL ABISMO</span><strong>TIBURÓN BLANCO</strong></div>
      <div><div className="nk-abyss-resistance" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <i key={i} />)}</div><small>6 PUNTOS DE VIDA</small></div>
    </aside>}
    <div className="nk-intro-panel">
      <div className="nk-intro-top"><span><i /> NEONKART / GRAND PRIX</span><b>{circuit.number} / {circuit.location}</b></div>
      <div className="nk-intro-layout">
        <div className="nk-intro-identity">
          <img className="nk-intro-logo" src={logo} alt="NeonKart" />
          <div className="nk-intro-kicker">{circuit.kicker}</div>
          <h1>{circuit.title} <span>{profile.special ? "★" : state.circuit === "city" ? "2049" : profile.number}</span></h1>
          <dl className="nk-intro-stats"><div><dd>{state.circuit === "tutorial" ? "01" : "03"}</dd><dt>VUELTAS</dt></div><div><dd>{state.circuit === "tutorial" ? "01" : "04"}</dd><dt>KARTS</dt></div><div><dd>{Math.round(state.trackLength || 0)}</dd><dt>METROS DE PISTA</dt></div></dl>
        </div>
        <div className="nk-intro-browser">
          <div className="nk-intro-tabs" role="tablist" aria-label="Preparar carrera" onKeyDown={tabKeys}>
            {tabs.map(item => <button key={item.id} type="button" role="tab" id={"nk-intro-tab-" + item.id}
              aria-selected={activeTab === item.id} aria-controls={"nk-intro-view-" + item.id} tabIndex={activeTab === item.id ? 0 : -1}
              onClick={() => changeTab(item.id)}>{item.label}</button>)}
          </div>
          <div className="nk-intro-views">
            <section className="nk-intro-view nk-intro-courses" role="tabpanel" id="nk-intro-view-circuits" aria-labelledby="nk-intro-tab-circuits" hidden={activeTab !== "circuits"}>
              <div className="nk-circuit-select" role="group" aria-label="Elegir circuito">
                {CIRCUIT_ORDER.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map(id => {
                  const item = getCircuitProfile(id), dev = isDevelopmentCircuit(id), unlocked = isCircuitUnlocked(id, progress, dev);
                  const requirement = id === "underwater" ? "Ganá todos los circuitos" : id === "space" ? "5 victorias seguidas" : progress?.space ? "Otras 5 victorias seguidas" : "Primero desbloqueá Órbita";
                  return <button key={id} type="button" disabled={!unlocked}
                    className={"nk-circuit-" + id + (state.circuit === id ? " is-selected" : "") + (!unlocked ? " is-locked" : "") + (item.special ? " is-special" : "")}
                    aria-pressed={state.circuit === id} aria-label={(id === "tutorial" ? "Tutorial" : item.special ? "Especial" : "Nivel " + item.number) + ": " + item.name + (unlocked ? "" : ", bloqueado: " + requirement)}
                    title={unlocked ? item.description : requirement} onClick={() => onSelectCircuit(id)}>
                    <img src={CIRCUIT_PREVIEWS[id]} alt="" loading="eager" />
                    <span>{id === "tutorial" ? "ESCUELA / GRATIS" : dev ? "DEVELOP / PROBAR" : item.special ? unlocked ? "★ ESPECIAL" : "BLOQUEADO" : item.number + " / NIVEL"}</span>
                    <b>{id === "puertoMadero" ? "P. MADERO" : id === "puertoMadryn" ? "P. MADRYN" : id === "valleDeLaLuna" ? "V. DE LA LUNA" : id === "marDelPlata" ? "M. DEL PLATA" : item.name}</b>
                    {!unlocked && <small>{requirement}</small>}
                  </button>;
                })}
              </div>
              <nav className="nk-intro-pages" aria-label="Páginas de circuitos">
                <button type="button" disabled={page === 0} onClick={() => setPage(value => value - 1)} aria-label="Circuitos anteriores">‹ <span>ANTERIORES</span></button>
                <span aria-live="polite">{page + 1} / {pages}<small>{CIRCUIT_ORDER.length} CIRCUITOS</small></span>
                <button type="button" disabled={page === pages - 1} onClick={() => setPage(value => value + 1)} aria-label="Circuitos siguientes"><span>SIGUIENTES</span> ›</button>
              </nav>
              <div className="nk-intro-course-brief"><div><strong>{profile.title}</strong><button type="button" onClick={() => setDetails(true)}>VER DETALLES ↗</button></div><p className={missingChains ? "nk-ice-required" : undefined}>{missingChains ? "SIN CADENAS: compralas en NeonBurguer para este personaje antes de largar." : state.circuit === "tutorial" ? "Aprendé a conducir, usar cajas y armas, bajar del kart y visitar NeonBurguer. Cámaras guiadas y práctica sin enemigos." : state.circuit === "casaRosada" ? profile.description : equipped.length ? readyWeapons.length
                ? "LISTAS AL LARGAR: " + readyWeapons.slice(0, 2).map(item => item.name + " ×" + item.ammo).join(" · ") + (readyWeapons.length > 2 ? " · +" + (readyWeapons.length - 2) + " más" : "") + ". Q cambia y F dispara."
                : "Tenés monturas instaladas sin cargas. Comprá munición en NeonBurguer para la próxima carrera."
                : profile.description}</p></div>
            </section>
            {compact && state.circuit !== "tutorial" && <section className="nk-intro-view nk-intro-garage" role="tabpanel" id="nk-intro-view-garage" aria-labelledby="nk-intro-tab-garage" hidden={activeTab !== "garage"}>
              <KartSkinSelector skinId={skinId} onSelect={onSelectSkin}/>
            </section>}
            <section className="nk-intro-view nk-intro-progress-view" role="tabpanel" id="nk-intro-view-progress" aria-labelledby="nk-intro-tab-progress" hidden={activeTab !== "progress"}>
              <CoinPerkLegend perks={state.coinPerks} compact/>
              <div className="nk-progression" role="status"><strong>{progressionHint(progress)}</strong><progress max={progress?.infernal ? FINAL_PREREQUISITES.length : 5} value={progress?.infernal ? progress?.completed?.length || 0 : progress?.streak || 0} aria-label={progress?.infernal ? "Circuitos ganados para el nivel final" : "Racha de victorias"}/></div>
              <KartCollection collection={state.collectibles}/>
              <button className="nk-intro-help" type="button" onClick={() => setDetails(true)}>CÓMO USAR LOS PODERES Y DESBLOQUEAR NIVELES <span>↗</span></button>
            </section>
          </div>
        </div>
      </div>
      <div className="nk-intro-launch">
        <button className="nk-primary nk-intro-start nk-launch-action" type="button" onClick={launch} disabled={!state.ready || !isCircuitUnlocked(state.circuit || "city", progress, isDevelopmentCircuit(state.circuit))}>
          <span className="nk-launch-start-icon" aria-hidden="true"><Flag /></span>
          <strong className="nk-launch-start-label">{state.ready ? state.circuit === "tutorial" ? "EMPEZAR TUTORIAL" : "ELEGIR PERSONAJE" : "PREPARANDO LA PISTA"}</strong>
          <span className="nk-launch-start-arrow" aria-hidden="true"><ArrowRight /></span>
        </button>
        <div className="nk-launch-tools">
          <button className="nk-intro-burger nk-launch-action" type="button" onClick={onShop}>
            <span className="nk-launch-tool-heading"><Store aria-hidden="true" /><strong>NEONBURGUER</strong><ArrowUpRight className="nk-launch-tool-arrow" aria-hidden="true" /></span>
            <span className="nk-launch-tool-meta"><small>Tienda de mejoras</small><span className="nk-launch-balance" aria-label={"Saldo: " + (state.shop?.balance ?? state.coinPerks?.total ?? 0) + " monedas"}><Coins aria-hidden="true" />{state.shop?.balance ?? state.coinPerks?.total ?? 0}<small>N</small></span></span>
          </button>
          <button className="nk-intro-inventory nk-launch-action" type="button" onClick={onInventory}>
            <span className="nk-launch-tool-heading"><Boxes aria-hidden="true" /><strong>MI INVENTARIO</strong><ArrowUpRight className="nk-launch-tool-arrow" aria-hidden="true" /></span>
            <span className="nk-launch-tool-meta"><small>Neonboy + auto en 3D</small></span>
          </button>
        </div>
        <div className={"nk-intro-loading" + (state.ready ? " is-ready" : "")} role="status">
          <i style={{ "--loaded": (state.ready ? 100 : 12 + state.loaded / 4 * 75) + "%" }} /><span>{state.ready ? state.circuit === "tutorial" ? "TU CLASE ESTÁ LISTA. VAMOS A APRENDER." : "ELEGÍ UNO DE LOS 4 PERSONAJES PARA LARGAR." : "CARGANDO KARTS Y CIRCUITO…"}</span>
        </div>
      </div>
      <div className="nk-intro-controls"><span><kbd>WASD</kbd> Conducir</span><span><kbd>ESPACIO</kbd> Saltar</span><span><kbd>F</kbd> Disparar</span><span><kbd>Q</kbd> Arma</span><span><kbd>E</kbd> Bajar</span><span><kbd>V</kbd> Cámara</span></div>
    </div>
    {!compact && state.circuit === "tutorial" && <KartSchoolCover />}
    {!compact && state.circuit !== "tutorial" && <KartSkinSelector skinId={skinId} onSelect={onSelectSkin} />}
    <div className="nk-intro-footer"><span>NEONBOY UNIVERSE PRESENTA</span><b>{state.circuit === "tutorial" ? "APRENDÉ. PRACTICÁ. CORRÉ." : "VELOCIDAD. CAOS. NEÓN."}</b><span>NEONKART / CIRCUITO {circuit.number}</span></div>
    {garageOpen && state.circuit !== "tutorial" && <KartGarageLaunch selectedId={garageChoice} activeSkinId={skinId} ready={state.ready}
      chainRequired={requiresSnowChains(state.circuit)} chainsReady={Boolean(state.shop?.chains)} onShop={onShop}
      onSelect={id => { setGarageChoice(id); onSelectSkin(id); }} onConfirm={() => { if (garageChoice && state.ready && skinId === garageChoice) onStart(); }}
      onClose={() => setGarageOpen(false)}/>}
    {details && <IntroDetails circuit={circuit} profile={profile} progress={progress} perks={state.coinPerks} onClose={() => setDetails(false)}/>}
  </>;
}
