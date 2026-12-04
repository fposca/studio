import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { NeonBloomCityHazards, CITY_FIRE_STATIONS } from './NeonBloomCityHazards.js';

test('Obelisk hazards warn, attack once, can be shot, and reset on replay',()=>{
  const scene=new THREE.Scene(),damage=[],defeats=[];
  const hazards=new NeonBloomCityHazards(scene,{
    onDamage:(kind)=>damage.push(kind),onDefeat:(kind)=>defeats.push(kind)
  });
  try{
    assert.equal(hazards.fires.length,CITY_FIRE_STATIONS.length);
    hazards.setActive(true);
    const player=new THREE.Vector3(20,0,49);
    for(const bird of hazards.birds)bird.cooldown=100;
    hazards.update(1.6,player,player);
    assert.equal(hazards.tires[0].phase,'warning');
    hazards.update(1.2,player,player);
    assert.equal(hazards.tires[0].phase,'flying');
    for(let i=0;i<30;i++)hazards.update(.1,player,player);
    assert.deepEqual(damage,['tire']);
    hazards.reset();
    const tire=hazards.tires[0];tire.phase='flying';tire.body.position.set(20,2.15,49);tire.body.visible=true;
    const shot={x:20,z:49,prevX:19.5,prevZ:49,radius:.4,damage:5,mesh:{position:{y:1.35}},hit:new Set()};
    assert.equal(hazards.hitProjectile(shot),true);
    assert.equal(tire.body.visible,false);
    assert.deepEqual(defeats,['tire']);
    hazards.reset();
    assert.equal(tire.phase,'idle');
    assert.equal(tire.health,3);
    assert.equal(hazards.birds.every(bird=>bird.phase==='patrol'),true);
    for(const wheel of hazards.tires)wheel.cooldown=100;
    const birdPlayer=new THREE.Vector3(16,0,62),bird=hazards.birds[0];bird.cooldown=0;
    hazards.update(.02,birdPlayer,birdPlayer);
    assert.equal(bird.phase,'warning');
    hazards.update(1.2,birdPlayer,birdPlayer);
    assert.equal(bird.phase,'dive');
    for(let i=0;i<12;i++)hazards.update(.1,birdPlayer,birdPlayer);
    assert.deepEqual(damage,['tire','bird']);
    const target=hazards.birds[1];target.phase='dive';target.holder.position.set(20,1.25,62);
    const birdShot={x:20,z:62,prevX:19.5,prevZ:62,radius:.17,damage:1,mesh:{position:{y:1.28}},hit:new Set()};
    assert.equal(hazards.hitProjectile(birdShot),true);
    assert.deepEqual(defeats,['tire','bird']);
  }finally{hazards.dispose();}
});



