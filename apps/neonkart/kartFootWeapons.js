// Paid personal weapons never share the kart's ammunition or crate rewards.
export const FOOT_WEAPONS = Object.freeze({
  shotgun: { name: 'ESCOPETA', color: '#ffd08a', hex: 0xffd08a, charges: 0, projectile: 'shrapnel', speed: 100, range: 24, radius: .16, damage: 2, cooldown: .95, duration: .86, starter: 6, cap: 36, recoil: 1.6, impulse: 19, lift: 12, flight: 2.55 },
  flamethrower: { name: 'LANZALLAMAS', color: '#ff915c', hex: 0xff915c, charges: 0, projectile: 'fire', speed: 23, range: 14, radius: .85, damage: 2, cooldown: 1.15, duration: 1.02, starter: 6, cap: 36, recoil: .7, impulse: 12, lift: 11, flight: 2.25 },
  rocketLauncher: { name: 'BAZUCA A PIE', color: '#aaff8e', hex: 0xaaff8e, charges: 0, projectile: 'bazooka', speed: 48, range: 64, radius: .45, blastRadius: 7, damage: 4, cooldown: 1.45, duration: 1.15, starter: 2, cap: 10, recoil: 2, impulse: 25, lift: 15, flight: 3.1 },
});
export const footWeaponDamage = type => FOOT_WEAPONS[type]?.damage || 1;
export function cleanFootLoadout(source = {}) {
  const footWeapons = [...new Set(Array.isArray(source.footWeapons) ? source.footWeapons.filter(type => Object.hasOwn(FOOT_WEAPONS, type)) : [])];
  const footAmmo = Object.fromEntries(Object.entries(FOOT_WEAPONS).map(([type, config]) => [type,
    footWeapons.includes(type) && Number.isInteger(source.footAmmo?.[type]) ? Math.max(0, Math.min(config.cap, source.footAmmo[type])) : 0]));
  return { footWeapons, footAmmo };
}
export function footVolley(type) {
  if (type === 'shotgun') return [-.14, -.095, -.047, 0, .047, .095, .14].map((yaw, i) => ({ yaw, pitch: i % 2 ? .025 : -.025, delay: 0 }));
  if (type === 'flamethrower') return Array.from({ length: 7 }, (_, i) => ({ yaw: Math.sin(i * 2.4) * .075, pitch: 0, delay: i * .09 }));
  return [{ yaw: 0, pitch: 0, delay: 0 }];
}
export function weaponFlight(type, elapsed) {
  const config = FOOT_WEAPONS[type];
  if (!config) return null;
  const airborne = Math.min(elapsed, config.lift * 2 / 12);
  return { travel: airborne + Math.max(0, elapsed - airborne) * .16,
    y: Math.max(.06, config.lift * elapsed - 6 * elapsed * elapsed),
    pitch: -Math.min(Math.PI / 2, elapsed * 3.6), yaw: elapsed * 2.6,
    roll: Math.sin(elapsed * 5) * .42, gone: elapsed >= config.flight };
}
