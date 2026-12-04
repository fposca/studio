export const COLLECTIBLE_KEY = 'neonkart-collectibles-v1';
export const COLLECTIBLES = Object.freeze([
  ['casaRosada', 'ESCARAPELA NEON', 'La primera vuelta por Plaza de Mayo', '\u2726'],
  ['city', 'OSITO NEÓN', 'Peluche eléctrico de NeonBoy', '🧸'],
  ['cemetery', 'LUNA DE RECOLETA', 'La noche que no termina', '🌙'],
  ['glacier', 'CRISTAL DE HIELO', 'Recuerdo del glaciar', '❄'],
  ['iguazu', 'HOJA ESMERALDA', 'Pulso de la selva', '🍃'],
  ['caminito', 'GUITARRA ELÉCTRICA', 'Acordes de La Boca', '🎸'],
  ['floralis', 'PÉTALO CROMADO', 'Un fragmento de la flor', '✿'],
  ['sevenLakes', 'ESTRELLA ANDINA', 'Brillo sobre la cordillera', '★'],
  ['puertoMadero', 'ANCLA DE NEÓN', 'De los diques al futuro', '⚓'],
  ['puertoMadryn', 'COLA DE BALLENA', 'El mar patagónico', '🐋'],
  ['marDelPlata', 'CARACOLA NOCTURNA', 'Eco del Atlántico', '🐚'],
  ['valleDeLaLuna', 'METEORITO ROJO', 'Piedra de otro mundo', '☄'],
  ['space', 'ORBE CÓSMICO', 'Señal de otra órbita', '🪐'],
  ['infernal', 'CORAZÓN DE LAVA', 'Fuego sellado', '🔥'],
  ['fbiCar', 'PLACA DE INTERCEPCIÓN', 'Sobreviviste al FBI', '✦'],
  ['armyTank', 'ESTRELLA DE ACERO', 'Sobreviviste al ejército', '✧'],
].map(([id, name, description, icon]) => Object.freeze({ id, name, description, icon })));
export const POSTER_THRESHOLDS = [5, 10, 15];
const validIds = new Set(COLLECTIBLES.map(item => item.id));
export class KartCollectibles {
  constructor(storage = (() => { try { return globalThis.localStorage; } catch { return null; } })()) {
    this.storage = storage;
    let value; try { value = JSON.parse(storage?.getItem(COLLECTIBLE_KEY) || 'null'); } catch { /* Ignore invalid saves. */ }
    this.ids = new Set(Array.isArray(value) ? value.filter(id => validIds.has(id)) : []);
  }
  get state() { const count = this.ids.size; return { count, total: COLLECTIBLES.length, ids: [...this.ids],
    posters: POSTER_THRESHOLDS.filter(threshold => count >= threshold).length, posterTotal: POSTER_THRESHOLDS.length }; }
  award(id) {
    if (!validIds.has(id) || this.ids.has(id)) return { added: false, ...this.state };
    this.ids.add(id);
    try { this.storage?.setItem(COLLECTIBLE_KEY, JSON.stringify([...this.ids])); } catch { /* Session only. */ }
    return { added: true, posterUnlocked: POSTER_THRESHOLDS.includes(this.ids.size), ...this.state };
  }
}
