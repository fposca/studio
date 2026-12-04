import * as THREE from 'three';
import {segmentSphereHit} from './kartItemRules.js';
import {bombFlight} from './kartCrowdRules.js';

export class KartSnowBombs {
  constructor(scene,effects,{onHit,onSound}){
    this.effects=effects;this.onHit=onHit;this.onSound=onSound;
    this.root=new THREE.Group();this.root.name='Muñecos de nieve / bolas arrojadas';scene.add(this.root);
    this.bombs=[];this.charges=new Map();this.explosions=[];
    this.previous=new THREE.Vector3();this.next=new THREE.Vector3();
    this.geometry=new THREE.IcosahedronGeometry(.42,2);
    const p=this.geometry.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+.05*Math.sin(x*32+y*23+z*17)*Math.sin(x*19-z*33);p.setXYZ(i,x*n,y*n,z*n);}
    this.geometry.computeVertexNormals();
    this.material=new THREE.MeshStandardMaterial({color:0xf2faff,roughness:.91,flatShading:true});
    this.ringGeometry=new THREE.RingGeometry(2.25,2.55,40);
    this.markerMaterial=new THREE.MeshBasicMaterial({color:0x91e9ff,transparent:true,opacity:.68,side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
  }
  origin(actor,target){
    const point=actor.holder.position.clone(),direction=target.clone().sub(point);direction.y=0;direction.normalize();
    actor.holder.updateMatrixWorld(true);
    if(actor.throwHand)actor.throwHand.getWorldPosition(point);else point.y+=1.5;
    return point.addScaledVector(direction,.24);
  }
  charge(actor,target){
    let ball=this.charges.get(actor);
    if(!ball){ball=new THREE.Mesh(this.geometry,this.material);this.root.add(ball);this.charges.set(actor,ball);}
    ball.position.copy(this.origin(actor,target));ball.scale.setScalar(.6+Math.min(1,actor.attack.elapsed/.95)*.4);
  }
  cancelCharge(actor){const ball=this.charges.get(actor);if(ball){ball.removeFromParent();this.charges.delete(actor);}}
  launch(actor,player,heading,speed){
    this.cancelCharge(actor);if(this.bombs.length>=6)return false;
    const start=this.origin(actor,player),target=player.clone();target.y=.12;
    target.x-=Math.sin(heading)*Math.max(0,speed)*.3;target.z-=Math.cos(heading)*Math.max(0,speed)*.3;
    const flight=bombFlight(start,target),mesh=new THREE.Mesh(this.geometry,this.material);mesh.position.copy(start);this.root.add(mesh);
    const marker=new THREE.Mesh(this.ringGeometry,this.markerMaterial);marker.rotation.x=-Math.PI/2;marker.position.copy(target);marker.position.y=.086;this.root.add(marker);
    this.bombs.push({mesh,marker,start,target,direction:target.clone().sub(start).normalize(),flight,age:0,type:'snow'});
    this.onSound('snowThrow',start);return true;
  }
  explode(bomb,player,direct){
    this.effects.impact(bomb.mesh.position,'snow');this.onSound('snowImpact',bomb.mesh.position);
    const wave=new THREE.Mesh(this.ringGeometry,this.markerMaterial.clone());wave.rotation.x=-Math.PI/2;
    wave.position.copy(bomb.mesh.position);wave.position.y=.09;this.root.add(wave);this.explosions.push({mesh:wave,life:.42});
    const distance=Math.hypot(player.x-bomb.mesh.position.x,player.z-bomb.mesh.position.z);
    if(direct||(distance<2.65&&player.y<1.25))this.onHit(bomb.mesh.position);
    bomb.mesh.removeFromParent();bomb.marker.removeFromParent();
  }
  update(dt,playerFrom,playerTo){
    if(dt<=0)return;
    for(let i=this.bombs.length-1;i>=0;i--){
      const bomb=this.bombs[i];this.previous.copy(bomb.mesh.position);
      bomb.age=Math.min(bomb.flight.duration,bomb.age+dt);const t=bomb.age,f=bomb.flight;
      this.next.set(bomb.start.x+f.vx*t,bomb.start.y+f.vy*t-6*t*t,bomb.start.z+f.vz*t);
      const from={x:this.previous.x-playerFrom.x,y:this.previous.y-playerFrom.y-.95,z:this.previous.z-playerFrom.z};
      const to={x:this.next.x-playerTo.x,y:this.next.y-playerTo.y-.95,z:this.next.z-playerTo.z};
      const hit=segmentSphereHit(from,to,{x:0,y:0,z:0},1.35);
      bomb.mesh.position.copy(this.previous).lerp(this.next,hit??1);bomb.mesh.rotation.y+=dt*9;
      this.effects.trail(bomb,this.previous,dt);bomb.marker.scale.setScalar(.85+.15*Math.sin(bomb.age*18));
      if(hit!==null||bomb.age>=f.duration){this.explode(bomb,playerTo,hit!==null);this.bombs.splice(i,1);}
    }
    for(let i=this.explosions.length-1;i>=0;i--){const wave=this.explosions[i];wave.life-=dt;wave.mesh.scale.setScalar(1.4-wave.life*2);wave.mesh.material.opacity=Math.max(0,wave.life);
      if(wave.life<=0){wave.mesh.removeFromParent();wave.mesh.material.dispose();this.explosions.splice(i,1);}}
  }
  reset(){for(const b of this.bombs){b.mesh.removeFromParent();b.marker.removeFromParent();}this.bombs=[];for(const actor of [...this.charges.keys()])this.cancelCharge(actor);for(const wave of this.explosions){wave.mesh.removeFromParent();wave.mesh.material.dispose();}this.explosions=[];}
  dispose(){this.reset();this.geometry.dispose();this.ringGeometry.dispose();this.material.dispose();this.markerMaterial.dispose();this.root.removeFromParent();}
}
