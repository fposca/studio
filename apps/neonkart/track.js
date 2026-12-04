import * as THREE from "three";
import { neonBurguerDrive } from "./neonBurguerAccess.js";
export { neonBurguerDrive } from "./neonBurguerAccess.js";

// Original avenue in the centre; two new city sectors extend its ends.
export const CASA_ROSADA_TRACK_POINTS = Object.freeze([
  [-120, 35], [-125, -45], [-115, -105], [-80, -153], [-25, -165],
  [40, -158], [93, -124], [121, -63], [126, 5], [108, 52],
  [70, 64], [8, 64], [-55, 64], [-101, 57],
]);
export const CASA_ROSADA_TRACK_WIDTH = 24;

export const CITY_TRACK_POINTS = Object.freeze([
  [-22, 38], [-22, -20], [-22, -62], [-22, -92], [-26, -108],
  [-32, -125], [-30, -144], [-18, -156], [18, -156],
  [30, -144], [32, -125], [26, -108], [22, -92], [22, -58],
  [22, 25], [22, 66], [22, 94], [27, 112], [31, 130],
  [23, 145], [0, 151], [-23, 145], [-31, 130],
  [-27, 112], [-22, 94], [-22, 70], [-22, 46],
]);
export const INFERNAL_TRACK_POINTS = Object.freeze([
  [-43,-80],[-58,-165],[-105,-235],[-176,-255],
  [-246,-220],[-289,-145],[-291,-38],[-258,70],[-198,154],[-108,205],
  [-18,226],[83,205],[169,160],[239,84],[264,-8],[239,-102],
  [178,-151],[98,-145],[48,-85],[15,-10],[-20,-20],
]);
export const SPACE_TRACK_POINTS = Object.freeze([
  [-165,0],[-160,-75],[-135,-145],[-75,-195],[0,-210],
  [80,-195],[145,-145],[180,-75],[190,0],[182,80],
  [140,155],[75,198],[0,215],[-75,198],[-140,150],[-175,80],
]);
export const CEMETERY_TRACK_POINTS = Object.freeze([
  [-125, 0], [-125, -75], [-105, -145], [-45, -195], [30, -210],
  [110, -190], [175, -135], [200, -55], [195, 35], [160, 110],
  [105, 165], [30, 190], [-55, 180], [-115, 130], [-145, 65],
]);
export const GLACIER_TRACK_POINTS = Object.freeze([
  [-160, 20], [-160, -60], [-135, -145], [-70, -205], [20, -235],
  [115, -225], [205, -170], [245, -85], [250, 5], [215, 90],
  [155, 155], [70, 205], [-25, 220], [-110, 185], [-170, 120],
]);
export const IGUAZU_TRACK_POINTS = Object.freeze([
  [-155, 24], [-153, -62], [-126, -143], [-69, -208], [19, -233],
  [109, -211], [184, -151], [221, -70], [219, 15], [175, 105],
  [93, 179], [0, 204], [-89, 172], [-147, 110],
]);
export const CAMINITO_TRACK_POINTS = Object.freeze([
  [-145,5],[-145,-65],[-133,-120],[-85,-155],[-10,-170],
  [65,-160],[125,-125],[150,-55],[153,30],[127,95],
  [62,135],[-18,145],[-87,125],[-138,85],
]);
export const FLORALIS_TRACK_POINTS = Object.freeze([
  [-105,15],[-108,-55],[-90,-105],[-43,-134],[15,-139],[76,-116],
  [113,-63],[117,0],[110,55],[65,108],[-2,125],[-70,108],[-107,65],
]);
export const SEVEN_LAKES_TRACK_POINTS = Object.freeze([
  [-185, 20], [-187, -48], [-173, -110], [-123, -169], [-54, -195],
  [31, -205], [110, -184], [180, -130], [205, -59], [205, 17],
  [165, 87], [108, 148], [27, 181], [-61, 179], [-139, 136], [-182, 83],
]);
export const PUERTO_MADERO_TRACK_POINTS = Object.freeze([
  [-135,20],[-137,-55],[-130,-115],[-91,-166],[-20,-184],
  [62,-177],[111,-139],[136,-70],[138,12],[124,91],
  [82,147],[16,173],[-66,164],[-118,116],[-137,68],
]);
export const PUERTO_MADRYN_TRACK_POINTS = Object.freeze([
  [175,40],[175,-50],[164,-123],[104,-182],[25,-200],
  [-62,-177],[-119,-120],[-141,-36],[-136,47],[-96,124],
  [-25,164],[52,157],[122,119],[164,72],
]);
export const MAR_DEL_PLATA_TRACK_POINTS = Object.freeze([
  [-145,50],[-146,-42],[-154,-116],[-143,-170],[-101,-218],[-37,-231],
  [34,-206],[98,-161],[137,-94],[151,-17],[145,67],[113,133],
  [49,177],[-32,186],[-104,149],[-145,94],
]);
export const VALLE_DE_LA_LUNA_TRACK_POINTS = Object.freeze([
  [-175, 30], [-176, -55], [-149, -128], [-97, -184], [-22, -215],
  [63, -199], [129, -155], [177, -81], [183, -5], [145, 56],
  [80, 92], [68, 145], [118, 183], [53, 220], [-31, 217],
  [-112, 177], [-167, 111], [-176, 62],
]);
export const UNDERWATER_TRACK_POINTS = Object.freeze([
  [-180, 25], [-179, -54], [-146, -138], [-83, -199], [0, -224],
  [88, -200], [156, -140], [192, -58], [190, 27], [146, 107],
  [66, 159], [-19, 175], [-108, 141], [-169, 91],
]);
export const UNDERWATER_TRACK_WIDTH = 27;
export const VALLE_DE_LA_LUNA_TRACK_WIDTH = 24;
export const MAR_DEL_PLATA_TRACK_WIDTH = 28;
export const PUERTO_MADRYN_TRACK_WIDTH = 28;
export const PUERTO_MADERO_TRACK_WIDTH = 28;
export const SEVEN_LAKES_TRACK_WIDTH = 28;
export const FLORALIS_TRACK_WIDTH = 26;
export const CAMINITO_TRACK_WIDTH = 25;
export const IGUAZU_TRACK_WIDTH = 29;
export const GLACIER_TRACK_WIDTH = 30;
export const CEMETERY_TRACK_WIDTH = 24;
export const CITY_TRACK_WIDTH = 20;
export const SPACE_TRACK_WIDTH = 26;
export const CITY_AVENUE_WIDTH = 44 + CITY_TRACK_WIDTH + 1;
export const CITY_EXTENSION_ROAD_WIDTH = 84 + CITY_TRACK_WIDTH - 16;
export let TRACK_POINTS = CITY_TRACK_POINTS;
export let TRACK_WIDTH = CITY_TRACK_WIDTH;
export let START_LINE_Z = 38;
export let START_LINE_X = -22;
export let ACTIVE_CIRCUIT = 'city';
export const TRACK_EXTENSIONS = Object.freeze([
  { z: -129, depth: 100 }, { z: 129, depth: 100 },
]);
export const LAPS_TO_WIN = 3;

