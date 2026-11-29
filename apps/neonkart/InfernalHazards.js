import * as THREE from 'three';
import { sampleTrack } from './track.js';
import { createLavaSurface, createVolcanicFlameGeometry, createBrazierFlame } from './InfernalMaterials.js';
import { groundHazardHit, flyingHazardHit, geyserIsActive } from './infernalHazardRules.js';

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function lavaTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');c.fillStyle='#271113';c.fillRect(0,0,256,256);
  const grad=c.createRadialGradient(128,128,0,128,128,128);
  grad.addColorStop(0,'#ffce53');grad.addColorStop(.22,'#ff7224');grad.addColorStop(.53,'#9f1e0c');grad.addColorStop(1,'#1a090b');
  c.fillStyle=grad;c.fillRect(0,0,256,256);
  c.strokeStyle='#1f0e0bcc';c.lineWidth=9;
  for(let i=0;i<14;i++){
    const x=(i*73)%270-20;c.beginPath();c.moveTo(x,-12);
    c.bezierCurveTo(x+38,55,x-44,130,x+28,270);c.stroke();
  }
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}

export class InfernalHazards {
  constructor(scene,effects,{onPlayer,onRival,onSound,surface}){
    this.root=new THREE.Group();this.root.name='NeonKart / peligros del Inframundo';scene.add(this.root);
    this.effects=effects;this.onPlayer=onPlayer;this.onRival=onRival;this.onSound=onSound;
    this.time=0;this.geometries=[];this.materials=[];this.lavaMap=lavaTexture();
    const geo=g=>{this.geometries.push(g);return g;};const mat=m=>{this.materials.push(m);return m;};
    const lava=mat(surface ? createLavaSurface(surface,true) : new THREE.MeshBasicMaterial({map:this.lavaMap,toneMapped:false,side:THREE.DoubleSide}));
    const hot=mat(new THREE.MeshBasicMaterial({color:0xff6826,toneMapped:false,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}));
    const dark=mat(new THREE.MeshStandardMaterial({color:0x21161b,metalness:.4,roughness:.55}));
    const corona=mat(new THREE.MeshBasicMaterial({color:0xffad42,toneMapped:false,transparent:true,opacity:.62,depthWrite:false,side:THREE.DoubleSide}));
    const disk=geo(new THREE.CircleGeometry(1,48)),ring=geo(new THREE.RingGeometry(.985,1.035,64));
    this.pools=[.08,.21,.35,.49,.61,.74,.88].map((progress,index)=>{
      const {position}=sampleTrack(progress,[-4.8,4.5,0,5,-5,0,4][index]);
      const root=new THREE.Group();root.position.set(position.x,.04,position.z);this.root.add(root);
      const crater=new THREE.Mesh(geo(new THREE.CylinderGeometry(3.4,3.8,.2,48)),dark);
      crater.position.y=-.11;root.add(crater);
      const pool=new THREE.Mesh(disk,lava);pool.rotation.x=-Math.PI/2;pool.scale.setScalar(3.13);pool.position.y=.055;root.add(pool);
      const lip=new THREE.Mesh(ring,mat(hot.clone()));lip.rotation.x=-Math.PI/2;lip.scale.setScalar(3.22);lip.position.y=.09;root.add(lip);
      return {x:position.x,z:position.z,root,pool,lip,cooldown:0};
    });
    const flameGeo=geo(surface ? createVolcanicFlameGeometry(2,4.2) : new THREE.ConeGeometry(1,4.2,12,3));
    const flameMaterial=surface ? mat(createBrazierFlame(surface)) : hot;
    this.geysers=[.14,.29,.44,.57,.7,.83,.96].map((progress,index)=>{
      const {position}=sampleTrack(progress,[4,-3.8,3.9,-4.2,3.7,-3.9,0][index]);
      const root=new THREE.Group();root.position.set(position.x,0,position.z);this.root.add(root);
      const base=new THREE.Mesh(geo(new THREE.CylinderGeometry(1.45,1.8,.3,12)),dark);root.add(base);
      const glow=new THREE.Mesh(geo(new THREE.RingGeometry(1.5,2.2,32)),mat(corona.clone()));glow.rotation.x=-Math.PI/2;glow.position.y=.04;root.add(glow);
      const flame=new THREE.Mesh(flameGeo,flameMaterial);flame.position.y=2.05;root.add(flame);
      const core=new THREE.Mesh(geo(surface ? createVolcanicFlameGeometry(.9,3.5) : new THREE.ConeGeometry(.45,3.5,10,2)),surface ? flameMaterial : corona);core.position.y=1.7;root.add(core);
      return {x:position.x,z:position.z,phase:index*.61,root,flame,core,glow,cooldown:0,active:false,emission:0};
    });
    this.ballLight=new THREE.PointLight(0xff7422,0,12,2);scene.add(this.ballLight);
    this.balls=[.12,.4,.68,.9].map((progress,index)=>{
      const path=sampleTrack(progress),root=new THREE.Group();this.root.add(root);
      const orb=new THREE.Mesh(geo(new THREE.IcosahedronGeometry(.85,2)),lava);
      root.add(orb);
      const shell=new THREE.Mesh(geo(new THREE.IcosahedronGeometry(1.12,2)),effects.fireMaterial);root.add(shell);
      return {root,path,index,phase:index*.29,age:index*1.25,previous:new THREE.Vector3(),position:new THREE.Vector3(),cooldown:0};
    });
    this.reset();
  }
  reset(){
    this.time=0;this.ballLight.intensity=0;
    for(const pool of this.pools)pool.cooldown=0;
    for(const jet of this.geysers){jet.cooldown=0;jet.active=false;jet.emission=0;jet.flame.visible=jet.core.visible=false;}
    for(const ball of this.balls){ball.age=ball.index*1.25;ball.cooldown=0;ball.root.visible=false;}
  }
  actorHit(actor,kind,position,source){
    if(actor.id==='player')return this.onPlayer(kind,position,source);
    return this.onRival(actor.id,kind,position,source);
  }
  update(dt,actors){
    if(dt<=0)return;this.time+=dt;
    for(const pool of this.pools){
      pool.cooldown=Math.max(0,pool.cooldown-dt);
      pool.lip.material.opacity=.36+.12*Math.sin(this.time*3);
      // Molten convection animates in the material; the crater remains fixed.
      if(pool.cooldown>0)continue;
      for(const actor of actors)if(groundHazardHit(pool,actor,3.25,.7)){
        if(this.actorHit(actor,'lava',new THREE.Vector3(pool.x,0,pool.z),pool)){
          this.effects.impact(new THREE.Vector3(pool.x,.45,pool.z),'fire');
          pool.cooldown=.7;break;
        }
      }
    }
    for(const jet of this.geysers){
      jet.cooldown=Math.max(0,jet.cooldown-dt);
      const was=jet.active;jet.active=geyserIsActive(this.time,jet.phase);
      jet.flame.visible=jet.core.visible=jet.active;
      jet.glow.scale.setScalar(jet.active?1.15+.07*Math.sin(this.time*13):.75+.08*Math.sin(this.time*5));
      jet.glow.material.opacity=jet.active?.8:.35;
      jet.flame.scale.set(1,.85+.18*Math.sin(this.time*12+jet.phase),1);
      if(!was&&jet.active)this.onSound('infernalJet',jet.root.position);
      if(jet.active){
        jet.emission+=dt;
        while(jet.emission>=.04){
          jet.emission-=.04;
          const point=new THREE.Vector3(jet.x+(Math.random()-.5)*.85,.45+Math.random()*.9,jet.z+(Math.random()-.5)*.85);
          const velocity=new THREE.Vector3((Math.random()-.5)*1.5,2+Math.random()*3,(Math.random()-.5)*1.5);
          this.effects.hot.emit(point,velocity,0,.32+Math.random()*.24,.65+Math.random()*.45,2.2);
          if(Math.random()<.6)this.effects.hot.emit(point,velocity,1,.38,.12);
        }
      }
      if(!jet.active||jet.cooldown>0)continue;
      for(const actor of actors)if(groundHazardHit(jet,actor,1.7,2.25)){
        if(this.actorHit(actor,'flame',new THREE.Vector3(jet.x,1,jet.z),jet)){
          this.effects.impact(new THREE.Vector3(jet.x,1,jet.z),'fire');jet.cooldown=.7;break;
        }
      }
    }
    for(const ball of this.balls){
      ball.cooldown=Math.max(0,ball.cooldown-dt);
      const period=5.2,flight=1.65;
      const old=ball.age;ball.age=(ball.age+dt)%period;
      const from=old<flight?old/flight:null,to=ball.age<flight?ball.age/flight:null;
      if(from===null||to===null||to<from){ball.root.visible=false;continue;}
      const side=ball.index%2?-1:1;
      const at=t=>new THREE.Vector3(
        ball.path.position.x+ball.path.tangent.z*side*(-15+30*t),
        2.5-1.15*Math.sin(t*Math.PI),
        ball.path.position.z-ball.path.tangent.x*side*(-15+30*t));
      ball.previous.copy(at(from));ball.position.copy(at(to));ball.root.position.copy(ball.position);
      ball.root.visible=true;ball.root.rotation.y+=dt*3;ball.root.scale.setScalar(.92+.12*Math.sin(this.time*13+ball.index));
      const shot={mesh:ball.root,type:'fire',direction:ball.position.clone().sub(ball.previous).normalize()};this.effects.trail(shot,ball.previous,dt);
      if(ball.cooldown>0)continue;
      for(const actor of actors)if(flyingHazardHit(ball.previous,ball.position,actor,1.6)){
        if(this.actorHit(actor,'fireball',ball.position.clone(),ball)){
          this.effects.impact(ball.position,'fire');this.onSound('infernalFireball',ball.position);
          ball.cooldown=.85;break;
        }
      }
    }
    const player=actors.find(actor=>actor.id==='player');
    let nearest=null,distance=40*40;
    for(const ball of this.balls)if(ball.root.visible&&player){
      const d=ball.position.distanceToSquared(player.to);
      if(d<distance){distance=d;nearest=ball;}
    }
    this.ballLight.intensity=nearest?5+Math.sin(this.time*17)*2:0;
    if(nearest)this.ballLight.position.copy(nearest.position);
  }
  dispose(){this.ballLight.removeFromParent();this.reset();this.root.removeFromParent();for(const g of this.geometries)g.dispose();
    for(const m of this.materials)m.dispose();this.lavaMap.dispose();}
}
