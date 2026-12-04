const PLAYER_KART = Object.freeze({ id: 'neonboy', label: 'NEONBOY', color: 0x70f2ee, file: 'neonkart-neonboy', speed: 0 });

const CITY_RIVALS = Object.freeze([
  { id: 'devil', label: 'DIABLO', color: 0xfa6997, file: 'neonkart-enemy-devil', speed: 25.5 },
  { id: 'reptil', label: 'REPTIL', color: 0x9bee70, file: 'neonkart-enemy-reptil', speed: 24 },
  { id: 'zombie', label: 'ZOMBIE', color: 0xbca6ff, file: 'neonkart-enemy-zombie', speed: 22.5 },
]);

const ICE_RIVALS = Object.freeze([
  { id: 'iceWolf', label: 'LOBO', color: 0xb8c9e4, file: 'ice-kart-lobo', speed: 25.5, headingOffset: -Math.PI / 2 },
  { id: 'icePenguin', label: 'PINGUINO', color: 0x8deeff, file: 'ice-kart-pinguino', speed: 24, headingOffset: -Math.PI / 2 },
  { id: 'iceZombie', label: 'ZOMBIE DE HIELO', color: 0xb4ddc9, file: 'ice-kart-zombie', speed: 22.5, headingOffset: Math.PI },
]);

export function rivalKartsForCircuit(circuit) {
  return [PLAYER_KART, ...(circuit === 'glacier' || circuit === 'sevenLakes' ? ICE_RIVALS : CITY_RIVALS)];
}