function makeCurve(points) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x,z]) => new THREE.Vector3(x,0,z)), true, 'centripetal', .5);
  curve.arcLengthDivisions = 1600; curve.updateArcLengths(); return curve;
}
export let trackCurve = makeCurve(TRACK_POINTS);
export let TRACK_LENGTH = trackCurve.getLength();
let samples = Array.from({ length: 1024 }, (_, index) => trackCurve.getPointAt(index / 1024));
export function setActiveTrack(circuit = 'city') {
  if (circuit !== 'casaRosada' && circuit !== 'city' && circuit !== 'tutorial' && circuit !== 'infernal' && circuit !== 'space' && circuit !== 'cemetery' && circuit !== 'glacier' && circuit !== 'iguazu' && circuit !== 'caminito' && circuit !== 'floralis' && circuit !== 'sevenLakes' && circuit !== 'puertoMadero' && circuit !== 'puertoMadryn' && circuit !== 'marDelPlata' && circuit !== 'valleDeLaLuna' && circuit !== 'underwater') throw new Error(`Circuito desconocido: ${circuit}`);
  if (ACTIVE_CIRCUIT === circuit) return;
  ACTIVE_CIRCUIT = circuit;
  TRACK_POINTS = circuit === 'casaRosada' ? CASA_ROSADA_TRACK_POINTS : circuit === 'underwater' ? UNDERWATER_TRACK_POINTS : circuit === 'valleDeLaLuna' ? VALLE_DE_LA_LUNA_TRACK_POINTS : circuit === 'marDelPlata' ? MAR_DEL_PLATA_TRACK_POINTS : circuit === 'puertoMadryn' ? PUERTO_MADRYN_TRACK_POINTS : circuit === 'puertoMadero' ? PUERTO_MADERO_TRACK_POINTS : circuit === 'sevenLakes' ? SEVEN_LAKES_TRACK_POINTS : circuit === 'floralis' ? FLORALIS_TRACK_POINTS : circuit === 'caminito' ? CAMINITO_TRACK_POINTS : circuit === 'iguazu' ? IGUAZU_TRACK_POINTS : circuit === 'glacier' ? GLACIER_TRACK_POINTS : circuit === 'cemetery' ? CEMETERY_TRACK_POINTS : circuit === 'space' ? SPACE_TRACK_POINTS : circuit === 'infernal' ? INFERNAL_TRACK_POINTS : CITY_TRACK_POINTS;
  TRACK_WIDTH = circuit === 'casaRosada' ? CASA_ROSADA_TRACK_WIDTH : circuit === 'underwater' ? UNDERWATER_TRACK_WIDTH : circuit === 'valleDeLaLuna' ? VALLE_DE_LA_LUNA_TRACK_WIDTH : circuit === 'marDelPlata' ? MAR_DEL_PLATA_TRACK_WIDTH : circuit === 'puertoMadryn' ? PUERTO_MADRYN_TRACK_WIDTH : circuit === 'puertoMadero' ? PUERTO_MADERO_TRACK_WIDTH : circuit === 'sevenLakes' ? SEVEN_LAKES_TRACK_WIDTH : circuit === 'floralis' ? FLORALIS_TRACK_WIDTH : circuit === 'caminito' ? CAMINITO_TRACK_WIDTH : circuit === 'iguazu' ? IGUAZU_TRACK_WIDTH : circuit === 'glacier' ? GLACIER_TRACK_WIDTH : circuit === 'cemetery' ? CEMETERY_TRACK_WIDTH : circuit === 'space' ? SPACE_TRACK_WIDTH : circuit === 'infernal' ? 22 : CITY_TRACK_WIDTH;
  START_LINE_X = circuit === 'casaRosada' ? -120 : circuit === 'underwater' ? -180 : circuit === 'valleDeLaLuna' ? -175 : circuit === 'marDelPlata' ? -145 : circuit === 'puertoMadryn' ? 175 : circuit === 'puertoMadero' ? -135 : circuit === 'sevenLakes' ? -185 : circuit === 'floralis' ? -105 : circuit === 'caminito' ? -145 : circuit === 'iguazu' ? -155 : circuit === 'glacier' ? -160 : circuit === 'cemetery' ? -125 : circuit === 'space' ? -165 : circuit === 'infernal' ? -43 : -22;
  START_LINE_Z = circuit === 'casaRosada' ? 35 : circuit === 'underwater' ? 25 : circuit === 'valleDeLaLuna' ? 30 : circuit === 'marDelPlata' ? 50 : circuit === 'puertoMadryn' ? 40 : circuit === 'puertoMadero' ? 20 : circuit === 'sevenLakes' ? 20 : circuit === 'floralis' ? 15 : circuit === 'caminito' ? 5 : circuit === 'iguazu' ? 24 : circuit === 'glacier' ? 20 : circuit === 'cemetery' ? 0 : circuit === 'space' ? 0 : circuit === 'infernal' ? -80 : 38;
  trackCurve = makeCurve(TRACK_POINTS); TRACK_LENGTH = trackCurve.getLength();
  samples = Array.from({ length: 1024 }, (_, index) => trackCurve.getPointAt(index / 1024));
}

