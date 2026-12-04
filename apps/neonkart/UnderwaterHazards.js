import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { createUnderwaterCreatureModels } from './UnderwaterCreatureModels.js';

export const UNDERWATER_FISH_COUNT = 12;
export const PLANT_REACH = 5.8;
export const FISH_WINDUP_TIME = .9;
export const FISH_ATTACK_TIME = 1.55;
export const MAX_ATTACKING_FISH = 2;
const FISH_DASH_SPEED = 28;

export function underwaterTarget(actors, point, radius) {
  let best = null, distance = radius * radius;
  for (const actor of actors) {
    const p = actor.to;
    if (!p) continue;
    const d = (p.x-point.x)**2 + (p.z-point.z)**2;
    if (d < distance) { distance = d; best = actor; }
  }
  return best;
}

// Relative swept contact catches a fast kart and a lunging mouth even when
// neither finishes the frame inside the other's previous position.
export function underwaterContact(actor, point, radius, maxHeight = 3.5, previousPoint = point) {
  if (!actor.to) return false;
  const from=actor.from||actor.to,to=actor.to;
  const ax=from.x-previousPoint.x,az=from.z-previousPoint.z;
  const dx=(to.x-point.x)-ax,dz=(to.z-point.z)-az,length=dx*dx+dz*dz;
  const t=length>1e-8?THREE.MathUtils.clamp(-(ax*dx+az*dz)/length,0,1):0;
  const y=from.y+(to.y-from.y)*t;
  return y<=maxHeight && (ax+dx*t)**2+(az+dz*t)**2<=radius*radius;
}

