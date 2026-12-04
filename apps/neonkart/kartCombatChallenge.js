// Optional, on-foot objectives. Each circuit awards one unique collectible.
export const COMBAT_OBJECTIVES = Object.freeze({
  tutorial: [],
  casaRosada: [['elder', 'pistol', 1]],
  city: [['elder', 'pistol', 2]],
  cemetery: [['werewolf', 'any', 1]],
  glacier: [['pedestrian', 'pistol', 5]],
  iguazu: [['linyera', 'kick', 3]],
  caminito: [['cleaner', 'pistol', 3]],
  floralis: [['wheelchair', 'pistol', 3], ['linyera', 'kick', 2]],
  sevenLakes: [['snowman', 'pistol', 4]],
  puertoMadero: [['cleaner', 'pistol', 2], ['linyera', 'kick', 3]],
  puertoMadryn: [['wheelchair', 'pistol', 2], ['linyera', 'kick', 4]],
  marDelPlata: [['cleaner', 'pistol', 5], ['pedestrian', 'kick', 3]],
  valleDeLaLuna: [['saladino', 'pistol', 4], ['linyera', 'kick', 4]],
  space: [['spaceReptile', 'pistol', 4]],
  infernal: [['demon', 'pistol', 3], ['witch', 'pistol', 3], ['saladino', 'kick', 2]],
  underwater: [],
});
export const COMBAT_NAMES = Object.freeze({ elder: 'PEATONES', zombie: 'ZOMBIES', snowman: 'MUÑECOS DE NIEVE',
  linyera: 'ANDROIDES LANZARROCAS', cleaner: 'HOMBRES MORTERO', saladino: 'SALADINOS',
  spaceReptile: 'REPTILES', demon: 'DEMONIOS', witch: 'BRUJAS',
  pedestrian: 'PEATONES', wheelchair: 'PEATONES VELOCES', werewolf: 'HOMBRE LOBO' });
export function objectiveText(stage) {
  if (!stage) return 'OBJETIVO CUMPLIDO';
  const [kind, weapon, count] = stage;
  const target = count === 1 && (kind === 'elder' || kind === 'pedestrian') ? 'PEATÓN' : COMBAT_NAMES[kind];
  return `ELIMINÁ ${count} ${target} ${weapon === 'kick' ? 'A PATADAS' : weapon === 'any' ? 'A PIE' : 'CON PISTOLA'}`;
}
export class KartCombatChallenge {
  constructor(circuit) { this.circuit = circuit; this.stages = COMBAT_OBJECTIVES[circuit]; this.reset(); }
  reset() { this.active = false; this.completed = false; this.stageIndex = 0; this.stageCount = 0; this.kills = 0; this.policeTriggered = false; }
  start() { if (this.active) return false; this.reset(); this.active = true; return true; }
  get status() { return { active: this.active, completed: this.completed, stageIndex: this.stageIndex,
    stages: this.stages.length, count: this.stageCount, target: this.stages[this.stageIndex]?.[2] || 0,
    weapon: this.stages[this.stageIndex]?.[1] || null,
    objective: objectiveText(this.stages[this.stageIndex]), kills: this.kills, policeTriggered: this.policeTriggered }; }
  record(kind, weapon, onFoot) {
    if (!this.active) return { counted: false, completed: false, police: false };
    if (kind !== 'police' && kind !== 'fbiCar' && kind !== 'armyTank') this.kills++;
    const police = this.circuit !== 'space' && this.circuit !== 'infernal' && this.kills >= 4 && !this.policeTriggered;
    if (police) this.policeTriggered = true;
    const stage = this.stages[this.stageIndex];
    const counted = !this.completed && onFoot && stage && (stage[0] === kind || (stage[0] === 'pedestrian' && ['elder', 'elderWoman', 'wheelchair'].includes(kind))) && (stage[1] === weapon || (stage[1] === 'any' && weapon != null));
    if (counted && ++this.stageCount >= stage[2]) {
      this.stageIndex++; this.stageCount = 0;
      if (this.stageIndex >= this.stages.length) this.completed = true;
    }
    return { counted: Boolean(counted), completed: Boolean(counted && this.completed), police };
  }
}