export function sampleTrack(progress, lane = 0) {
  const t = ((progress % 1) + 1) % 1;
  const position = trackCurve.getPointAt(t);
  const tangent = trackCurve.getTangentAt(t).normalize();
  position.x += tangent.z * lane;
  position.z -= tangent.x * lane;
  return { position, tangent, heading: Math.atan2(-tangent.x, -tangent.z) };
}

export function nearestTrack(x, z) {
  let best = Infinity, index = 0;
  for (let i = 0; i < samples.length; i++) {
    const dx = x - samples[i].x, dz = z - samples[i].z;
    const distance = dx * dx + dz * dz;
    if (distance < best) { best = distance; index = i; }
  }
  return { progress: index / samples.length, distance: Math.sqrt(best) };
}

// Player and barriers share the same ribbon; there are no invisible old limits.
export function canDrive(x, z, radius = 1.35) {
  if (['city', 'tutorial'].includes(ACTIVE_CIRCUIT) && neonBurguerDrive(x, z, radius)) return true;
  return nearestTrack(x, z).distance <= TRACK_WIDTH / 2 - radius - .25;
}

// A side branch off the east lane leads to the drive-through without crossing
// the racing line. The walk path follows the storefront and stays outside it.
export function canWalkNearNeonBurguer(x, z) {
  return x >= 43.8 && x <= 47.4 && z >= 82.2 && z <= 103.5;
}

