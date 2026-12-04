import { NEONBURGUER_CATALOG } from './NeonBurguerCatalog.js';
import { signatureFor } from './kartSignatureRules.js';

export function equipmentSections(vehicle = {}, perks = {}, skinId = 'original') {
  const avatar = [], kart = [];
  for (const item of NEONBURGUER_CATALOG) {
    const walking = ['avatar', 'footWeapon', 'footAmmo'].includes(item.kind);
    const count = item.kind === 'footAmmo' ? vehicle.footAmmo?.[item.weapon] || 0
      : item.kind === 'ammo' ? vehicle.ammo?.[item.weapon] || 0
      : item.kind === 'shield' ? vehicle.shields || 0 : null;
    const owned = item.kind === 'motor' ? (vehicle.motor || 0) >= item.level
      : item.kind === 'wheel' ? vehicle.wheels?.includes(item.id)
      : item.kind === 'chains' ? vehicle.chains === true
      : item.kind === 'mount' ? vehicle.mounts?.includes(item.weapon)
      : item.kind === 'footWeapon' ? vehicle.footWeapons?.includes(item.weapon)
      : item.kind === 'avatar' ? vehicle.avatar?.includes(item.id)
      : item.kind === 'cosmetic' ? vehicle.cosmetics?.includes(item.id)
      : count !== null ? count > 0 : false;
    const equipped = item.kind === 'motor' ? vehicle.motor === item.level
      : item.kind === 'wheel' ? vehicle.wheel === item.id
      : Boolean(owned);
    (walking ? avatar : kart).push({ ...item, count, owned: Boolean(owned), equipped: Boolean(equipped) });
  }
  const signature = signatureFor(skinId);
  const milestones = [
    { id: 'hearts4', name: '4 corazones', threshold: 200, active: perks.maxHealth >= 4 },
    { id: 'hearts5', name: '5 corazones', threshold: 500, active: perks.maxHealth >= 5 },
    { id: 'signature', name: signature.name, threshold: 600, active: Boolean(perks.orbUnlocked) },
    { id: 'led', name: 'Halo LED', threshold: 1000, active: Boolean(perks.ledUnlocked) },
    { id: 'flame', name: 'Lanzallamas doble', threshold: 1500, active: Boolean(perks.sideFlameUnlocked) },
  ];
  return { avatar, kart, milestones, signature };
}
