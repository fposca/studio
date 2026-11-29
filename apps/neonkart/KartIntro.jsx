import React from "react";
import "./kart-intro.css";
import KartSkinSelector from "./KartSkinSelector.jsx";

const CIRCUIT_PREVIEWS = {
  city: new URL("./assets/buenosAiresMenu.jpg", import.meta.url).href,
  infernal: new URL("./assets/infernalMenu.jpg", import.meta.url).href,
  space: new URL("./assets/orbitalMenu.jpg", import.meta.url).href,
  cemetery: new URL("./assets/recoleta-menu-v1.webp", import.meta.url).href,
  glacier: new URL("./assets/glacierMenu.jpg", import.meta.url).href,
  iguazu: new URL("./assets/iguazuMenu.webp", import.meta.url).href,
  caminito: new URL("./assets/caminito-menu-v1.webp", import.meta.url).href,
  floralis: new URL("./assets/floralis-menu-v1.webp", import.meta.url).href,
  sevenLakes: new URL("./assets/siete-lagos-menu-v1.jpg", import.meta.url).href,
  puertoMadero: new URL("./assets/puerto-madero-menu-v1.jpg", import.meta.url).href,
  puertoMadryn: new URL("./assets/puerto-madryn-menu-v1.webp", import.meta.url).href,
};

