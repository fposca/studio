import * as THREE from 'three';
import { segmentSphereHit } from './kartItemRules.js';
import { canDrive } from './track.js';
export class KartWitchSpells {
  constructor(scene,items,{onHit,onSound}){
    this.root=new THREE.Group();this.root.name='Brujas / magia verde';scene.add(this.root);
    this.items=items;this.onHit=onHit;this.onSound=onSound;this.shots=[];this.charges=new Map();this.time={value:0};
    this.geometry=new THREE.IcosahedronGeometry(.34,2);this.ringGeometry=new THREE.TorusGeometry(.48,.018,5,32);
    this.material=new THREE.ShaderMaterial({uniforms:{time:this.time},transparent:true,depthWrite:false,
      vertexShader:`varying vec3 vP;varying vec3 vN;varying vec3 vView;void main(){vP=position;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vView=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`uniform float time;varying vec3 vP;varying vec3 vN;varying vec3 vView;void main(){float n=sin(vP.x*32.+time*8.)*sin(vP.y*27.-time*11.)*sin(vP.z*21.+time*6.);float facing=abs(dot(normalize(vN),normalize(vView)));vec3 c=mix(vec3(.015,.5,.02),vec3(.65,1.,.2),smoothstep(-.7,.7,n)*facing);gl_FragColor=vec4(c*1.5,.92);#include <colorspace_fragment>
}`.replace(';#include',';\n#include')});
    this.ringMaterial=new THREE.MeshBasicMaterial({color:0x9bff32,transparent:true,opacity:.72,depthWrite:false,toneMapped:false});
    this.previous=new THREE.Vector3();this.next=new THREE.Vector3();
  }
  orb(){const g=new THREE.Group();g.add(new THREE.Mesh(this.geometry,this.material));for(let i=0;i<2;i++){const r=new THREE.Mesh(this.ringGeometry,this.ringMaterial);r.rotation.set(i*.8,.6+i,0);g.add(r);}return g;}
  origin(actor,target){const p=actor.holder.position.clone();actor.holder.updateMatrixWorld(true);if(actor.throwHand)actor.throwHand.getWorldPosition(p);else p.y+=1.5;return p.addScaledVector(target.clone().sub(p).normalize(),.3);}
  charge(actor,target){let orb=this.charges.get(actor);if(!orb){orb=this.orb();this.root.add(orb);this.charges.set(actor,orb);this.onSound('witchCharge',actor.holder.position);}orb.position.copy(this.origin(actor,target));orb.scale.setScalar(.4+Math.min(1,actor.attack.elapsed/1.12)*.7);orb.rotation.y=this.time.value*3;}
  cancelCharge(actor){this.charges.get(actor)?.removeFromParent();this.charges.delete(actor);}
  launch(actor,player,heading,speed){
    this.cancelCharge(actor);if(this.shots.length>=8)return;
    const start=this.origin(actor,player),target=player.clone();target.y+=.95;
    target.x-=Math.sin(heading)*Math.max(0,speed)*.22;target.z-=Math.cos(heading)*Math.max(0,speed)*.22;
    const direction=target.sub(start).normalize(),mesh=this.orb();mesh.position.copy(start);this.root.add(mesh);
    this.shots.push({mesh,direction,age:0});this.onSound('witchCast',start);
  }
  update(dt,from,to){
    if(dt<=0)return;this.time.value+=dt;
    for(let i=this.shots.length-1;i>=0;i--){
      const s=this.shots[i];s.age+=dt;this.previous.copy(s.mesh.position);this.next.copy(this.previous).addScaledVector(s.direction,34*dt);
      const a=this.previous.clone().sub(from),b=this.next.clone().sub(to);a.y-=1;b.y-=1;
      const targetHit=segmentSphereHit(a,b,{x:0,y:0,z:0},1.12);let wallT=Infinity;
      for(let j=1,n=Math.max(1,Math.ceil(this.previous.distanceTo(this.next)/.4));j<=n;j++){const p=this.previous.clone().lerp(this.next,j/n);if(!canDrive(p.x,p.z,.1)){wallT=j/n;break;}}
      const hit=targetHit!==null&&targetHit<wallT?targetHit:null;s.mesh.position.copy(this.previous).lerp(this.next,Math.min(hit??1,wallT));s.mesh.rotation.y+=dt*5;
      for(let k=0;k<3;k++)this.items.particle(this.previous.clone().lerp(s.mesh.position,k/3),k%2?0xb2ff45:0x39df50,.28,.07,1.4);
      if(hit!==null){this.items.burst(s.mesh.position,0x80ff28,24,4);this.onHit();}
      if(hit!==null||s.age>2.4||wallT!==Infinity){s.mesh.removeFromParent();this.shots.splice(i,1);}
    }
  }
  reset(){for(const s of this.shots)s.mesh.removeFromParent();this.shots=[];for(const a of [...this.charges.keys()])this.cancelCharge(a);this.time.value=0;}
  dispose(){this.reset();this.root.removeFromParent();this.geometry.dispose();this.ringGeometry.dispose();this.material.dispose();this.ringMaterial.dispose();}
}
