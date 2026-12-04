export const BLOOM_SAVE_KEY = 'zombie-neon-economy-v1';

export const BLOOM_CATALOG = Object.freeze([
  { id:'grenade', name:'GRANADAS', detail:'Explosión potente de amplio alcance. Incluye 4 granadas por partida.', price:24, kind:'weapon', amount:4 },
  { id:'flamethrower', name:'LANZALLAMAS', detail:'Cono de fuego a corta distancia. Incluye 70 de combustible.', price:42, kind:'weapon', amount:70 },
  { id:'chainsaw', name:'MOTOSIERRA', detail:'Corte cuerpo a cuerpo, sin munición.', price:38, kind:'weapon' },
  { id:'machineGun', name:'AMETRALLADORA', detail:'Ráfagas rápidas. Incluye 110 balas.', price:53, kind:'weapon', amount:110 },
  { id:'laser', name:'CAÑÓN DE PLASMA', detail:'El arma más potente: un haz grueso que atraviesa zombis. Incluye 36 cargas.', price:68, kind:'weapon', amount:36 },
  { id:'armorHeavy', name:'ARMADURA PESADA', detail:'Reduce otro 16% del daño recibido.', price:52, kind:'upgrade' },
  { id:'extraLife', name:'VIDA EXTRA', detail:'Aumenta la salud máxima de 100 a 125.', price:46, kind:'upgrade' },
  { id:'shotgunPower', name:'ESCOPETA REFORZADA', detail:'Culata táctica y empuñadura reforzada. +35% de daño.', price:38, kind:'upgrade' },
  { id:'rocketPower', name:'BAZOOKA PESADA', detail:'Los cohetes causan un 40% más de daño.', price:65, kind:'upgrade' },
  { id:'speed', name:'BOTAS DE COMBATE', detail:'Corrés un 12% más rápido.', price:34, kind:'upgrade' },
  { id:'armor', name:'CHALECO REFORZADO', detail:'Recibís un 18% menos de daño.', price:42, kind:'upgrade' },
  { id:'grenadeAmmo', name:'4 GRANADAS', detail:'Cuatro granadas para la siguiente oleada.', price:11, kind:'supply', amount:4, weapon:'grenade' },
  { id:'fuel', name:'45 DE COMBUSTIBLE', detail:'Recarga el lanzallamas.', price:13, kind:'supply', amount:45, weapon:'flamethrower' },
  { id:'machineGunAmmo', name:'60 BALAS', detail:'Munición para la ametralladora.', price:12, kind:'supply', amount:60, weapon:'machineGun' },
  { id:'laserAmmo', name:'18 CARGAS DE PLASMA', detail:'Energía para el cañón de plasma.', price:16, kind:'supply', amount:18, weapon:'laser' },
  { id:'shotgunAmmo', name:'8 CARTUCHOS', detail:'Munición para la escopeta, disponible al instante.', price:12, kind:'supply', amount:8 },
  { id:'rocketAmmo', name:'2 COHETES', detail:'Munición para la bazooka, disponible al instante.', price:19, kind:'supply', amount:2 },
  { id:'medkit', name:'BOTIQUÍN +35', detail:'Recupera hasta 35 puntos de salud.', price:15, kind:'supply', amount:35 },
]);

const UPGRADE_IDS = new Set(BLOOM_CATALOG.filter(item=>item.kind==='upgrade'||item.kind==='weapon').map(item=>item.id));
const HERO_IDS = new Set(['original','fast','zombie','icecream']);
const cleanNumber = value => Number.isSafeInteger(value) && value >= 0 ? Math.min(value,1e8) : 0;
const readStorage = () => { try { return globalThis.localStorage; } catch { return null; } };

export class NeonBloomEconomy {
  constructor(storage=readStorage()) {
    this.storage=storage;
    let saved;
    try { saved=JSON.parse(storage?.getItem(BLOOM_SAVE_KEY)||'null'); } catch { /* New save. */ }
    this.balance=cleanNumber(saved?.balance);
    this.earned=Math.max(this.balance,cleanNumber(saved?.earned));
    this.upgrades=Object.fromEntries([...HERO_IDS].map(id=>[id,{}]));
    for(const id of HERO_IDS)for(const upgrade of UPGRADE_IDS)if(saved?.upgrades?.[id]?.[upgrade]===true)this.upgrades[id][upgrade]=true;
  }
  snapshot(heroId='original') {
    return {balance:this.balance,earned:this.earned,upgrades:{...this.upgrades[HERO_IDS.has(heroId)?heroId:'original']}};
  }
  persist() {
    try { this.storage?.setItem(BLOOM_SAVE_KEY,JSON.stringify({balance:this.balance,earned:this.earned,upgrades:this.upgrades})); }
    catch { /* Keep this session's progress if storage is unavailable. */ }
  }
  collect(amount=1) {
    if(!Number.isSafeInteger(amount)||amount<1)return this.balance;
    this.balance=cleanNumber(this.balance+amount);this.earned=cleanNumber(this.earned+amount);
    this.persist();return this.balance;
  }
  purchase(itemId,heroId='original',live=null) {
    const item=BLOOM_CATALOG.find(entry=>entry.id===itemId);
    if(!item||!HERO_IDS.has(heroId))return {ok:false,reason:'Producto no disponible.'};
    if(item.kind!=='supply'&&this.upgrades[heroId][itemId])return {ok:false,reason:'Esta mejora ya está equipada.'};
    if(item.kind==='supply'&&!live)return {ok:false,reason:'Los suministros se compran durante la partida.'};
    if(item.weapon&&!this.upgrades[heroId][item.weapon])return {ok:false,reason:'Primero comprá el arma.'};
    if(itemId==='medkit'&&live?.hp>=(live?.maxHp??100))return {ok:false,reason:'Tu salud ya está al máximo.'};
    if(this.balance<item.price)return {ok:false,reason:'Te faltan monedas N.'};
    this.balance-=item.price;
    if(item.kind!=='supply')this.upgrades[heroId][itemId]=true;
    this.persist();
    return {ok:true,item,balance:this.balance};
  }
}