const CIRCUITS = {
  puertoMadryn: { number: "11", location: "CHUBUT", kicker: "EL MAR ES TU PISTA", title: "PUERTO MADRYN", suffix: "11", description: "Corré junto al Golfo Nuevo entre acantilados claros, costa de canto rodado y la rambla. Mirá las ballenas francas en el mar, los pingüinos y los lobos marinos mientras disputás tres vueltas.", feature: "BALLENAS + FAUNA PATAGÓNICA", origin: "PUERTO MADRYN / CHUBUT", label: "PUERTO MADRYN", terrain: "MAR · ACANTILADOS · FAUNA" },
  puertoMadero: { number: "10", location: "PUERTO MADERO", kicker: "LOS DIQUES SON TU PISTA", title: "PUERTO MADERO", suffix: "10", description: "Corré junto a los diques y el Puente de la Mujer. Pasá frente al gran velero, los botes del puerto interior, los viejos depósitos de ladrillo y las torres de vidrio.", feature: "PUENTE + BARCOS + DIQUES", origin: "PUERTO MADERO / BUENOS AIRES", label: "PUERTO MADERO", terrain: "DIQUES · PUENTE · COSTANERA" },
  sevenLakes: { number: "09", location: "BARILOCHE", kicker: "LA PATAGONIA ES TU PISTA", title: "SIETE LAGOS", suffix: "09", description: "Corré por una ruta panorámica entre lagos turquesa, bosques andinos, muelles de madera y cumbres nevadas. Tres vueltas con rivales, monedas, cajas y saltos.", feature: "SIETE LAGOS + MIRADORES", origin: "BARILOCHE / PATAGONIA", label: "RUTA DE LOS SIETE LAGOS", terrain: "LAGOS · BOSQUE · CORDILLERA" },
  floralis: { number: "08", location: "RECOLETA", kicker: "LA FLOR ES TU PISTA", title: "FLORALIS GENÉRICA", suffix: "08", description: "Una carrera nocturna junto a la Floralis y la Facultad de Derecho. Lluvia, relámpagos y reflejos sobre la pista: tres vueltas entre jacarandás, rivales y monedas.", feature: "FLORALIS + FACULTAD DE DERECHO", origin: "RECOLETA / BUENOS AIRES", label: "FLORALIS", terrain: "NOCHE · LLUVIA · TORMENTA" },
  caminito: { number: "07", location: "LA BOCA", kicker: "LOS COLORES SON TU PISTA", title: "CAMINITO", suffix: "07", description: "Corré por las calles adoquinadas de La Boca entre casas de chapa, balcones y faroles. La Bombonera se ve detrás de los techos mientras disputás tres vueltas con monedas, cajas y trampolines.", feature: "CASAS DE COLOR + BOMBONERA", origin: "LA BOCA / BUENOS AIRES", label: "CAMINITO", terrain: "ADOQUINES · CHAPA · AZUL Y ORO" },
  iguazu: { number: "06", location: "MISIONES", kicker: "LA SELVA ES TU PISTA", title: "CATARATAS DEL IGUAZÚ", suffix: "06", description: "Corré junto al río y las cataratas entre la selva misionera. Esquivá los chorros de agua y los troncos que arrastra la corriente, y disputá tres vueltas entre bruma y curvas mojadas.", feature: "CASCADAS + TRONCOS", origin: "MISIONES / ARGENTINA", label: "CATARATAS DEL IGUAZÚ", terrain: "AGUA · SELVA · BASALTO" },
  city: { number: "01", location: "ARGENTINA", kicker: "LA CIUDAD ES TU PISTA", title: "BUENOS AIRES", suffix: "2049", description: "NeonBoy contra Diablo, Reptil y Zombie. AcelerÃ¡ alrededor del Obelisco, saltÃ¡ y abrí camino hasta la meta.", feature: "PEATONES +100 / +200", origin: "BUENOS AIRES / 2049", label: "9 DE JULIO", terrain: "CIRCUITO URBANO · NOCTURNO" },
  infernal: { number: "02", location: "INFRAMUNDO", kicker: "EL INFIERNO ES TU PISTA", title: "CIRCUITO INFERNAL", suffix: "02", description: "NeonBoy enfrenta otra vez a Diablo, Reptil y Zombie. CorrÃ© entre lava, columnas de fuego y bolas incandescentes en una pista mÃ¡s grande.", feature: "LAVA + FUEGO", origin: "CAPÍTULO 11 / INFRAMUNDO", label: "CIRCUITO INFERNAL", terrain: "LAVA · FUEGO · ACANTILADOS" },
  glacier: { number: "05", location: "PATAGONIA", kicker: "EL HIELO ES TU PISTA", title: "GLACIAR ARGENTINO", suffix: "05", description: "Una carrera sobre hielo junto a un lago turquesa. El kart patina al girar y tarda más en frenar: esquivá carámbanos que caen desde los arcos y bolas de nieve que cruzan la pista.", feature: "HIELO + NIEVE", origin: "PATAGONIA ARGENTINA / GLACIAR", label: "GLACIAR ARGENTINO", terrain: "HIELO · LAGO · VENTISCA" },
  cemetery: { number: "04", location: "BUENOS AIRES", kicker: "CEMENTERIO DE LA RECOLETA", title: "RECOLETA", suffix: "04", description: "Corré entre mausoleos de piedra, cúpulas y rejas de hierro del cementerio porteño. Esquivá las apariciones y las manos que emergen del suelo hasta cruzar el pórtico de llegada.", feature: "MAUSOLEOS + APARICIONES", origin: "BUENOS AIRES / ARGENTINA", label: "RECOLETA", terrain: "ADOQUINES · MÁRMOL · HISTORIA" },
  space: { number: "03", location: "ÓRBITA", kicker: "EL UNIVERSO ES TU PISTA", title: "ÚLTIMA FRECUENCIA", suffix: "03", description: "Un circuito orbital entre nebulosas, metal forjado y la esfera de energía del capítulo 16. Competí contra Diablo, Reptil y Zombie sobre una plataforma suspendida en el espacio.", feature: "PISTA ORBITAL + NEBULOSA", origin: "CAPÍTULO 16 / UNIVERSO", label: "ÓRBITA FINAL", terrain: "METAL · ENERGÍA · VACÍO" },
};

