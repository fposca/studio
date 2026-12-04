import * as THREE from 'three';
import { createRollingTireArt, ROLLING_TIRE_RADIUS } from '../neonkart/CasaRosadaTireArt.js';
import { birdGeometries } from '../neonkart/CasaRosadaBirds.js';
import { NeonBloomCityFire } from './NeonBloomCityFire.js';
import { NeonBloomBirdFeathers } from './NeonBloomBirdFeathers.js';

// These positions follow NeonBloom's playable lane east of the Obelisk (x 13..28).
export const CITY_TIRE_STATIONS=Object.freeze([{x:9,z:49,side:1},{x:32,z:9,side:-1},{x:9,z:-18,side:1}]);
export const CITY_BIRD_STATIONS=Object.freeze([{x:16,z:62},{x:26,z:34},{x:15,z:2},{x:27,z:-22}]);
export const CITY_FIRE_STATIONS=Object.freeze([{x:14,z:72,size:2.8},{x:28,z:47,size:3.3},{x:13,z:20,size:3.4},{x:29,z:-2,size:3.8},{x:14,z:-28,size:3.1},{x:29,z:-62,size:3.2}]);

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
function segmentDistanceSq(x,z,from,to){
  const dx=to.x-from.x,dz=to.z-from.z,t=clamp(((x-from.x)*dx+(z-from.z)*dz)/Math.max(.0001,dx*dx+dz*dz),0,1);
  return (x-from.x-dx*t)**2+(z-from.z-dz*t)**2;
}
// Relative swept motion catches fast cars crossing a tire or a diving bird.
function sweptHit(from,to,playerFrom,playerTo,radius){
  const x=from.x-playerFrom.x,z=from.z-playerFrom.z;
  const dx=to.x-playerTo.x-x,dz=to.z-playerTo.z-z;
  const t=clamp(-(x*dx+z*dz)/Math.max(.0001,dx*dx+dz*dz),0,1);
  return (x+dx*t)**2+(z+dz*t)**2<radius*radius;
}