export class UnderwaterHazards {
  constructor(scene,effects,{onPlayer,onRival,onSound}) {
    this.root=new THREE.Group();this.root.name='NeonKart / fauna hostil submarina';scene.add(this.root);
    this.effects=effects;this.onPlayer=onPlayer;this.onRival=onRival;this.onSound=onSound;
    this.geometries=new Set();this.materials=new Set();this.textures=new Set();
    const geo=g=>(this.geometries.add(g),g),mat=m=>(this.materials.add(m),m);
    const models=createUnderwaterCreatureModels({geo,mat,textures:this.textures});
    const warningMat=mat(new THREE.MeshBasicMaterial({color:0xf5a68b,transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide}));
    const fishWarningGeo=geo(new THREE.RingGeometry(2.2,2.65,32));fishWarningGeo.rotateX(-Math.PI/2);
    const fishWarningMat=mat(new THREE.MeshBasicMaterial({color:0xff786e,transparent:true,opacity:.72,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
    this.fish=Array.from({length:UNDERWATER_FISH_COUNT},(_,index)=>{
      const visual=models.fish(),side=index%2?1:-1,origin=sampleTrack(.07+index*.075,side*(TRACK_WIDTH/2+6)).position;
      const warning=new THREE.Mesh(fishWarningGeo,fishWarningMat);warning.visible=false;this.root.add(warning);
      this.root.add(visual.root);
      const actor={kind:'hostileFish',holder:visual.root,loaded:true,gone:false,mode:'swim',hitHeight:0,hitRadius:1.55};
      return {...visual,actor,warning,origin:origin.clone(),position:origin.clone(),previous:origin.clone(),aim:origin.clone(),dashTarget:origin.clone(),
        phase:index*.9,windup:0,attack:0,cooldown:0,hit:false,health:2,hits:new Set(),defeated:false,deathTime:0,index};
    });
    this.plants=[.18,.36,.54,.72,.91].map((progress,index)=>{
      const visual=models.plant(),at=sampleTrack(progress,index%2?-4.8:4.8);
      visual.root.position.set(at.position.x,-.25,at.position.z);visual.root.rotation.y=at.heading;this.root.add(visual.root);
      const ring=new THREE.Mesh(geo(new THREE.RingGeometry(2.3,2.55,32)),warningMat);ring.rotation.x=-Math.PI/2;ring.position.set(at.position.x,.04,at.position.z);this.root.add(ring);
      return {...visual,ring,position:at.position.clone(),charge:0,cooldown:0,index,reach:new THREE.Vector3(),goal:new THREE.Vector3(),localReach:new THREE.Vector3(),headPosition:new THREE.Vector3(),previousHead:new THREE.Vector3(),probe:new THREE.Vector3(),previousProbe:new THREE.Vector3(),damageUntil:new Map()};
    });
    this.reset();
  }
  reset(){
    this.time=0;
    for(const f of this.fish){
      f.position.copy(f.origin);f.position.y=2.4;f.previous.copy(f.position);
      f.windup=0;f.attack=0;f.cooldown=.45+(f.index%4)*.22;f.hit=false;f.health=2;f.hits.clear();f.defeated=false;f.deathTime=0;
      f.actor.gone=false;f.root.visible=true;f.warning.visible=false;
      f.root.position.copy(f.position);f.root.rotation.set(0,0,0);f.animate(0,false);
    }
    for(const p of this.plants){
      p.charge=0;p.cooldown=0;p.ring.visible=false;p.reach.set(0,0,0);p.goal.set(0,0,0);p.localReach.set(0,0,0);p.damageUntil.clear();
      p.animate(0,0,p.localReach);p.head.getWorldPosition(p.headPosition);p.previousHead.copy(p.headPosition);
    }
  }
  hitFish(actor,type,token){
    const fish=this.fish.find(value=>value.actor===actor);
    if(!fish||fish.defeated||fish.hits.has(token))return false;
    fish.hits.add(token);
    const heavy=['bazooka','rocketLauncher','orb','harpoon','mine','fire','flamethrower'].includes(type);
    fish.health=Math.max(0,fish.health-(heavy?2:1));
    fish.windup=0;fish.attack=0;fish.cooldown=fish.health?2.5:Infinity;fish.warning.visible=false;
    this.impact('fish',fish.position);
    if(!fish.health){fish.defeated=true;fish.actor.gone=true;fish.deathTime=0;}
    return true;
  }
  strike(actor,kind,position,source){return actor.id==='player'?this.onPlayer(kind,position,source):this.onRival(actor.id,kind,position,source);}
  impact(kind,position){this.effects?.impact?.(position,'water');this.onSound('iguazuImpact',position);}
  update(dt,actors){
    if(dt<=0)return;
    this.time+=dt;
    let committed=this.fish.filter(f=>!f.defeated&&(f.windup>0||f.attack>0)).length;
    for(const f of this.fish){
      if(f.defeated){
        f.deathTime+=dt;f.root.position.y-=dt*2.8;f.root.rotation.z+=dt*2.3;
        if(f.deathTime>1.2)f.root.visible=false;
        continue;
      }
      f.previous.copy(f.position);f.cooldown=Math.max(0,f.cooldown-dt);
      const target=f.windup>0?underwaterTarget(actors,f.origin,55):(!f.attack&&!f.cooldown&&committed<MAX_ATTACKING_FISH?underwaterTarget(actors,f.origin,38):null);
      if(!f.windup&&!f.attack&&target){
        f.windup=FISH_WINDUP_TIME;f.hit=false;committed++;
        this.onSound('spaceCharge',f.position);
      }
      if(f.windup>0){
        if(!target){
          f.windup=0;f.cooldown=1.2;f.warning.visible=false;committed--; 
        }else{
          f.aim.copy(target.to);
          if(target.from){
            const vx=(target.to.x-target.from.x)/dt,vz=(target.to.z-target.from.z)/dt;
            const lead=Math.min(.45,Math.hypot(f.aim.x-f.position.x,f.aim.z-f.position.z)/45);
            const limit=Math.min(1,32/Math.max(1,Math.hypot(vx,vz)));
            f.aim.x+=vx*lead*limit;f.aim.z+=vz*lead*limit;
          }
          f.warning.visible=true;f.warning.position.set(f.aim.x,.055,f.aim.z);
          f.warning.scale.setScalar(1+Math.sin(this.time*13)*.08);
          f.windup=Math.max(0,f.windup-dt);
          if(!f.windup){
            f.attack=FISH_ATTACK_TIME;f.dashTarget.copy(f.aim);
            const direction=f.dashTarget.clone().sub(f.position).setY(0).normalize();
            f.dashTarget.addScaledVector(direction,5);f.warning.visible=false;
          }
        }
      }else if(f.attack>0){
        f.attack=Math.max(0,f.attack-dt);
        const dx=f.dashTarget.x-f.position.x,dz=f.dashTarget.z-f.position.z,length=Math.max(.001,Math.hypot(dx,dz));
        const step=Math.min(length,FISH_DASH_SPEED*dt);
        f.position.x+=dx/length*step;f.position.z+=dz/length*step;
        const progress=1-f.attack/FISH_ATTACK_TIME;
        f.position.y=1.35+Math.sin(progress*Math.PI)*1.3;
        if(!f.attack)f.cooldown=2.8+(f.index%3)*.25;
      }else{
        f.position.lerp(f.origin,1-Math.exp(-dt*2));f.position.y=2.4+Math.sin(this.time*2.7+f.phase)*.55;
      }
      f.root.position.copy(f.position);
      if(f.attack>0)f.root.lookAt(f.dashTarget.x,1.25,f.dashTarget.z);
      else if(f.windup>0)f.root.lookAt(f.aim.x,1.25,f.aim.z);
      else {f.root.rotation.x*=Math.exp(-dt*5);f.root.rotation.y+=dt*.45;}
      f.animate(this.time+f.phase,f.windup>0||f.attack>0);
      if(f.attack>0&&!f.hit){
        for(const actor of actors)if(underwaterContact(actor,f.position,1.85,3.5,f.previous)){
          if(this.strike(actor,'fish',f.position.clone(),f)){
            f.hit=true;f.cooldown=3.2;f.attack=0;this.impact('fish',f.position);break;
          }
        }
      }
    }
    for(const p of this.plants){
      p.previousHead.copy(p.headPosition);p.cooldown=Math.max(0,p.cooldown-dt);
      const target=underwaterTarget(actors,p.position,11.5);
      if(p.charge<=0&&!p.cooldown&&target){p.charge=2.2;this.onSound('spaceCharge',p.position);}
      if(p.charge>0){p.charge=Math.max(0,p.charge-dt);if(!p.charge)p.cooldown=1.5;}
      const elapsed=2.2-p.charge;
      p.goal.set(0,0,0);
      if(p.charge>0&&elapsed<1.55&&target){
        p.goal.subVectors(target.to,p.position);p.goal.y=0;p.goal.clampLength(0,PLANT_REACH);
        p.goal.multiplyScalar(THREE.MathUtils.smoothstep(elapsed,0,.38));
      }
      p.reach.lerp(p.goal,1-Math.exp(-dt*(p.charge>0?10:5)));
      const yaw=p.root.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw);
      p.localReach.set(c*p.reach.x-s*p.reach.z,0,s*p.reach.x+c*p.reach.z);
      p.animate(this.time+p.index,p.charge,p.localReach);p.head.getWorldPosition(p.headPosition);
      p.ring.visible=p.charge>0;p.ring.position.set(p.headPosition.x,.04,p.headPosition.z);p.ring.scale.setScalar(.72+Math.sin(this.time*12)*.045);
      for(const actor of actors){
        if(this.time<(p.damageUntil.get(actor.id)||0))continue;
        let contact=underwaterContact(actor,p.position,1.75,2.1);
        let contactPoint=p.position;
        // Follow the actual stretched head and stem, not an invisible larger
        // damage circle around the stationary roots.
        for(const t of [.45,.75,1]){
          if(contact)break;
          p.probe.lerpVectors(p.position,p.headPosition,t);p.previousProbe.lerpVectors(p.position,p.previousHead,t);
          if(underwaterContact(actor,p.probe,t===1?1.65:1.15,p.probe.y+.55,p.previousProbe)){contact=true;contactPoint=p.probe;}
        }
        if(!contact)continue;
        const accepted=this.strike(actor,'plant',contactPoint.clone(),p);
        p.damageUntil.set(actor.id,this.time+(accepted?1.25:.2));
        if(accepted)this.impact('plant',contactPoint);
      }
    }
  }
  dispose(){this.root.removeFromParent();for(const g of this.geometries)g.dispose();for(const m of this.materials)m.dispose();for(const t of this.textures)t.dispose();}
}
