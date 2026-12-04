import { FOOT_WEAPONS } from './kartFootWeapons.js';
export const NEONBURGUER_CATALOG = Object.freeze([
  { id: 'footShotgun', category: 'A pie', name: 'Escopeta de asalto', price: 680, detail: 'Dispersión a corta distancia, doble daño y gran empuje. Incluye 6 cartuchos. Para este avatar: E bajarse, Q elegir, F o clic disparar.', kind: 'footWeapon', weapon: 'shotgun' },
  { id: 'footFlamethrower', category: 'A pie', name: 'Lanzallamas portátil', price: 1050, detail: 'Ráfaga de fuego de 14 m, doble daño por objetivo. Incluye 6 ráfagas. Para este avatar: E bajarse, Q elegir, F o clic disparar.', kind: 'footWeapon', weapon: 'flamethrower' },
  { id: 'footRocketLauncher', category: 'A pie', name: 'Bazuca de mano', price: 1450, detail: 'Cuádruple daño, explosión de 7 m y máximo empuje. Incluye 2 cohetes. Para este avatar: E bajarse, Q elegir, F o clic disparar.', kind: 'footWeapon', weapon: 'rocketLauncher' },
  { id: 'footShells', category: 'Munición', name: 'Cartuchos de escopeta x6', price: 60, detail: 'Solo escopeta a pie. Los cartuchos sobrantes quedan guardados. Máximo 36.', kind: 'footAmmo', weapon: 'shotgun', amount: 6, cap: FOOT_WEAPONS.shotgun.cap },
  { id: 'footFuel', category: 'Munición', name: 'Combustible de lanzallamas x6', price: 90, detail: '6 ráfagas completas a pie. El combustible sobrante queda guardado. Máximo 36.', kind: 'footAmmo', weapon: 'flamethrower', amount: 6, cap: FOOT_WEAPONS.flamethrower.cap },
  { id: 'footRockets', category: 'Munición', name: 'Cohetes de mano x2', price: 180, detail: 'Solo bazuca a pie. Los cohetes sobrantes quedan guardados. Máximo 10.', kind: 'footAmmo', weapon: 'rocketLauncher', amount: 2, cap: FOOT_WEAPONS.rocketLauncher.cap },
  { id: 'motor1', category: 'Motor', name: 'Motor callejero I', price: 120, detail: 'Aceleración y velocidad +6 % frente al motor de serie', kind: 'motor', level: 1 },
  { id: 'motor2', category: 'Motor', name: 'Motor turbo II', price: 260, detail: 'Aceleración y velocidad +11 % frente al motor de serie', kind: 'motor', level: 2 },
  { id: 'motor3', category: 'Motor', name: 'Motor de competición III', price: 520, detail: 'Aceleración y velocidad +16 % frente al motor de serie', kind: 'motor', level: 3 },
  { id: 'jump', category: 'Ruedas', name: 'Ruedas saltadoras', price: 140, detail: 'Impulso de salto +18 %; velocidad en tierra -5 %', kind: 'wheel' },
  { id: 'water', category: 'Ruedas', name: 'Ruedas anfibias', price: 160, detail: 'Avance bajo el agua +15 %; otros terrenos -4 %', kind: 'wheel' },
  { id: 'winter', category: 'Ruedas', name: 'Ruedas invernales', price: 160, detail: 'Mejor agarre en nieve y hielo; otros terrenos -4 %', kind: 'wheel' },
  { id: 'snowChains', category: 'Ruedas', name: 'Cadenas para nieve', price: 220, detail: 'Mejoran el agarre en hielo y nieve. Obligatorias para Glaciar y 7 Lagos. Sirven con cualquier rueda y quedan guardadas en este vehiculo.', kind: 'chains' },
  { id: 'shieldPack', category: 'Defensa', name: 'Escudo de protección x3', price: 900, detail: 'Tres cargas: cada una bloquea un ataque. Se conservan entre carreras. Máximo 9.', kind: 'shield', amount: 3, cap: 9 },
  { id: 'shrapnelMount', category: 'Armas', name: 'Montura de metralleta', price: 220, detail: 'Incluye 10 disparos iniciales. Q cambia de arma; F dispara. Después podés recargar.', kind: 'mount', weapon: 'shrapnel' },
  { id: 'bazookaMount', category: 'Armas', name: 'Montura de bazuca', price: 420, detail: 'Incluye 1 cohete inicial. Q cambia de arma; F dispara. Después podés recargar.', kind: 'mount', weapon: 'bazooka' },
  { id: 'shrapnelAmmo', category: 'Munición', name: 'Cargador de metralleta', price: 25, detail: '10 disparos por recarga; capacidad de compra: 40', kind: 'ammo', weapon: 'shrapnel', amount: 10, cap: 40 },
  { id: 'bazookaAmmo', category: 'Munición', name: 'Cohete', price: 60, detail: '1 cohete por recarga; capacidad de compra: 2', kind: 'ammo', weapon: 'bazooka', amount: 1, cap: 2 },
  { id: 'waterMount', category: 'Armas', name: 'Cañón de marea', price: 880, detail: 'Incluye 3 pulsos iniciales. Q cambia de arma; F dispara. Ideal contra fauna del Abismo.', kind: 'mount', weapon: 'water' },
  { id: 'harpoonMount', category: 'Armas', name: 'Arpón abisal', price: 1450, detail: 'Incluye 2 arpones iniciales. Quita 2 de vida al tiburón blanco. Q cambia; F dispara.', kind: 'mount', weapon: 'harpoon' },
  { id: 'waterAmmo', category: 'Munición', name: 'Cápsulas de marea', price: 120, detail: '3 pulsos; capacidad de compra: 12', kind: 'ammo', weapon: 'water', amount: 3, cap: 12 },
  { id: 'harpoonAmmo', category: 'Munición', name: 'Arpones reforzados', price: 240, detail: '2 arpones; capacidad de compra: 8', kind: 'ammo', weapon: 'harpoon', amount: 2, cap: 8 },
  { id: 'neonSpoiler', category: 'Estética', name: 'Alerón de neón', price: 1200, detail: 'Alerón cromado con luz turquesa; decorativo y permanente.', kind: 'cosmetic' },
  { id: 'holoCrown', category: 'Estética', name: 'Corona holográfica', price: 1800, detail: 'Corona luminosa flotante sobre el vehículo; decorativa y permanente.', kind: 'cosmetic' },
  { id: 'sprintBoots', category: 'A pie', name: 'Botas de impulso', price: 1300, detail: 'El personaje corre 25 % más rápido al mantener Shift.', kind: 'avatar' },
  { id: 'jumpModule', category: 'A pie', name: 'Módulo de salto', price: 1500, detail: 'El personaje salta 30 % más alto. Permanente para este avatar.', kind: 'avatar' },
]);

export const NEONBURGUER_CATEGORIES = Object.freeze(['Motor', 'Ruedas', 'Defensa', 'Armas', 'Munici\u00f3n', 'Est\u00e9tica', 'A pie']);
export function shopItem(id) { return NEONBURGUER_CATALOG.find(item => item.id === id) ?? null; }
export function motorFactor(level = 0) { return [0.9, 0.954, 0.999, 1.044][Math.max(0, Math.min(3, level | 0))]; }
export function wheelFactor(wheel, circuit) {
  if (wheel === 'water') return circuit === 'underwater' ? 1.15 : 0.96;
  if (wheel === 'winter') return circuit === 'glacier' || circuit === 'sevenLakes' ? 1.04 : 0.96;
  return wheel === 'jump' && circuit !== 'underwater' ? 0.95 : 1;
}

// A mount is usable as soon as it is bought. Extra rounds remain paid consumables.
export const MOUNT_STARTER_AMMO = Object.freeze({ shrapnel: 10, bazooka: 1, water: 3, harpoon: 2 });