export function crossedStart(x, z, previousZ) {
  return Math.abs(x - START_LINE_X) < TRACK_WIDTH / 2 && previousZ > START_LINE_Z && z <= START_LINE_Z;
}

export function advanceCheckpoints(stage, x, z, previousZ) {
  if (ACTIVE_CIRCUIT === 'casaRosada' || ACTIVE_CIRCUIT === 'infernal' || ACTIVE_CIRCUIT === 'space' || ACTIVE_CIRCUIT === 'cemetery' || ACTIVE_CIRCUIT === 'glacier' || ACTIVE_CIRCUIT === 'iguazu' || ACTIVE_CIRCUIT === 'caminito' || ACTIVE_CIRCUIT === 'floralis' || ACTIVE_CIRCUIT === 'sevenLakes' || ACTIVE_CIRCUIT === 'puertoMadero' || ACTIVE_CIRCUIT === 'puertoMadryn' || ACTIVE_CIRCUIT === 'marDelPlata' || ACTIVE_CIRCUIT === 'valleDeLaLuna' || ACTIVE_CIRCUIT === 'underwater') {
    const progress = nearestTrack(x,z).progress;
    const thresholds = [.16,.32,.48,.64,.8];
    if (stage < 5 && progress >= thresholds[stage] && progress < thresholds[stage] + .16) return {stage:stage+1,lap:false};
    if (stage === 5 && crossedStart(x,z,previousZ)) return {stage:0,lap:true};
    return {stage,lap:false};
  }
  if (stage === 0 && x < -15 && z < -112) return { stage: 1, lap: false };
  if (stage === 1 && x > 12 && z < -137) return { stage: 2, lap: false };
  if (stage === 2 && x > 13 && z > -15 && z < 38) return { stage: 3, lap: false };
  if (stage === 3 && x > 15 && z > 118) return { stage: 4, lap: false };
  if (stage === 4 && x < -15 && z > 118) return { stage: 5, lap: false };
  if (stage === 5 && crossedStart(x, z, previousZ)) return { stage: 0, lap: true };
  return { stage, lap: false };
}
