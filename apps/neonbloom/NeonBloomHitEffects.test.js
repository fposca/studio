import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { NeonBloomHitEffects } from './NeonBloomHitEffects.js';

test('wheel collisions have stronger defined trails, pooled dust and rubber; pause/reset/dispose are safe',()=>{
  const scene=new THREE.Scene(),fx=new NeonBloomHitEffects(scene,()=>0),point=new THREE.Vector3(0,1.2,0),normal={x:1,z:0};
  try{
    fx.hit(point,normal,1,false);const base=fx.sparks.filter(p=>p.life>0).map(p=>p.width);
    assert.equal(fx.wheelDebris.chips.visible,false);fx.reset();fx.hit(point,normal,1,false,'tire');fx.update(.06);
    const heavy=fx.sparks.filter(p=>p.life>0);
    assert.ok(heavy.length>base.length);assert.ok(heavy[0].width>base[0]);assert.ok(heavy[0].trail>1);
    assert.equal(fx.wheelDebris.chips.count,12);assert.equal(fx.wheelDebris.dust.geometry.instanceCount,6);
    const meshes=[fx.trails,fx.glints,fx.wheelDebris.chips,fx.wheelDebris.dust],geometry=meshes.map(m=>m.geometry);
    const before=JSON.stringify([fx.sparks,fx.wheelDebris.bits,fx.wheelDebris.puffs]);fx.update(0);
    assert.equal(JSON.stringify([fx.sparks,fx.wheelDebris.bits,fx.wheelDebris.puffs]),before);
    for(let i=0;i<20;i++){fx.hit(point,normal,1,i%2===0,'tire');fx.update(.05);}
    assert.ok(meshes.every((m,i)=>m.geometry===geometry[i]));fx.update(2);
    assert.ok(meshes.every(m=>!m.visible));fx.hit(point,normal,1,false,'tire');fx.reset();assert.ok(meshes.every(m=>!m.visible));
  }finally{fx.dispose();assert.equal(scene.children.length,0);}
});
