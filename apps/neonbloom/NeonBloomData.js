export const HEROES = [
  { id: 'original', name: 'NEONBOY', subtitle: 'El original', accent: '#62f4ef', stats: { speed: 80, weaponPower: 60, resistance: 65 },
    model: new URL('../neonkart/models/web/neonboy-corriendo.glb', import.meta.url).href,
    shot: new URL('../neonkart/models/web/neonboy-disparo.anim.glb', import.meta.url).href,
    idle: new URL('../neonkart/models/web/neonboy-inactivo.anim.glb', import.meta.url).href },
  { id: 'fast', name: 'NEONBOY VELOZ', subtitle: 'El amarillo', accent: '#f8dc43', stats: { speed: 95, weaponPower: 40, resistance: 45 },
    model: new URL('../neonkart/models/web/neonboy-amarillo-corriendo.glb', import.meta.url).href,
    shot: new URL('../neonkart/models/web/neonboy-amarillo-dispara.anim.glb', import.meta.url).href,
    idle: new URL('../neonkart/models/web/neonboy-amarillo-inactivo.anim.glb', import.meta.url).href },
  { id: 'zombie', name: 'NEONBOY ZOMBIE', subtitle: 'El morgue', accent: '#b6f98c', stats: { speed: 55, weaponPower: 80, resistance: 70 },
    model: new URL('../neonkart/models/web/neonboy-morgue-camina.glb', import.meta.url).href,
    shot: new URL('../neonkart/models/web/neonboy-morgue-dispara.anim.glb', import.meta.url).href,
    idle: new URL('../neonkart/models/web/neonboy-zombie-inactivo.anim.glb', import.meta.url).href },
  { id: 'icecream', name: 'NEONBOY HELADERO', subtitle: 'El heladero', accent: '#ff79c8', stats: { speed: 45, weaponPower: 60, resistance: 95 },
    model: new URL('../neonkart/models/web/neonboy-helado-caminando.glb', import.meta.url).href,
    shot: new URL('../neonkart/models/web/neonboy-helado-dispara.anim.glb', import.meta.url).href,
    idle: new URL('../neonkart/models/web/neonboy-heladero-inactivo.anim.glb', import.meta.url).href },
];

// The original hero keeps the existing combat balance; the other profiles are relative to it.
const BASELINE = HEROES[0].stats;
export const heroSpeedFactor = hero => hero.stats.speed / BASELINE.speed;
export const heroWeaponFactor = hero => hero.stats.weaponPower / BASELINE.weaponPower;
export const heroDamageTakenFactor = hero => BASELINE.resistance / hero.stats.resistance;

