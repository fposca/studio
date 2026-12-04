import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KartCoinPerks, COIN_PERKS_KEY } from './kartCoinPerks.js';
import { FOOT_WEAPONS, cleanFootLoadout, weaponFlight } from './kartFootWeapons.js';
import { KartItems } from './KartItems.js';
import { KartItemInventory } from './kartItemRules.js';
import { damageFbi } from './kartFbiRules.js';
import { damageWerewolf } from './kartWerewolfRules.js';
import { damageWhiteShark } from './kartWhiteSharkRules.js';
function bank(total = 20000) {
 const saved = new Map([[COIN_PERKS_KEY, JSON.stringify({ total })]]);
 const storage = { getItem: k => saved.get(k), setItem: (k,v) => saved.set(k,v) };
 return { coins: new KartCoinPerks(storage), storage };
}
const purchases = [['shotgun','footShotgun','footShells',6],['flamethrower','footFlamethrower','footFuel',6],['rocketLauncher','footRocketLauncher','footRockets',2]];
test('all four avatars can own personal weapons; only fired rounds are spent across race starts and reloads', () => {
 for(const avatar of ['original','fast','icecream','zombie']) {
  const {coins,storage}=bank();
  for(const [type,item,ammo,count] of purchases) {
   assert.equal(coins.purchase(ammo,avatar).ok,false);
   assert.equal(coins.purchase(item,avatar).ok,true);
   assert.equal(coins.purchase(item,avatar).ok,false);
   assert.equal(coins.vehicle(avatar).footAmmo[type],count);
   assert.equal(coins.useFootAmmo(type,avatar),true);
   coins.takeLoadout(avatar);coins.takeLoadout(avatar);
   assert.equal(new KartCoinPerks(storage).vehicle(avatar).footAmmo[type],count-1);
   const liveKartAmmo={bazooka:1};
   const sale=coins.purchase(ammo,avatar,{raceAmmo:liveKartAmmo});
   assert.equal(sale.ok,true);assert.equal(sale.delivery,null);
   assert.deepEqual(liveKartAmmo,{bazooka:1});
   assert.equal(coins.vehicle(avatar).footAmmo[type],count*2-1);
  }
  assert.deepEqual(coins.vehicle('unowned').footWeapons,[]);
 }
});
test('caps, empty ammunition and insufficient funds cannot charge or duplicate purchases', () => {
 const {coins,storage}=bank();
 assert.equal(bank(679).coins.purchase('footShotgun').ok,false);
 for(const [type,item,ammo] of purchases) {
  coins.purchase(item);
  while(coins.purchase(ammo).ok) {}
  assert.equal(coins.vehicle().footAmmo[type],FOOT_WEAPONS[type].cap);
  const before=coins.total;assert.equal(coins.purchase(ammo).ok,false);assert.equal(coins.total,before);
  for(let i=0;i<FOOT_WEAPONS[type].cap;i++)assert.equal(coins.useFootAmmo(type),true);
  assert.equal(coins.useFootAmmo(type),false);
  assert.equal(new KartCoinPerks(storage).vehicle().footAmmo[type],0);
 }
 assert.equal(coins.state.sideFlameUnlocked,true);
});
test('legacy and malformed saves are safe without granting unowned ammunition', () => {
 assert.deepEqual(cleanFootLoadout({}),{footWeapons:[],footAmmo:{shotgun:0,flamethrower:0,rocketLauncher:0}});
 assert.deepEqual(cleanFootLoadout({footWeapons:['shotgun','shotgun','invalid'],footAmmo:{shotgun:999,flamethrower:99}}),{footWeapons:['shotgun'],footAmmo:{shotgun:36,flamethrower:0,rocketLauncher:0}});
 const inventory=new KartItemInventory();
 for(let i=0;i<32;i++)assert.ok(!Object.hasOwn(FOOT_WEAPONS,inventory.draw()));
});
function projectiles() {
 const items=Object.create(KartItems.prototype), hits=[],sounds=[];
 Object.assign(items,{inventory:new KartItemInventory(),root:new THREE.Group(),projectiles:[],weaponPower:1,previous:new THREE.Vector3(),next:new THREE.Vector3(),target:new THREE.Vector3(),
  projectileGeometry:new THREE.SphereGeometry(.1,4,3),projectileMaterials:{shrapnel:new THREE.MeshBasicMaterial()},whiteMaterial:new THREE.MeshBasicMaterial(),
  rocketBody:new THREE.CylinderGeometry(.1,.1,.5,4),rocketNose:new THREE.ConeGeometry(.1,.2,4),rocketFin:new THREE.BoxGeometry(.1,.1,.1),rocketMetal:new THREE.MeshBasicMaterial(),rocketAccent:new THREE.MeshBasicMaterial(),rocketHot:new THREE.MeshBasicMaterial(),
  effects:{createProjectile:()=>new THREE.Group(),trail(){},impact(){}},burst(){},particle(){},blast(){},footShotClear:()=>true,
  onTargetHit:(...args)=>hits.push(args),onSound:event=>sounds.push(event),onBlast:()=>{},onRivalHit:()=>{}});
 return {items,hits,sounds,dispose(){for(const value of Object.values(items)){if(value?.dispose)value.dispose();}Object.values(items.projectileMaterials).forEach(m=>m.dispose());}};
}
test('real projectile volleys damage each target once and preserve the weapon identity for force, damage and sound', () => {
 for(const type of Object.keys(FOOT_WEAPONS)) {
  const rig=projectiles(),{items,hits,sounds}=rig;
  const target={kind:'fbi',holder:{position:new THREE.Vector3(0,0,-6)},hitHeight:1.3,hitRadius:.7};
  assert.equal(items.fire(new THREE.Vector3(),0,0,{origin:new THREE.Vector3(0,1.4,0),direction:new THREE.Vector3(0,0,-1),personalWeapon:type,onFoot:true}),true);
  assert.equal(items.projectiles.length,type==='rocketLauncher'?1:7);
  assert.equal(items.fire(new THREE.Vector3(),0,0,{personalWeapon:type}),false,'cooldown prevents a second volley');
  assert.equal(items.inventory.arsenal.length,0,'personal shots never consume kart rounds');
  for(let i=0;i<170;i++)items.updateProjectiles(.02,[target]);
  assert.equal(hits.length,1,type);assert.equal(hits[0][1],type);assert.ok(hits[0][3].direction.length()>.9);
  assert.equal(sounds[0],type);assert.equal(items.projectiles.length,0);rig.dispose();
 }
});
test('personal shots respect cover and emit one flame burst over time',()=>{
 const rig=projectiles(),{items,hits}=rig;
 items.footShotClear=()=>false;
 items.fire(new THREE.Vector3(),0,0,{origin:new THREE.Vector3(0,1.4,0),direction:new THREE.Vector3(0,0,-1),personalWeapon:'flamethrower'});
 assert.equal(items.projectiles.filter(s=>s.mesh.visible).length,1);
 for(let i=0;i<50;i++)items.updateProjectiles(.02,[{holder:{position:new THREE.Vector3(0,0,-6)},hitHeight:1.3}]);
 assert.equal(hits.length,0);assert.equal(items.projectiles.length,0);rig.dispose();
});
test('heavy weapons remove multiple hit points without multiple hits from one attack token',()=>{
 const fbi={phase:'advance',health:6,hits:new Set()};
 assert.equal(damageFbi(fbi,'shotgun','a'),true);assert.equal(fbi.health,4);
 assert.equal(damageFbi(fbi,'shotgun','a'),false);assert.equal(fbi.health,4);
 damageFbi(fbi,'rocketLauncher','b');assert.equal(fbi.phase,'down');
 const wolf={phase:'chase',health:3,hits:new Set()};damageWerewolf(wolf,'a',2);assert.equal(wolf.health,1);
 damageWerewolf(wolf,'b',4);assert.equal(wolf.health,0);
 const shark={phase:'attack',health:8,hits:new Set()};damageWhiteShark(shark,'rocketLauncher','a');assert.equal(shark.health,4);
});
test('heavy impacts arc upward, travel farther and always finish at ground level',()=>{
 for(const type of Object.keys(FOOT_WEAPONS)) {
  const config=FOOT_WEAPONS[type],peak=weaponFlight(type,config.lift/12),end=weaponFlight(type,config.flight);
  assert.ok(peak.y>1.5);assert.ok(config.impulse>7);assert.ok(end.gone);assert.equal(end.y,.06);
 }
 assert.equal(weaponFlight(null,1),null);
});
