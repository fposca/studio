import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOOM_SAVE_KEY, NeonBloomEconomy } from './NeonBloomEconomy.js';
import { bloomCoinPositions } from './NeonBloomCoins.js';
import { AREAS } from './NeonBloomLayout.js';

function memoryStorage(){
  const values=new Map();
  return {getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
}

test('coin balance persists, while permanent upgrades belong to the selected NeonBoy',()=>{
  const storage=memoryStorage(),wallet=new NeonBloomEconomy(storage);
  wallet.collect(60);
  assert.equal(wallet.purchase('shotgunPower','fast').ok,true);
  assert.equal(wallet.snapshot('fast').upgrades.shotgunPower,true);
  assert.equal(wallet.snapshot('original').upgrades.shotgunPower,undefined);
  assert.equal(wallet.balance,22);
  assert.equal(new NeonBloomEconomy(storage).snapshot('fast').balance,22);
  assert.ok(storage.getItem(BLOOM_SAVE_KEY));
});

test('purchases cannot overspend or charge for unavailable supplies',()=>{
  const wallet=new NeonBloomEconomy(memoryStorage());
  wallet.collect(38);
  assert.equal(wallet.purchase('shotgunPower','original').ok,true);
  assert.equal(wallet.purchase('shotgunPower','original').ok,false);
  assert.equal(wallet.purchase('shotgunAmmo','original').ok,false);
  assert.equal(wallet.purchase('medkit','original',{hp:100}).ok,false);
  assert.equal(wallet.balance,0);
  wallet.collect(15);
  assert.equal(wallet.purchase('medkit','original',{hp:100}).ok,false);
  assert.equal(wallet.balance,15);
});

test('every stage has reachable trails inside its playable areas',()=>{
  const stageAreas=[['dining','arcade'],['depot'],['graveEntrance','graveRows','graveCrypt'],['cityNorth','cityObelisk','cityDrive1','cityDrive2','cityDrive3','cityDrive4']];
  stageAreas.forEach((zones,stage)=>{
    const coins=bloomCoinPositions(stage);
    assert.ok(coins.length>=15,`stage ${stage} has coin trails`);
    assert.ok(coins.every(coin=>zones.some(zone=>{
      const area=AREAS[zone];return coin.x>=area.x1&&coin.x<=area.x2&&coin.z>=area.z1&&coin.z<=area.z2;
    })),`stage ${stage} coins stay on playable ground`);
  });
});

test('new weapons, heavy armor and extra life persist per character',()=>{
  const storage=memoryStorage(),wallet=new NeonBloomEconomy(storage);
  wallet.collect(250);
  assert.equal(wallet.purchase('grenade','zombie').ok,true);
  assert.equal(wallet.purchase('armorHeavy','zombie').ok,true);
  assert.equal(wallet.purchase('extraLife','zombie').ok,true);
  assert.equal(wallet.purchase('grenade','zombie').ok,false);
  assert.equal(wallet.purchase('grenadeAmmo','zombie',{hp:80,maxHp:125}).ok,true);
  assert.equal(wallet.purchase('fuel','zombie',{hp:80,maxHp:125}).ok,false);
  const saved=new NeonBloomEconomy(storage);
  assert.equal(saved.snapshot('zombie').upgrades.grenade,true);
  assert.equal(saved.snapshot('zombie').upgrades.extraLife,true);
  assert.equal(saved.snapshot('original').upgrades.grenade,undefined);
  assert.equal(saved.balance,250-24-52-46-11);
});