export const KICK_URL = new URL('../neonkart/models/web/neonboy-patada.anim.glb', import.meta.url).href;
export const ENEMIES = {
  giant: {
    name: 'GIGANTE DE RECOLETA', hp: 96, speed: 1.65, damage: 26, points: 2000,
    height: 4.6, maxWidth: 7.2, radius: 1.3, bossScale: 1, retarget: true,
    model: new URL('./models/zombie-gigante-camina.glb', import.meta.url).href,
    idle: new URL('./models/andre-inactivo.anim.glb', import.meta.url).href,
    reaction: new URL('./models/andre-reaccion-disparo.anim.glb', import.meta.url).href,
    attack: new URL('./models/zombie-gigante-patada.anim.glb', import.meta.url).href,
    death: new URL('./models/andre-zombie-muerte.anim.glb', import.meta.url).href,
    spell: new URL('./models/zombie-gigante-hechizo.anim.glb', import.meta.url).href,
  },
  andre: {
    name: 'ANDR\u00c9 ZOMBIE', hp: 14, speed: 1.65, damage: 24, points: 240, height: 2.85, maxWidth: 3.1, radius: .68,
    melee: { interval: 1.2, windup: .48, recovery: .52 },
    bossDamage: 30, bossMelee: { interval: 1.45, windup: .58, recovery: .62 },
    model: new URL('./models/andre-camina-zombie.glb', import.meta.url).href,
    idle: new URL('./models/andre-inactivo.anim.glb', import.meta.url).href,
    reaction: new URL('./models/andre-reaccion-disparo.anim.glb', import.meta.url).href,
    attack: new URL('./models/andre-zombie-ataque.anim.glb', import.meta.url).href,
    death: new URL('./models/andre-zombie-muerte.anim.glb', import.meta.url).href,
  },
  brute: {
    name: 'ZOMBI BRUTAL', hp: 11, speed: 1.8, damage: 20, points: 200,
    height: 2.5, maxWidth: 2.8, radius: .65, retarget: true,
    melee: { interval: 1.7, windup: .68, recovery: .62 },
    model: new URL('./models/new-zombie-walk.glb', import.meta.url).href,
    // Only walk and kick are supplied; reuse retargeted idle, hit and death poses.
    idle: new URL('./models/andre-inactivo.anim.glb', import.meta.url).href,
    reaction: new URL('./models/andre-reaccion-disparo.anim.glb', import.meta.url).href,
    attack: new URL('./models/new-zombie-patada.anim.glb', import.meta.url).href,
    death: new URL('./models/andre-zombie-muerte.anim.glb', import.meta.url).href,
  },
  woman: {
    name: 'ZOMBIE MUJER', hp: 4, speed: 2.2, damage: 9, points: 100, height: 2.2, radius: .52,
    model: new URL('./models/mujer-zombie-camina.glb', import.meta.url).href,
    idle: new URL('./models/mujer-zombie-inactiva.anim.glb', import.meta.url).href,
    reaction: new URL('./models/mujer-zombie-reaccion.anim.glb', import.meta.url).href,
    attack: new URL('./models/zombie-mujer-combo-ataque.anim.glb', import.meta.url).href,
    throw: new URL('./models/zombie-mujer-arroja.anim.glb', import.meta.url).href,
    death: new URL('./models/zombie-mujer-muere.anim.glb', import.meta.url).href,
  },
  fat: {
    name: 'FAT ZOMBIE', hp: 9, speed: 1.25, damage: 17, points: 180, height: 2.55, maxWidth: 2.8, radius: .76,
    model: new URL('./models/fat-zombie-camina.glb', import.meta.url).href,
    idle: new URL('./models/fat-zombie-inactivo.anim.glb', import.meta.url).href,
    reaction: new URL('./models/fat-zombie-reaccion.anim.glb', import.meta.url).href,
    attack: new URL('./models/fat-zombie-patada.anim.glb', import.meta.url).href,
    throw: new URL('./models/fat-zombie-arrojar.anim.glb', import.meta.url).href,
    death: new URL('./models/fat-zombie-muerte.anim.glb', import.meta.url).href,
  },
};
export const STAGES = [
  { id:'neonburguer',name:'NEONBURGUER',caption:'01 / La noche del local',zones:['dining','dining','arcade','arcade'],waves:[
    ['woman','woman','andre'],
    ['woman','andre','woman','fat'],
    ['woman','andre','fat','brute','woman'],
    ['andre','woman','fat','woman','woman','andre'],
  ]},
  { id:'deposito',name:'EL DEPÓSITO',caption:'02 / El encargado',zones:['depot','depot','depot'],waves:[
    ['andre','woman','woman','woman'],
    ['andre','fat','woman','brute','woman'],
    [{kind:'andre',boss:true},'fat','woman','andre','woman'],
  ]},
  { id:'recoleta',name:'CEMENTERIO DE LA RECOLETA',caption:'03 / Bajo la luna',zones:['graveEntrance','graveEntrance','graveRows','graveRows','graveCrypt','graveCrypt'],waves:[
    ['woman','andre','woman'],
    ['andre','woman','fat','andre'],
    ['woman','andre','fat','woman','andre'],
    ['andre','woman','fat','brute','woman','andre'],
    ['woman','andre','fat','andre','woman','andre'],
    [{kind:'giant',boss:true},'andre','fat','woman','woman'],
  ]},
  { id:'buenosAires',name:'BUENOS AIRES',caption:'04 / La avenida tomada',zones:['cityNorth','cityObelisk','cityDrive1','cityDrive2','cityDrive3','cityDrive4'],waves:[
    ['woman','andre','woman','fat','woman','andre'],
    ['andre','woman','fat','brute','andre','woman','fat','woman','andre','woman','fat'],
    ['woman','andre','fat','woman','andre','woman','fat','andre'],
    ['andre','fat','woman','woman','andre','fat','woman','andre','woman'],
    ['woman','andre','fat','woman','andre','fat','brute','andre','woman','fat'],
    ['fat','andre','woman','fat','andre','woman','fat','andre','woman','andre','fat','woman'],
  ]},
  {id:'caminito',name:'CAMINITO',caption:'05 / La Boca tomada',zones:['bocaGate','bocaMurals','bocaCorners','bocaBombonera','bocaMarket','bocaExit'],waves:[
    ['woman','andre','woman','fat','woman','andre','brute','woman'],
    ['andre','woman','fat','woman','andre','fat','woman','brute','woman'],
    ['fat','andre','woman','woman','brute','andre','woman','fat','woman','andre'],
    ['andre','fat','woman','andre','woman','brute','fat','woman','andre','woman'],
    ['woman','fat','andre','woman','brute','andre','fat','woman','andre','woman','fat'],
    ['andre','fat','brute','woman','andre','fat','woman','andre','brute','woman','fat','andre'],
  ]},
];
export const CITY_VEHICLES = {
  original: { name:'NEONKART NEGRO', model:new URL('../neonkart/models/web/neonkart-neonboy.glb', import.meta.url).href, parkedModel:new URL('../neonkart/models/web/neonkart-solo.glb', import.meta.url).href, scale:.82, parkedScale:.68, headingOffset:Math.PI },
  fast: { name:'DEPORTIVO AMARILLO', model:new URL('../neonkart/models/web/neonboyFastCar.glb', import.meta.url).href, parkedModel:new URL('../neonkart/models/web/auto-amarillo-deportivo.glb', import.meta.url).href, scale:.88, parkedScale:.88, headingOffset:-Math.PI/2 },
  zombie: { name:'CAMIONETA MORGUE', model:new URL('../neonkart/models/web/neonboyZombie.glb', import.meta.url).href, parkedModel:new URL('../neonkart/models/web/auto-morgue.glb', import.meta.url).href, scale:1, parkedScale:.87, headingOffset:-Math.PI/2 },
  icecream: { name:'CAMIONETA HELADERA', model:new URL('../neonkart/models/web/neonboyHelado.glb', import.meta.url).href, parkedModel:new URL('../neonkart/models/web/camioneta-helados.glb', import.meta.url).href, scale:1.05, parkedScale:1.05, headingOffset:-Math.PI/2 },
};
export const WEAPONS = {
  pistol: { label: 'PISTOLA', ammo: Infinity, damage: 1, cooldown: .28, speed: 24, pellets: 1, color: 0xffe68f },
  shotgun: { label: 'ESCOPETA', ammo: 20, damage: 1.3, cooldown: .75, speed: 21, pellets: 7, color: 0xffb366 },
  rocketLauncher: { label: 'BAZOOKA', ammo: 4, damage: 5, cooldown: 1.25, speed: 13, pellets: 1, radius: 2.9, color: 0xff779f },
  grenade: { label: 'GRANADAS', ammo: 4, damage: 14, cooldown: .95, speed: 10, pellets: 1, range: 11, radius: 5.2, color: 0xffb25e },
  flamethrower: { label: 'LANZALLAMAS', ammo: 70, damage: .58, cooldown: .105, range: 5.2, pellets: 1, color: 0xff8544 },
  chainsaw: { label: 'MOTOSIERRA', ammo: Infinity, damage: 1.5, cooldown: .19, range: 2.5, pellets: 1, color: 0xffd980 },
  machineGun: { label: 'AMETRALLADORA', ammo: 110, damage: 1, cooldown: .095, speed: 29, range: 22, pellets: 1, color: 0xffe4a2 },
  laser: { label: 'RAYO DE PLASMA', ammo: 36, damage: 26, cooldown: .95, range: 28, beamRadius: .58, pellets: 1, color: 0x72ff9d },
};
export const ADVANCED_WEAPON_IDS = Object.freeze(['grenade','flamethrower','chainsaw','machineGun','laser']);
