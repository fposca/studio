from pathlib import Path
base=Path('apps/neonkart')
def edit(name,changes):
 p=base/name
 s=p.read_text(encoding='utf-8')
 for a,b in changes:
  assert a in s,(name,a[:90])
  s=s.replace(a,b,1)
 p.write_text(s,encoding='utf-8',newline='\n')
edit('track.js',[
 ("export const FLORALIS_TRACK_WIDTH = 26;","""export const SEVEN_LAKES_TRACK_POINTS = Object.freeze([
  [-185, 20], [-187, -48], [-173, -110], [-123, -169], [-54, -195],
  [31, -205], [110, -184], [180, -130], [205, -59], [205, 17],
  [165, 87], [108, 148], [27, 181], [-61, 179], [-139, 136], [-182, 83],
]);
export const SEVEN_LAKES_TRACK_WIDTH = 28;
export const FLORALIS_TRACK_WIDTH = 26;"""),
 ("circuit !== 'floralis')","circuit !== 'floralis' && circuit !== 'sevenLakes')"),
 ("TRACK_POINTS = circuit === 'floralis'","TRACK_POINTS = circuit === 'sevenLakes' ? SEVEN_LAKES_TRACK_POINTS : circuit === 'floralis'"),
 ("TRACK_WIDTH = circuit === 'floralis'","TRACK_WIDTH = circuit === 'sevenLakes' ? SEVEN_LAKES_TRACK_WIDTH : circuit === 'floralis'"),
 ("START_LINE_X = circuit === 'floralis'","START_LINE_X = circuit === 'sevenLakes' ? -185 : circuit === 'floralis'"),
 ("START_LINE_Z = circuit === 'floralis'","START_LINE_Z = circuit === 'sevenLakes' ? 20 : circuit === 'floralis'"),
 ("ACTIVE_CIRCUIT === 'floralis')","ACTIVE_CIRCUIT === 'floralis' || ACTIVE_CIRCUIT === 'sevenLakes')"),
])
edit('StartGantry.js',[
 ("function panelTexture(infernal,space=false,cemetery=false,glacier=false,iguazu=false)","function panelTexture(infernal,space=false,cemetery=false,glacier=false,iguazu=false,sevenLakes=false)"),
 ("accent=iguazu?'#9ef8d2'","accent=sevenLakes?'#bdeac9':iguazu?'#9ef8d2'"),
 ("dim=iguazu?'#518976'","dim=sevenLakes?'#527c71':iguazu?'#518976'"),
 ("c.fillText(iguazu?'06'","c.fillText(sevenLakes?'09':iguazu?'06'"),
 ("c.fillText(iguazu?'CATARATAS DEL IGUAZU","c.fillText(sevenLakes?'RUTA DE LOS SIETE LAGOS  /  BARILOCHE':iguazu?'CATARATAS DEL IGUAZU"),
 ("function towerTexture(infernal,space=false,cemetery=false,glacier=false,iguazu=false)","function towerTexture(infernal,space=false,cemetery=false,glacier=false,iguazu=false,sevenLakes=false)"),
 ("c.fillText(iguazu?'06'","c.fillText(sevenLakes?'09':iguazu?'06'"),
 ("iguazu=false}={})","iguazu=false,sevenLakes=false}={})"),
 ("panelTexture(infernal,space,cemetery,glacier,iguazu),tower=towerTexture(infernal,space,cemetery,glacier,iguazu)","panelTexture(infernal,space,cemetery,glacier,iguazu,sevenLakes),tower=towerTexture(infernal,space,cemetery,glacier,iguazu,sevenLakes)"),
 ("color:iguazu?0x80f6c4","color:sevenLakes?0xbdeac9:iguazu?0x80f6c4"),
 ("color:iguazu?0xffd585","color:sevenLakes?0xffd97b:iguazu?0xffd585"),
])
edit('NeonKartGame.js',[
 ('import { createFloralisTrackScenery } from "./FloralisTrackScenery.js";','import { createFloralisTrackScenery } from "./FloralisTrackScenery.js";\nimport { createSevenLakesTrackScenery } from "./SevenLakesTrackScenery.js";'),
 ('circuit === "iguazu" || circuit === "caminito" ? 1.1','circuit === "iguazu" || circuit === "caminito" || circuit === "sevenLakes" ? 1.1'),
 ('circuit === "caminito" || circuit === "floralis" ? 850','circuit === "caminito" || circuit === "floralis" || circuit === "sevenLakes" ? 850'),
 ('circuit === "floralis" ? 1.2','circuit === "floralis" ? 1.2 : circuit === "sevenLakes" ? 1.15'),
 ('this.track = circuit === "floralis"','this.track = circuit === "sevenLakes" ? createSevenLakesTrackScenery(this.scene) : circuit === "floralis"'),
 ('else if (circuit === "floralis") { this.fillLight.color.setHex(0xc5dcff); this.fillLight.intensity = 52; }','else if (circuit === "floralis") { this.fillLight.color.setHex(0xc5dcff); this.fillLight.intensity = 52; }\n    else if (circuit === "sevenLakes") { this.fillLight.color.setHex(0xfff1d8); this.fillLight.intensity = 38; }'),
 ('this.circuit === "caminito" || this.circuit === "floralis")','this.circuit === "caminito" || this.circuit === "floralis" || this.circuit === "sevenLakes")'),
])
edit('kartCoinRules.js',[
 ('  iguazu: Object.freeze([{ progress: .235, lane: 0 }, { progress: .64, lane: 0 }]),','  iguazu: Object.freeze([{ progress: .235, lane: 0 }, { progress: .64, lane: 0 }]),\n  sevenLakes: Object.freeze([{ progress: .26, lane: 0 }, { progress: .69, lane: 0 }]),'),
])
edit('KartMusic.js',[
 ("  floralis: { title:","  sevenLakes: { title: 'Neuro-Ruta', scene: 'RUTA DE LOS SIETE LAGOS', url: new URL('../../src/assets/neonboy-animaciones/neonkart/Neuro-Ruta-primernivel.mp3', import.meta.url).href },\n  floralis: { title:"),
 ("this.settings.circuit === 'floralis' ? 'floralis'","this.settings.circuit === 'sevenLakes' ? 'sevenLakes' : this.settings.circuit === 'floralis' ? 'floralis'"),
])
edit('KartIntro.jsx',[
 ('  floralis: new URL("./assets/floralis-menu-v1.webp", import.meta.url).href,','  floralis: new URL("./assets/floralis-menu-v1.webp", import.meta.url).href,\n  sevenLakes: new URL("./assets/siete-lagos-menu-v1.jpg", import.meta.url).href,'),
 ('const CIRCUITS = {','''const CIRCUITS = {
  sevenLakes: { number: "09", location: "BARILOCHE", kicker: "LA PATAGONIA ES TU PISTA", title: "SIETE LAGOS", suffix: "09", description: "Corré por una ruta panorámica entre lagos turquesa, bosques andinos, muelles de madera y cumbres nevadas. Tres vueltas con rivales, monedas, cajas y saltos.", feature: "SIETE LAGOS + MIRADORES", origin: "BARILOCHE / PATAGONIA", label: "RUTA DE LOS SIETE LAGOS", terrain: "LAGOS · BOSQUE · CORDILLERA" },'''),
 ('["floralis", "FLORALIS"]].map','["floralis", "FLORALIS"], ["sevenLakes", "7 LAGOS"]].map'),
])
edit('NeonKartApp.jsx',[
 ('const floralisBack = new URL("./assets/floralis-menu-v1.webp", import.meta.url).href;','const floralisBack = new URL("./assets/floralis-menu-v1.webp", import.meta.url).href;\nconst sevenLakesBack = new URL("./assets/siete-lagos-menu-v1.jpg", import.meta.url).href;'),
 ('circuit === "caminito" ? "floralis" : "floralis"','circuit === "caminito" ? "floralis" : circuit === "floralis" ? "sevenLakes" : "sevenLakes"'),
 ('state.circuit === "floralis" ? " nk-floralis" : ""','state.circuit === "floralis" ? " nk-floralis" : state.circuit === "sevenLakes" ? " nk-seven-lakes" : ""'),
 ('state.circuit === "floralis" ? floralisBack','state.circuit === "sevenLakes" ? sevenLakesBack : state.circuit === "floralis" ? floralisBack'),
 ('state.circuit === "floralis" ? "de la Floralis Genérica','state.circuit === "sevenLakes" ? "de la Ruta de los Siete Lagos en Bariloche" : state.circuit === "floralis" ? "de la Floralis Genérica'),
 ('state.circuit === "floralis" ? "FLORALIS"','state.circuit === "sevenLakes" ? "SIETE LAGOS" : state.circuit === "floralis" ? "FLORALIS"'),
 ('state.circuit === "floralis" ? "NIVEL 08"','state.circuit === "sevenLakes" ? "NIVEL 09" : state.circuit === "floralis" ? "NIVEL 08"'),
])
edit('RacePanels.jsx',[
 ('floralis = state.circuit === "floralis";','floralis = state.circuit === "floralis", sevenLakes = state.circuit === "sevenLakes";'),
 ('{floralis ? "FLORALIS / 08"','{sevenLakes ? "SIETE LAGOS / 09" : floralis ? "FLORALIS / 08"'),
 ('{won && !floralis &&','{won && !sevenLakes &&'),
 ('{caminito ? "FLORALIS"','{floralis ? "SIETE LAGOS" : caminito ? "FLORALIS"'),
 ('{floralis ? "CIRCUITO 08 / FLORALIS"','{sevenLakes ? "CIRCUITO 09 / SIETE LAGOS" : floralis ? "CIRCUITO 08 / FLORALIS"'),
])
print('integrated')