export default function KartIntro({ logo, state, skinId, onStart, onSelectCircuit, onSelectSkin }) {
  const circuit = CIRCUITS[state.circuit] || CIRCUITS.city;
  return <>
    <div className="nk-intro-art" aria-hidden="true"><div /></div>
    <div className="nk-intro-atmosphere" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ "--particle": i }} />)}
      <div className="nk-intro-speedlines" />
    </div>
    <div className="nk-intro-panel">
      <div className="nk-intro-top"><span><i /> NEONKART / GRAND PRIX</span><b>{circuit.number} / {circuit.location}</b></div>
      <div className="nk-intro-layout">
        <div className="nk-intro-identity">
          <img className="nk-intro-logo" src={logo} alt="NeonKart" />
          <div className="nk-intro-kicker">{circuit.kicker}</div>
          <h1>{circuit.title} <span>{circuit.suffix}<span className="nk-intro-checkers" aria-hidden="true" /></span></h1>
        </div>
        <div className="nk-intro-race-info">
          <p>{circuit.description}</p>
          <dl className="nk-intro-stats"><div><dd>03</dd><dt>VUELTAS</dt></div><div><dd>04</dd><dt>KARTS</dt></div><div><dd>{Math.round(state.trackLength || 0)}</dd><dt>METROS DE PISTA</dt></div></dl>
          <div className="nk-intro-features"><span>CAJAS + ARMAS</span><span>TURBO</span><span>HILERAS DE MONEDAS</span><span>{state.circuit === "infernal" ? "MONEDAS AEREAS" : "TRAMPOLINES / 2 S"}</span><span>{circuit.feature}</span></div>
          <div className="nk-circuit-select" role="group" aria-label="Elegir circuito">
            {[["city", "9 DE JULIO"], ["infernal", "INFRAMUNDO"], ["space", "ÓRBITA FINAL"], ["cemetery", "RECOLETA"], ["glacier", "GLACIAR"], ["iguazu", "IGUAZÚ"], ["caminito", "CAMINITO"], ["floralis", "FLORALIS"], ["sevenLakes", "7 LAGOS"], ["puertoMadero", "PUERTO MADERO"], ["puertoMadryn", "PUERTO MADRYN"]].map(([id, name]) =>
              <button key={id} type="button" className={`nk-circuit-${id}${state.circuit === id ? " is-selected" : ""}`} aria-pressed={state.circuit === id} aria-label={`Circuito ${CIRCUITS[id].number}: ${name}`} onClick={() => onSelectCircuit(id)}>
                <img src={CIRCUIT_PREVIEWS[id]} alt="" loading="eager" />
                <span>{CIRCUITS[id].number} / CIRCUITO</span><b><span className="nk-circuit-name-full">{name}</span><span className="nk-circuit-name-compact">{id === "infernal" ? "INFIERNO" : id === "space" ? "ÓRBITA" : id === "cemetery" ? "RECOLETA" : id === "glacier" ? "GLACIAR" : id === "iguazu" ? "IGUAZÚ" : name}</span></b>
              </button>)}
          </div>
          <button className="nk-primary nk-intro-start" type="button" onClick={onStart} disabled={!state.ready}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m5 4 14 8-14 8ZM5 4v16" /></svg>
            {state.ready ? "INICIAR CARRERA" : "PREPARANDO LA PISTA"}<span>↗</span>
          </button>
          <div className={`nk-intro-loading${state.ready ? " is-ready" : ""}`} role="status">
            <i style={{ "--loaded": `${state.ready ? 100 : 12 + state.loaded / 4 * 75}%` }} /><span>{state.ready ? "TODO LISTO. VAMOS A CORRER." : "CARGANDO KARTS Y CIRCUITO…"}</span>
          </div>
        </div>
      </div>
      <div className="nk-intro-controls"><span><kbd>WASD</kbd> Conducir</span><span><kbd>ESPACIO</kbd> Saltar</span><span><kbd>F</kbd> Disparar</span><span><kbd>Q</kbd> Cambiar arma</span><span><kbd>V</kbd> CÃ¡mara</span></div>
      <div className="nk-intro-touch-note">Controles tÃ¡ctiles en pantalla · Dos vistas de cÃ¡mara</div>
    </div>
    <KartSkinSelector skinId={skinId} onSelect={onSelectSkin} />
    <div className="nk-intro-circuit" aria-hidden="true"><span>{circuit.origin}</span><strong>{circuit.label}</strong><small>{circuit.terrain}</small><i /></div>
    <div className="nk-intro-footer"><span>NEONBOY UNIVERSE PRESENTA</span><b>VELOCIDAD. CAOS. NEÓN.</b><span>NEONKART / CIRCUITO {circuit.number}</span></div>
  </>;
}

