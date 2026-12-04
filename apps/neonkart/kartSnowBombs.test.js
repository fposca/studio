import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {KartSnowBombs} from './KartSnowBombs.js';

test('snowman throws one visible snowball that freezes on a direct hit',()=>{
  const scene=new THREE.Scene(),events=[],hits=[];
  const bombs=new KartSnowBombs(scene,{trail(){},impact(position,type){events.push(type);}},
    {onHit:position=>hits.push(position.clone()),onSound:name=>events.push(name)});
  const actor={holder:new THREE.Group(),attack:{elapsed:.8}};
  actor.holder.position.set(0,0,0);scene.add(actor.holder);
  const player=new THREE.Vector3(0,0,-13);
  bombs.charge(actor,player);
  assert.equal(bombs.charges.size,1);
  assert.equal(bombs.launch(actor,player,0,0),true);
  assert.equal(bombs.charges.size,0);
  assert.equal(bombs.bombs.length,1);
  assert.equal(bombs.bombs[0].type,'snow');
  bombs.update(bombs.bombs[0].flight.duration,player,player);
  assert.equal(bombs.bombs.length,0);
  assert.equal(hits.length,1);
  assert.ok(events.includes('snowThrow'));
  assert.ok(events.includes('snowImpact'));
  assert.ok(events.includes('snow'));
  bombs.reset();assert.equal(bombs.explosions.length,0);
  bombs.dispose();assert.equal(bombs.root.parent,null);
});
