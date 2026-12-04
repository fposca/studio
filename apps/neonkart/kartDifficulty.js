import { elderWomanSpawns } from "./kartElderWoman.js";

// Circuit order is independent of asset names and saved race records.
export const CIRCUIT_ORDER = ['tutorial', 'casaRosada', 'city', 'cemetery', 'glacier', 'iguazu', 'caminito', 'floralis', 'sevenLakes', 'puertoMadero', 'puertoMadryn', 'marDelPlata', 'valleDeLaLuna', 'space', 'infernal', 'underwater'];

const definitions = [
  ['tutorial', 'ESCUELA NEON', 0, 0, 0, 99, false, false, false, false,
    [], 'APRENDÉ A JUGAR', 'Escuela al atardecer con cámaras guiadas: conducción, objetos, armas, misiones a pie y NeonBurguer. Sin rivales ni límite de tiempo.'],
  ['casaRosada', 'CASA ROSADA', .76, .2, 0, 8, false, false, false, false,
    ['elder', 'zombie', 'elder', 'linyera', 'elder', 'zombie', 'elder', 'linyera', 'elder', 'linyera', 'elder'], 'LA PLAZA DE NOCHE', 'Tres vueltas nocturnas por Plaza de Mayo con karts rivales, lanzadores de piedras, neumáticos rodantes y palomas en picada. Una manifestación corta la calle: rompé su barrera con tres choques, disparos o una bazuca para sumar 500 puntos. Rampas y caminos de monedas. Desafío opcional a pie: eliminá a un peatón con la pistola.'],
  ['city', '9 DE JULIO', .94, .4, 0, 8, false, false, false, true,
    ['cleaner', 'elder', 'linyera', 'elder', 'cleaner', 'linyera'], 'INICIACIÓN', 'Peatones, hombres mortero y androides lanzarrocas vuelven a 9 de Julio. Aprendé a conducir, saltar y juntar monedas. Camioneta musical desde la segunda vuelta. Palomas en picada avisan con una marca en el asfalto antes de atacar.'],
  ['cemetery', 'RECOLETA', .97, .5, 0, 7.5, false, false, false, false,
    ['elder', 'zombie', 'elder', 'zombie', 'elder', 'zombie', 'elder'], 'PRIMEROS ATAQUES', 'Zombies, fantasmas y un hombre lobo gigante que te persigue y patea. Resiste 3 disparos o choques. Noche, niebla y luna llena.'],
  ['glacier', 'GLACIAR', 1.0, .6, 1, 7, true, false, false, false,
    ['elder', 'snowman', 'cleaner', 'elder', 'snowman', 'linyera'], 'CONTROL SOBRE HIELO', 'Muñecos de nieve, hielo resbaladizo y patrulla de hielo desde la segunda vuelta. Frená antes de las curvas. Las cadenas de NeonBurguer son obligatorias para largar.'],
  ['iguazu', 'IGUAZÚ', 1.03, .65, 1, 6.6, false, false, false, false,
    ['elder', 'linyera', 'wheelchair', 'linyera', 'elder', 'wheelchair', 'linyera'], 'REFLEJOS', 'Piedras y peatones rápidos entre troncos y chorros de agua. Sin persecuciones.'],
  ['caminito', 'CAMINITO', 1.06, .75, 2, 6.1, true, false, false, true,
    ['elder', 'cleaner', 'wheelchair', 'elder', 'cleaner', 'elder', 'wheelchair', 'cleaner'], 'TRÁNSITO URBANO', 'Hombres mortero y camioneta musical. La patrulla aparece desde la segunda vuelta. Palomas se lanzan desde los techos; esquivá la marca en el suelo.'],
  ['floralis', 'FLORALIS', 1.09, .8, 2, 5.7, true, true, false, true,
    ['elder', 'cleaner', 'wheelchair', 'linyera', 'elder', 'wheelchair', 'cleaner', 'linyera', 'elder', 'wheelchair'], 'PERSECUCIÓN NOCTURNA', 'Lluvia, enemigos mezclados y camioneta musical desde la segunda vuelta. Derrotar a la patrulla llama al FBI y después al ejército. Palomas cruzan la plaza y se lanzan en picada sobre la pista.'],
  ['sevenLakes', '7 LAGOS', 1.12, .85, 2, 5.3, true, false, false, false,
    ['snowman', 'elder', 'linyera', 'snowman', 'wheelchair', 'snowman', 'elder', 'linyera', 'snowman', 'wheelchair'], 'MONTAÑA HOSTIL', 'Ruta nevada con agarre reducido, muñecos de nieve y desprendimientos. La patrulla de hielo aparece desde la segunda vuelta. Las cadenas de NeonBurguer son obligatorias para largar.'],
  ['puertoMadero', 'PUERTO MADERO', 1.15, .95, 3, 4.9, true, true, true, true,
    ['elder', 'cleaner', 'linyera', 'wheelchair', 'elder', 'linyera', 'cleaner', 'wheelchair', 'elder', 'linyera', 'wheelchair'], 'CERCO NOCTURNO EN LOS DIQUES', 'Carrera nocturna junto a los diques y el Puente de la Mujer. Camioneta, manifestación, patrullas y refuerzos. Muchos atropellos también atraen al agente del FBI. Palomas en picada sobrevuelan los diques y atacan a los karts.'],
  ['puertoMadryn', 'PUERTO MADRYN', 1.18, 1, 3, 4.5, true, true, true, true,
    ['elder', 'linyera', 'wheelchair', 'elder', 'linyera', 'elder', 'wheelchair', 'linyera', 'elder', 'wheelchair', 'linyera'], 'DESAFÍO COSTERO', 'Piedras, cruces rápidos y bloqueo musical. Rivales más veloces junto al mar. Palomas en picada se suman a los peligros del paseo costero.'],
  ['marDelPlata', 'MAR DEL PLATA', 1.185, 1, 3, 4.5, false, false, false, true,
    ['elder', 'cleaner', 'cleaner', 'elder', 'cleaner', 'cleaner', 'wheelchair', 'cleaner', 'cleaner', 'elder', 'cleaner', 'cleaner', 'elder', 'cleaner', 'cleaner', 'wheelchair', 'cleaner', 'cleaner', 'elder', 'cleaner', 'cleaner', 'elder', 'cleaner', 'wheelchair'], 'NOCHE EN LA RAMBLA', 'Muchos hombres mortero lanzan bombas de fuego. Peatones inocentes cruzan la costanera y la camioneta musical corta el paso desde la segunda vuelta. Palomas bajan desde la rambla para atacar a los karts.'],
  ['valleDeLaLuna', 'VALLE DE LA LUNA', 1.19, 1, 3, 4.5, true, true, true, false,
    ['saladino', 'linyera', 'elder', 'saladino', 'linyera', 'wheelchair', 'saladino', 'linyera', 'elder', 'saladino', 'linyera', 'wheelchair', 'saladino', 'linyera', 'saladino', 'linyera'], 'ASEDIO EN EL DESIERTO', 'Ruta de ripio entre dunas y arenisca. Saladino lanza bombas de fuego, los androides lanzarrocas arrojan piedras y la patrulla te persigue desde la primera vuelta. Si cae, llegan el FBI y luego el ejército. Rivales al límite.'],
  ['space', 'ÓRBITA FINAL', 1.19, 1, 3, 4.5, false, false, false, false,
    ['spaceReptile', 'spaceReptile', 'spaceReptile', 'spaceReptile'], 'ESPECIAL / ÓRBITA', 'Reptiles que arrojan sustancia verde, meteoritos y plasma. Sin peatones humanos ni fuerzas de seguridad.'],
  ['infernal', 'INFRAMUNDO', 1.22, 1, 3, 4.2, false, false, false, false,
    ['witch', 'demon', 'saladino', 'demon', 'witch', 'saladino', 'demon', 'witch', 'saladino'], 'ESPECIAL / INFIERNO', 'Demonios que levantan lava del suelo, brujas y bombas. Evitá los círculos de invocación.'],
  ['underwater', 'ABISMO SUBMARINO', 1.24, 1, 3, 4.1, false, false, false, false,
    [], 'NIVEL FINAL / ABISMO', 'Peces carnivoros embisten desde el arrecife y plantas carnivoras atacan desde el fondo. Gana todos los otros circuitos para desbloquearlo.'],
];

export const CIRCUIT_PROFILES = Object.fromEntries(definitions.map(([id, name, rivalSpeed, damage, rammers, throwCooldown, police, reinforcements, fbi, vendeajo, crowd, title, description], index) => [id, Object.freeze({
  id, name, number: id === 'tutorial' ? '00' : String(index).padStart(2, '0'), special: id === 'space' || id === 'infernal' || id === 'underwater',
  rivalSpeed, damage, rammers, throwCooldown, police, reinforcements, fbi, vendeajo,
  policeVariant: id === 'glacier' || id === 'sevenLakes' ? 'ice' : 'standard',
  policeLap: id === 'puertoMadero' || id === 'valleDeLaLuna' ? 0 : 1, crowd: Object.freeze(crowd), title, description,
})]));

export const getCircuitProfile = id => CIRCUIT_PROFILES[id] || CIRCUIT_PROFILES.city;

export function circuitCrowd(circuit) {
  const profile = getCircuitProfile(circuit);
  return [...profile.crowd.map((kind, index) => ({
    kind, progress: .095 + index * .8 / Math.max(1, profile.crowd.length - 1), across: index % 2 ? -1 : 1,
  })), ...elderWomanSpawns(profile.id)];
}
