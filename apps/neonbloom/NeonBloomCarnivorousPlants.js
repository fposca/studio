import * as THREE from 'three';
import { createUnderwaterCreatureModels } from '../neonkart/UnderwaterCreatureModels.js';
import { projectileHits } from './NeonBloomRules.js';

export const CEMETERY_PLANTS = Object.freeze([
  {x:-132,z:3,yaw:.3}, {x:-117,z:-14,yaw:-.7},
  {x:-130,z:-29,yaw:.6}, {x:-120,z:-47,yaw:-.9}, {x:-133,z:-58,yaw:.7},
  {x:-130,z:-70,yaw:.5}, {x:-117,z:-83,yaw:-.6}, {x:-129,z:-96,yaw:.4},
]);
export const CEMETERY_PLANT_HP = 9;
const WINDUP = 2.2;
const REACH = 5.1;
const DETECTION = 6.6;
const clamp = THREE.MathUtils.clamp;

export class NeonBloomCarnivorousPlants {
  constructor(scene, {onAttack, onHit, onDefeat} = {}) {
    this.onAttack=onAttack;this.onHit=onHit;this.onDefeat=onDefeat;
    this.root=new THREE.Group();this.root.name='NeonBloom / plantas carnivoras de Recoleta';scene.add(this.root);
    this.geometries=new Set();this.materials=new Set();this.textures=new Set();
    const geo=g=>(this.geometries.add(g),g),mat=m=>(this.materials.add(m),m);
    const models=createUnderwaterCreatureModels({geo,mat,textures:this.textures});
    const warningGeometry=geo(new THREE.RingGeometry(.92,1.15,32).rotateX(-Math.PI/2));
    const warningMaterial=mat(new THREE.MeshBasicMaterial({color:0xf6a55c,transparent:true,opacity:.82,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
    const soilGeometry=geo(new THREE.CircleGeometry(1.06,24).rotateX(-Math.PI/2));
    const soilMaterial=mat(new THREE.MeshStandardMaterial({color:0x243a2b,roughness:1}));
    this.plants=CEMETERY_PLANTS.map((spot,index)=>{
      const visual=models.plant();visual.root.name='Recoleta / planta carnivora '+(index+1);
      visual.root.position.set(spot.x,-.16,spot.z);visual.root.rotation.y=spot.yaw;visual.root.scale.setScalar(.82);
      this.root.add(visual.root);
      const soil=new THREE.Mesh(soilGeometry,soilMaterial);soil.position.set(spot.x,-.068,spot.z);soil.scale.setScalar(.88+(index%3)*.07);this.root.add(soil);
      const warning=new THREE.Mesh(warningGeometry,warningMaterial);warning.visible=false;warning.position.set(spot.x,.025,spot.z);this.root.add(warning);
      return {...visual,warning,soil,x:spot.x,z:spot.z,index,hp:CEMETERY_PLANT_HP,cooldown:index*.5,
        charge:0,bitten:false,deathTime:0,reach:new THREE.Vector3(),goal:new THREE.Vector3(),localReach:new THREE.Vector3(),headPosition:new THREE.Vector3()};
    });
    this.active=false;this.time=0;this.reset();this.setActive(false);
  }
  setActive(value){this.active=value;this.root.visible=value;}
  reset(){
    this.time=0;
    for(const p of this.plants){
      p.hp=CEMETERY_PLANT_HP;p.cooldown=1.2+p.index*.36;p.charge=0;p.bitten=false;p.deathTime=0;
      p.reach.set(0,0,0);p.goal.set(0,0,0);p.localReach.set(0,0,0);
      p.root.visible=p.soil.visible=true;p.root.rotation.set(0,CEMETERY_PLANTS[p.index].yaw,0);
      p.root.position.set(p.x,-.16,p.z);p.warning.visible=false;
      p.animate(0,0,p.localReach);p.root.updateMatrixWorld(true);p.head.getWorldPosition(p.headPosition);
    }
  }
  hit(plant,damage,point=null){
    if(!this.active||!plant||plant.hp<=0||damage<=0)return false;
    plant.hp=Math.max(0,plant.hp-damage);
    const at=point||{x:plant.headPosition.x,y:plant.headPosition.y,z:plant.headPosition.z};
    this.onHit?.(at,damage);
    if(plant.hp===0){
      plant.charge=0;plant.warning.visible=false;plant.cooldown=Infinity;plant.deathTime=0;
      this.onDefeat?.(at,plant);
    }
    return true;
  }
  hitProjectile(projectile){
    if(!this.active)return false;
    for(const p of this.plants){
      if(p.hp<=0||projectile.hit?.has(p))continue;
      if(!projectileHits({x:p.x,z:p.z,radius:.92,minY:0,maxY:2.25},projectile))continue;
      projectile.hit?.add(p);
      this.hit(p,projectile.damage,{x:projectile.x,y:projectile.mesh?.position?.y??1.4,z:projectile.z});
      return true;
    }
    return false;
  }
  hitCone(point,direction,range,cosine,damage){
    if(!this.active||damage<=0)return;
    for(const p of this.plants){
      if(p.hp<=0)continue;
      const dx=p.x-point.x,dz=p.z-point.z,d=Math.hypot(dx,dz);
      if(d<range+.85&&(dx*direction.x+dz*direction.z)/Math.max(.01,d)>cosine)this.hit(p,damage);
    }
  }
  hitArea(point,radius,damage){
    if(!this.active||damage<=0)return;
    for(const p of this.plants){
      if(p.hp<=0)continue;
      const d=Math.hypot(p.x-point.x,p.z-point.z);
      if(d<radius+1)this.hit(p,damage*(1-d/Math.max(1,radius+1)*.35));
    }
  }
  update(dt,player){
    if(!this.active||dt<=0)return;
    this.time+=dt;
    for(const p of this.plants){
      if(p.hp<=0){
        p.deathTime+=dt;p.root.rotation.z=Math.min(1.25,p.deathTime*2.1);
        p.root.position.y=-.16-Math.min(2,p.deathTime)*.64;
        if(p.deathTime>2.2)p.root.visible=false;
        continue;
      }
      p.cooldown=Math.max(0,p.cooldown-dt);
      const distance=player?Math.hypot(player.x-p.x,player.z-p.z):Infinity;
      if(p.charge<=0&&p.cooldown<=0&&distance<DETECTION){p.charge=WINDUP;p.bitten=false;}
      if(p.charge>0){p.charge=Math.max(0,p.charge-dt);if(p.charge===0)p.cooldown=2.7;}
      const elapsed=WINDUP-p.charge;
      p.goal.set(0,0,0);
      if(p.charge>0&&elapsed<1.5&&player){
        p.goal.set(player.x-p.x,0,player.z-p.z).clampLength(0,REACH);
        p.goal.multiplyScalar(THREE.MathUtils.smoothstep(elapsed,0,.38));
      }
      p.reach.lerp(p.goal,1-Math.exp(-dt*(p.charge>0?10:5)));
      const yaw=p.root.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw),scale=p.root.scale.x;
      p.localReach.set((c*p.reach.x-s*p.reach.z)/scale,0,(s*p.reach.x+c*p.reach.z)/scale);
      p.animate(this.time+p.index,p.charge,p.localReach);
      p.root.updateMatrixWorld(true);p.head.getWorldPosition(p.headPosition);
      p.warning.visible=p.charge>0&&elapsed<.68;
      if(p.warning.visible){
        p.warning.position.set(p.x+p.reach.x,.03,p.z+p.reach.z);
        p.warning.scale.setScalar(1+Math.sin(this.time*14)*.08);
      }
      if(!p.bitten&&p.charge>0&&elapsed>=.65&&elapsed<1.05&&player&&
        Math.hypot(player.x-p.headPosition.x,player.z-p.headPosition.z)<1.35){
        p.bitten=true;this.onAttack?.(p.headPosition.clone());
      }
    }
  }
  dispose(){
    this.root.removeFromParent();
    for(const g of this.geometries)g.dispose();
    for(const m of this.materials)m.dispose();
    for(const t of this.textures)t.dispose();
  }
}