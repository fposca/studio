export const DEFAULT_SKIN_ID = "original";

export const KART_SKINS = Object.freeze([
  {
    id: "original", name: "KART NEGRO ORIGINAL", ability: "RECOLECTOR",
    description: "Atrae monedas desde un 25% más de distancia.",
    tradeoff: "Velocidad, salto y daño normales.", accent: "#70f2ee",
    image: new URL("./assets/skins/portraits/original.webp", import.meta.url).href,
    model: new URL("./models/web/neonkart-neonboy.glb", import.meta.url).href,
    headingOffset: Math.PI, speed: 1, acceleration: 1, jump: 1, coinRadius: 1.25,
    damageTaken: 1, weaponPower: 1,
  },
  {
    id: "fast", name: "DEPORTIVO AMARILLO", ability: "VELOCIDAD",
    description: "Alcanza un 12% más de velocidad máxima.",
    tradeoff: "Acelera un 8% más despacio.", accent: "#ffe063",
    image: new URL("./assets/skins/portraits/fast.webp", import.meta.url).href,
    model: new URL("./models/web/neonboyFastCar.glb", import.meta.url).href,
    headingOffset: -Math.PI / 2, speed: 1.12, acceleration: .92, jump: 1, coinRadius: 1,
    damageTaken: 1, weaponPower: 1,
  },
  {
    id: "roman", name: "ROMANO", ability: "ARTILLERÍA",
    description: "Armas un 12% más potentes: mayor radio de impacto y fuerza contra rivales.",
    tradeoff: "Velocidad máxima un 4% menor.", accent: "#ff9a6a",
    image: new URL("./assets/skins/portraits/roman.webp", import.meta.url).href,
    model: new URL("./models/web/neonboyRoman.glb", import.meta.url).href,
    headingOffset: -Math.PI / 2, speed: .96, acceleration: 1, jump: 1, coinRadius: 1,
    damageTaken: 1, weaponPower: 1.12,
  },
  {
    id: "toilet", name: "INODORO POSEÍDO", ability: "SALTO DE DESCARGA",
    description: "Salta un 20% más alto con el mismo botón.",
    tradeoff: "Velocidad máxima un 4% menor.", accent: "#9ee8ff",
    image: new URL("./assets/skins/portraits/toilet.webp", import.meta.url).href,
    model: new URL("./models/web/neonboyToilet.glb", import.meta.url).href,
    headingOffset: Math.PI, speed: .96, acceleration: 1, jump: 1.2, coinRadius: 1,
    damageTaken: 1, weaponPower: 1,
  },
  {
    id: "monster", name: "MONSTER TRUCK", ability: "TANQUE",
    description: "Recibe un 15% menos de daño de enemigos y peligros.",
    tradeoff: "Velocidad máxima un 8% menor.", accent: "#a3f27b",
    image: new URL("./assets/skins/portraits/monster.webp", import.meta.url).href,
    model: new URL("./models/web/neonboymonsterTruck.glb", import.meta.url).href,
    headingOffset: -Math.PI / 2, visualScale: 1.22, speed: .92, acceleration: 1, jump: 1, coinRadius: 1,
    damageTaken: .85, weaponPower: 1,
  },
  {
    id: "zombie", name: "ZOMBIE", ability: "RECUPERACIÓN",
    description: "Cada 10 monedas recupera el 5% de la vida máxima.",
    tradeoff: "Armas un 8% menos potentes.", accent: "#b6f98c",
    image: new URL("./assets/skins/portraits/zombie.webp", import.meta.url).href,
    model: new URL("./models/web/neonboyZombie.glb", import.meta.url).href,
    headingOffset: -Math.PI / 2, visualScale: 1.18, speed: 1, acceleration: 1, jump: 1, coinRadius: 1,
    damageTaken: 1, weaponPower: .92, recoverEvery: 10,
  },
  {
    id: "icecream", name: "CAMIONCITO DE HELADOS", ability: "FRÍO", portraitScale: 1.1,
    description: "Al embestir, enfría al rival: 15% más lento durante 1 segundo.",
    tradeoff: "Armas un 8% menos potentes. El efecto espera 3 segundos para repetirse.", accent: "#ffabd9",
    image: new URL("./assets/skins/portraits/icecream.webp", import.meta.url).href,
    model: new URL("./models/web/neonboyHelado.glb", import.meta.url).href,
    headingOffset: -Math.PI / 2, visualScale: 1.28, speed: 1, acceleration: 1, jump: 1, coinRadius: 1,
    damageTaken: 1, weaponPower: .92, chillSpeed: .85, chillSeconds: 1, chillCooldown: 3,
  },
]);

export function getKartSkin(id) {
  return KART_SKINS.find(skin => skin.id === id) || KART_SKINS[0];
}
export function skinMaxSpeed(base, skin) { return base * skin.speed; }
export function skinAcceleration(base, skin) { return base * skin.acceleration; }
export function skinJumpSpeed(base, skin) { return base * Math.sqrt(skin.jump); }
export function skinDamage(base, skin) { return base * skin.damageTaken; }
export function skinWeaponRadius(base, skin) { return base * skin.weaponPower; }
export function skinCoinRadius(base, skin) { return base * skin.coinRadius; }
export function skinRecovery(health, coinCount, skin) {
  return skin.recoverEvery && coinCount > 0 && coinCount % skin.recoverEvery === 0
    ? Math.min(3, health + .15) : health;
}
export function canChillRival(skin, now, lastChill) {
  return Boolean(skin.chillSpeed && now - lastChill >= skin.chillCooldown);
}