export class NeonBloomCityHazards{
  constructor(scene,{onDamage,onDefeat,onCue}={}){
    this.onDamage=onDamage;this.onDefeat=onDefeat;this.onCue=onCue;
    this.root=new THREE.Group();this.root.name='Zombie Neon / amenazas del Obelisco';scene.add(this.root);
    this.art=createRollingTireArt();this.birdGeo=birdGeometries();
    this.birdMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76,side:THREE.DoubleSide});
    this.warningGeometry=new THREE.RingGeometry(1.55,1.93,32).rotateX(-Math.PI/2);
    this.warningMaterial=new THREE.MeshBasicMaterial({color:0xffc16a,transparent:true,opacity:.82,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
    this.tires=CITY_TIRE_STATIONS.map((station,index)=>{
      const body=this.art.createModel();body.visible=false;body.name='Rueda voladora '+(index+1);this.root.add(body);
      const marker=new THREE.Mesh(this.warningGeometry,this.warningMaterial);marker.visible=false;marker.position.set(20,.09,station.z);this.root.add(marker);
      return {...station,body,marker,phase:'idle',elapsed:0,cooldown:index*2,health:3,aimZ:station.z,from:new THREE.Vector3(),previous:new THREE.Vector3()};
    });
    this.birds=CITY_BIRD_STATIONS.map((station,index)=>{
      const holder=new THREE.Group();holder.name='Paloma asesina '+(index+1);this.root.add(holder);
      const body=new THREE.Mesh(this.birdGeo.body,this.birdMaterial);body.castShadow=true;holder.add(body);
      const wings=[-1,1].map(side=>{const wing=new THREE.Mesh(this.birdGeo.wing,this.birdMaterial);wing.scale.x=side;wing.position.x=side*.16;holder.add(wing);return wing;});
      const marker=new THREE.Mesh(this.warningGeometry,this.warningMaterial);marker.visible=false;this.root.add(marker);
      const origin=new THREE.Vector3(station.x,9+index%3,station.z);
      return {holder,wings,marker,origin,phase:'patrol',elapsed:0,cooldown:2+index*1.6,start:new THREE.Vector3(),aim:new THREE.Vector3(),previous:new THREE.Vector3()};
    });
    this.feathers=new NeonBloomBirdFeathers(this.root);
    this.fireArt=new NeonBloomCityFire(this.root,CITY_FIRE_STATIONS);
    this.fires=this.fireArt.fires;
    this.reset();this.setActive(false);
  }
  setActive(active){this.active=active;this.root.visible=active;}
  reset(){
    this.time=0;this.attackRest=0;this.fireArt.reset();this.feathers.reset();
    for(const tire of this.tires){tire.phase='idle';tire.elapsed=0;tire.cooldown=1.5;tire.health=3;tire.body.visible=tire.marker.visible=false;tire.body.rotation.z=0;}
    for(const bird of this.birds){bird.phase='patrol';bird.elapsed=0;bird.cooldown=2+this.birds.indexOf(bird)*1.6;bird.holder.visible=true;bird.holder.position.copy(bird.origin);bird.previous.copy(bird.origin);bird.holder.rotation.set(0,0,0);bird.marker.visible=false;bird.wings.forEach(wing=>wing.rotation.z=0);}
  }
  livingBird(bird){return bird.holder.visible&&bird.phase!=='down'&&bird.phase!=='gone';}
  aimBird(ray,origin,range){
    if(!this.active)return null;
    let result=null,closest=Infinity;
    for(const bird of this.birds){
      const p=bird.holder.position;
      if(!this.livingBird(bird)||p.distanceToSquared(origin)>range*range)continue;
      const along=ray.direction.dot(p.clone().sub(ray.origin));
      if(along<0||along>=closest||ray.distanceSqToPoint(p)>(1.05+along*.018)**2)continue;
      result=p;closest=along;
    }
    return result?.clone()||null;
  }
  defeatBird(bird,dx=0,dz=0){
    if(!this.livingBird(bird))return false;
    bird.phase='down';bird.elapsed=0;bird.marker.visible=false;bird.fallVelocity=1.2;
    bird.fallX=dx*2;bird.fallZ=dz*2;this.attackRest=Math.max(this.attackRest,1.5);
    this.feathers.burst(bird.holder.position);this.onDefeat?.('bird',bird.holder.position.clone());return true;
  }
  hitArea(point,radius,damage){
    if(!this.active||damage<=0)return;
    for(const bird of this.birds)if(this.livingBird(bird)&&bird.holder.position.distanceToSquared(point)<(radius+.7)**2)
      this.defeatBird(bird,(bird.holder.position.x-point.x)/Math.max(1,radius),(bird.holder.position.z-point.z)/Math.max(1,radius));
    for(const tire of this.tires)if(tire.phase==='flying'&&tire.body.position.distanceToSquared(point)<(radius+ROLLING_TIRE_RADIUS)**2){
      tire.health-=damage;if(tire.health<=0){tire.phase='cooldown';tire.cooldown=9;tire.body.visible=false;this.onDefeat?.('tire',tire.body.position.clone());}
    }
  }
  hitCone(point,direction,range,cosine,damage){
    if(!this.active||damage<=0)return;
    for(const bird of this.birds){
      if(!this.livingBird(bird))continue;
      const offset=bird.holder.position.clone().sub(point),distance=offset.length();
      if(distance<=range+.5&&offset.dot(direction)/Math.max(.01,distance)>cosine)this.defeatBird(bird,direction.x,direction.z);
    }
  }
  hitProjectile(projectile){
    if(!this.active)return false;
    for(const tire of this.tires){
      if(tire.phase!=='flying'||projectile.hit.has(tire))continue;
      const ax=projectile.prevX??projectile.x,az=projectile.prevZ??projectile.z,dx=projectile.x-ax,dz=projectile.z-az;
      const t=clamp(((tire.body.position.x-ax)*dx+(tire.body.position.z-az)*dz)/Math.max(.0001,dx*dx+dz*dz),0,1);
      const ay=projectile.prevY??projectile.mesh.position.y,by=projectile.y??projectile.mesh.position.y;
      // Long plasma beams need the height at the tire, not the distant endpoint.
      if(Math.abs(ay+(by-ay)*t-tire.body.position.y)>2.2)continue;
      if(segmentDistanceSq(tire.body.position.x,tire.body.position.z,{x:projectile.prevX,z:projectile.prevZ},projectile)> (ROLLING_TIRE_RADIUS+projectile.radius)**2)continue;
      projectile.hit.add(tire);tire.health-=projectile.damage;
      if(tire.health<=0){tire.phase='cooldown';tire.cooldown=9;tire.body.visible=false;this.onDefeat?.('tire',tire.body.position.clone());}
      return true;
    }
    for(const bird of this.birds){
      if(!this.livingBird(bird)||projectile.hit.has(bird))continue;
      const ay=projectile.prevY??projectile.mesh.position.y,by=projectile.y??projectile.mesh.position.y;
      const ax=projectile.prevX??projectile.x,az=projectile.prevZ??projectile.z;
      const dx=projectile.x-ax,dy=by-ay,dz=projectile.z-az,center=bird.holder.position;
      const t=clamp(((center.x-ax)*dx+(center.y-ay)*dy+(center.z-az)*dz)/Math.max(.0001,dx*dx+dy*dy+dz*dz),0,1);
      if((center.x-ax-dx*t)**2+(center.y-ay-dy*t)**2+(center.z-az-dz*t)**2>(1.05+projectile.radius)**2)continue;
      projectile.hit.add(bird);this.defeatBird(bird,projectile.dx||0,projectile.dz||0);return true;
    }
    return false;
  }
  update(dt,player,previous=player,driving=false){
    if(!this.active||!player||dt<=0)return;
    this.time+=dt;this.attackRest=Math.max(0,this.attackRest-dt);
    this.fireArt.update(this.time,player);this.feathers.update(dt);
    for(const tire of this.tires){
      tire.cooldown=Math.max(0,tire.cooldown-dt);tire.elapsed+=dt;
      if(tire.phase==='idle'){
        if(tire.cooldown===0&&Math.abs(player.z-tire.z)<22&&Math.abs(player.x-20)<16){
          tire.phase='warning';tire.elapsed=0;tire.aimZ=clamp(player.z,tire.z-22,tire.z+22);
          tire.marker.position.set(clamp(player.x,14,27),.1,tire.aimZ);tire.marker.visible=true;this.onCue?.('tireWarning');
        }
      }else if(tire.phase==='warning'){
        const lead=driving?.3:.45;
        tire.aimZ=clamp(player.z+(player.z-previous.z)*lead/Math.max(dt,.01),tire.z-22,tire.z+22);
        tire.marker.position.set(clamp(player.x,14,27),.1,tire.aimZ);
        tire.marker.scale.setScalar(1+Math.sin(this.time*12)*.1);
        if(tire.elapsed>=1.15){
          tire.phase='flying';tire.elapsed=0;tire.health=3;tire.marker.visible=false;tire.body.visible=true;
          tire.from.set(tire.x,2.15,tire.aimZ);tire.body.position.copy(tire.from);tire.previous.copy(tire.from);this.onCue?.('tireRoll');
        }
      }else if(tire.phase==='flying'){
        const progress=clamp(tire.elapsed/1.95,0,1);
        tire.previous.copy(tire.body.position);
        tire.body.position.set(tire.x+(41-2*tire.x)*progress,2.05+Math.sin(progress*Math.PI)*.9,tire.aimZ);
        tire.body.rotation.z-=tire.side*tire.previous.distanceTo(tire.body.position)/ROLLING_TIRE_RADIUS;
        const reach=driving?2.9:2.25;
        if(Math.abs(tire.body.position.y-(driving?1.6:1.15))<reach&&sweptHit(tire.previous,tire.body.position,previous,player,driving?3.2:2.2)){
          this.onDamage?.('tire',tire.body.position.clone());tire.phase='cooldown';tire.cooldown=8;tire.body.visible=false;
        }else if(progress>=1){tire.phase='cooldown';tire.cooldown=8;tire.body.visible=false;}
      }else if(tire.phase==='cooldown'&&tire.cooldown===0)tire.phase='idle';
    }
    let attacking=this.birds.some(bird=>bird.phase==='warning'||bird.phase==='dive');
    for(const [index,bird] of this.birds.entries()){
      bird.cooldown=Math.max(0,bird.cooldown-dt);bird.elapsed+=dt;bird.previous.copy(bird.holder.position);
      if(bird.phase==='down'){
        bird.fallVelocity=(bird.fallVelocity??0)-dt*12;
        bird.holder.position.x+=(bird.fallX||0)*dt;bird.holder.position.z+=(bird.fallZ||0)*dt;
        bird.holder.position.y+=bird.fallVelocity*dt;bird.holder.rotation.z+=dt*4;
        bird.wings.forEach((wing,side)=>{wing.rotation.z=(side?1:-1)*.9;});
        if(bird.holder.position.y<.15||bird.elapsed>3){bird.holder.visible=false;bird.phase='gone';}
        continue;
      }
      if(bird.phase==='gone')continue;
      if(bird.phase==='patrol'){
        bird.aim.set(bird.origin.x+Math.sin(this.time*.7+index)*2,bird.origin.y+Math.sin(this.time*1.4+index)*.5,bird.origin.z+Math.cos(this.time*.7+index)*3);
        bird.holder.lookAt(bird.aim);bird.holder.position.lerp(bird.aim,1-Math.exp(-dt*2));
        if(!attacking&&this.attackRest===0&&bird.cooldown===0&&Math.hypot(player.x-bird.holder.position.x,player.z-bird.holder.position.z)<29){
          bird.phase='warning';bird.elapsed=0;attacking=true;bird.marker.visible=true;this.onCue?.('birdWarning');
        }
      }else if(bird.phase==='warning'){
        const lead=driving?.28:.38;
        bird.aim.set(clamp(player.x+(player.x-previous.x)*lead/Math.max(dt,.01),13.8,27.2),driving?1.7:1.15,
          clamp(player.z+(player.z-previous.z)*lead/Math.max(dt,.01),bird.origin.z-29,bird.origin.z+29));
        bird.marker.position.set(bird.aim.x,.12,bird.aim.z);bird.marker.scale.setScalar(1+Math.sin(this.time*13)*.1);
        bird.holder.lookAt(bird.aim);
        if(bird.elapsed>=1.15){bird.phase='dive';bird.elapsed=0;bird.start.copy(bird.holder.position);bird.diveDuration=Math.max(1.05,bird.start.distanceTo(bird.aim)/22);bird.marker.visible=false;this.onCue?.('birdDive');}
      }else if(bird.phase==='dive'){
        const progress=clamp(bird.elapsed/(bird.diveDuration||1.05),0,1);
        bird.holder.position.lerpVectors(bird.start,bird.aim,progress);
        if(progress>.65&&Math.abs(bird.holder.position.y-(driving?1.7:1.15))<2&&sweptHit(bird.previous,bird.holder.position,previous,player,driving?2.3:1.45)){
          this.onDamage?.('bird',bird.holder.position.clone());bird.phase='retreat';bird.elapsed=0;this.attackRest=2;
        }else if(progress>=1){bird.phase='retreat';bird.elapsed=0;this.attackRest=2;}
      }else if(bird.phase==='retreat'){
        bird.holder.lookAt(bird.origin);bird.holder.position.lerp(bird.origin,1-Math.exp(-dt*1.4));
        if(bird.elapsed>3){bird.phase='patrol';bird.cooldown=7;}
      }
      bird.wings.forEach((wing,side)=>{const dive=bird.phase==='dive';wing.rotation.z=(side?1:-1)*((dive?.5:.13)+Math.sin(this.time*(dive?6:13)+index)*(dive?.15:.5));});
    }
  }
  dispose(){
    this.root.removeFromParent();this.art.dispose();this.fireArt.dispose();this.feathers.dispose();
    for(const geometry of [this.birdGeo.body,this.birdGeo.wing,this.warningGeometry])geometry.dispose();
    this.birdMaterial.dispose();this.warningMaterial.dispose();
  }
}