test('moving targets, dodges, pause, repeat attacks and fire resources stay consistent',()=>{
  const scene=new THREE.Scene(),hits=[],hazards=new NeonBloomCityHazards(scene,{onDamage:kind=>hits.push(kind)});
  const player=new THREE.Vector3(20,0,60),previous=player.clone();hazards.setActive(true);
  const tick=(seconds,driving=false)=>{for(let t=0;t<seconds;t+=.05)hazards.update(.05,player,previous,driving);};
  try{
    for(const bird of hazards.birds)bird.cooldown=999;
    for(const tire of hazards.tires.slice(1))tire.cooldown=999;
    tick(1.6);assert.equal(hazards.tires[0].phase,'warning');
    previous.copy(player);player.z=59;hazards.update(.1,player,previous);
    assert.ok(hazards.tires[0].aimZ<59,'Warning leads the moving target');previous.copy(player);
    tick(1.1);const tire=hazards.tires[0];assert.equal(tire.phase,'flying');
    const before={time:hazards.time,fire:hazards.fireArt.time.value,tire:tire.body.position.toArray(),bird:hazards.birds[0].holder.position.toArray()};
    hazards.update(0,player,previous);
    assert.deepEqual({time:hazards.time,fire:hazards.fireArt.time.value,tire:tire.body.position.toArray(),bird:hazards.birds[0].holder.position.toArray()},before);
    player.z=69;previous.copy(player);tick(2.1);assert.equal(hits.length,0,'Committed attack can be dodged');
    tire.health=-1;tire.phase='idle';tire.cooldown=0;player.z=49;previous.copy(player);
    tick(1.3);assert.equal(tire.health,3,'New tire has full health');
    tick(1.8);assert.deepEqual(hits,['tire']);
    hazards.reset();for(const bird of hazards.birds)bird.cooldown=999;
    for(const wheel of hazards.tires)wheel.cooldown=999;
    tire.phase='flying';tire.elapsed=.925;tire.aimZ=49;tire.body.position.set(19.91,2.94,49);
    previous.set(20,0,42);player.set(20,0,56);hazards.update(.05,player,previous,true);
    assert.deepEqual(hits,['tire','tire'],'A fast vehicle crossing between frames is hit');
    const art=hazards.fireArt,arrays=art.layers.map(mesh=>mesh.geometry.attributes.origin.array);
    previous.copy(player);tick(12,true);
    assert.ok(art.layers.every((mesh,i)=>mesh.geometry.attributes.origin.array===arrays[i]));
    assert.equal(art.layers.length,4);assert.equal(art.lights.length,2);
    assert.ok(art.lights.some(light=>light.intensity>0));
    const frozen=hazards.time;hazards.setActive(false);tick(1);assert.equal(hazards.time,frozen);
    hazards.birds[0].holder.rotation.z=2;hazards.reset();
    assert.equal(hazards.birds[0].holder.rotation.z,0);assert.equal(art.time.value,0);
    assert.equal(art.lights.every(light=>light.intensity===0),true);
  }finally{hazards.dispose();assert.equal(scene.children.length,0);}
});


test('pigeons can be aimed at and shot in every living phase with true height and one reward',()=>{
  const defeated=[],h=new NeonBloomCityHazards(new THREE.Scene(),{onDefeat:kind=>defeated.push(kind)});h.setActive(true);
  try{
    for(const phase of ['patrol','warning','dive','retreat']){
      h.reset();for(const bird of h.birds)bird.phase='gone';const bird=h.birds[0];bird.phase=phase;bird.holder.position.set(20,8,52);
      const origin=new THREE.Vector3(20,1.3,60),ray=new THREE.Ray(origin,bird.holder.position.clone().sub(origin).normalize());
      assert.deepEqual(h.aimBird(ray,origin,18)?.toArray(),[20,8,52]);assert.equal(h.aimBird(ray,origin,3),null);
      const shot={prevX:20,prevZ:53,x:20,z:51,prevY:1.3,y:1.3,radius:.17,damage:1,dx:0,dz:-1,mesh:{position:{y:1.3}},hit:new Set()};
      assert.equal(h.hitProjectile(shot),false,'Ground-height shot must miss an airborne bird');
      shot.prevY=7;shot.y=9;assert.equal(h.hitProjectile(shot),true);assert.equal(bird.phase,'down');
      assert.equal(h.feathers.mesh.geometry.instanceCount,16);assert.equal(h.hitProjectile(shot),false);
      assert.equal(h.aimBird(ray,origin,18),null);const y=bird.holder.position.y;
      h.update(0,origin);assert.equal(bird.holder.position.y,y);h.update(.4,origin);assert.ok(bird.holder.position.y<y);
    }
    assert.equal(defeated.length,4);
    h.reset();for(const bird of h.birds)bird.phase='gone';const bird=h.birds[0];bird.phase='patrol';bird.holder.position.set(20,8,52);
    h.hitArea(new THREE.Vector3(20,1,52),3,5);assert.equal(bird.phase,'patrol');
    h.hitArea(new THREE.Vector3(20,7,52),3,5);assert.equal(bird.phase,'down');
    bird.phase='dive';bird.holder.position.set(20,1.3,58);
    h.hitCone(new THREE.Vector3(20,1.3,60),new THREE.Vector3(0,0,-1),2.5,.68,1.5);assert.equal(bird.phase,'down');
    assert.equal(defeated.length,6);h.setActive(false);bird.phase='patrol';
    h.hitArea(new THREE.Vector3(20,1.3,58),5,5);assert.equal(bird.phase,'patrol');
  }finally{h.dispose();}
});
