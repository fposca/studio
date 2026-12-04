import { signatureMotion } from './kartSignatureRules.js';
import * as THREE from 'three';
import { nearestTrack, sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { forwardTrackGap } from './kartThreatRules.js';
import { kartContactSweep } from './kartCollisionRules.js';
import { createGreatWhiteShark } from './UnderwaterCreatureModels.js';
import { WHITE_SHARK, damageWhiteShark, playerRamsShark } from './kartWhiteSharkRules.js';

export class KartWhiteShark {
  constructor(scene,effects,callbacks={}) {
    Object.assign(this,callbacks);this.effects=effects;
    this.root=new THREE.Group();this.root.name='Tiburon blanco / cazador submarino';scene.add(this.root);
    this.geometries=new Set();this.materials=new Set();this.textures=new Set();
    const geo=g=>(this.geometries.add(g),g),mat=m=>(this.materials.add(m),m);
    this.visual=createGreatWhiteShark({geo,mat});this.root.add(this.visual.root);
    this.actor={kind:'whiteShark',holder:this.root,loaded:true,gone:true,mode:'swim',hitHeight:0,hitRadius:3.1};
    this.previous=new THREE.Vector3();this.minePrevious=new THREE.Vector3();this.minePosition=new THREE.Vector3();this.direction=new THREE.Vector3();this.aim=new THREE.Vector3();
    this.healthBar=new THREE.Group();this.healthBar.position.y=3.7;this.root.add(this.healthBar);
    const back=new THREE.Mesh(geo(new THREE.BoxGeometry(4.5,.8,.055)),mat(new THREE.MeshBasicMaterial({color:0x081b29})));this.healthBar.add(back);
    this.healthy=mat(new THREE.MeshBasicMaterial({color:0x8bf2ef,toneMapped:false}));this.empty=mat(new THREE.MeshBasicMaterial({color:0x30414a}));
    const barGeo=geo(new THREE.BoxGeometry(.57,.13,.055));
    this.bars=Array.from({length:WHITE_SHARK.health},(_,i)=>{const bar=new THREE.Mesh(barGeo,this.healthy);bar.position.set((i-(WHITE_SHARK.health-1)/2)*.82,-.2,.05);this.healthBar.add(bar);return bar;});
    if(typeof document!=='undefined'){
      const canvas=document.createElement('canvas');canvas.width=768;canvas.height=96;const c=canvas.getContext('2d');
      c.fillStyle='#e7f6f5';c.font='bold 42px sans-serif';c.textAlign='center';c.fillText('TIBUR\u00d3N BLANCO',384,58);
      const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;this.textures.add(t);
      const label=new THREE.Mesh(geo(new THREE.PlaneGeometry(4.1,.51)),mat(new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false})));label.position.set(0,.15,.04);this.healthBar.add(label);
    }
    this.warning=new THREE.Mesh(geo(new THREE.RingGeometry(3.4,3.6,48)),mat(new THREE.MeshBasicMaterial({color:0xff6b61,transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide,toneMapped:false})));
    this.warning.rotation.x=-Math.PI/2;this.root.add(this.warning);this.reset();
  }
  get active(){return this.state.health>0&&this.state.phase!=='waiting';}
  reset(){
    this.state={health:WHITE_SHARK.health,phase:'waiting',hits:new Set()};this.time=0;this.speed=0;this.progress=0;this.lane=0;
    this.phaseTime=this.flash=this.contactCooldown=this.serial=0;this.attackIn=1;this.touching=false;
    this.actor.gone=true;this.actor.mode='swim';this.root.visible=false;this.root.position.set(0,1.6,0);this.root.rotation.set(0,0,0);
    this.visual.root.rotation.set(0,0,0);this.visual.animate(0,false);this.warning.visible=false;this.healthBar.visible=true;
    this.previous.copy(this.root.position);this.syncMine();this.minePrevious.copy(this.minePosition);this.updateHealth();
  }
  syncMine(){this.minePosition.copy(this.root.position);this.minePosition.y=Math.max(0,this.root.position.y-1.3);}
  updateHealth(){this.bars.forEach((bar,i)=>bar.material=i<this.state.health?this.healthy:this.empty);}
  placeAhead(player,speed=0){
    const distance=Math.max(WHITE_SHARK.approachDistance,Math.abs(speed)*2.25+22);
    const at=nearestTrack(player.x,player.z);
    this.progress=(at.progress+distance/TRACK_LENGTH)%1;
    const center=sampleTrack(at.progress);
    this.lane=THREE.MathUtils.clamp((player.x-center.position.x)*center.tangent.z-(player.z-center.position.z)*center.tangent.x,-TRACK_WIDTH/2+3.5,TRACK_WIDTH/2-3.5);
    const point=sampleTrack(this.progress,this.lane);
    this.root.position.copy(point.position);this.root.position.y=1.6;
    this.root.lookAt(player.x,1.6,player.z);
    this.speed=0;this.attackIn=0;this.touching=false;
    // A new approach must never sweep through the player as if it were a hit.
    this.previous.copy(this.root.position);this.syncMine();this.minePrevious.copy(this.minePosition);
  }
  spawn(player,speed=0){
    this.placeAhead(player,speed);
    this.state.phase='chase';this.actor.gone=false;this.root.visible=true;this.onSpawn?.();
  }
  hit(type,token){
    if(!damageWhiteShark(this.state,type,token))return false;
    this.updateHealth();this.flash=1;this.phaseTime=0;this.speed*=.35;this.warning.visible=false;this.attackIn=1.1;
    this.effects?.impact?.(this.root.position,'water');this.onSound?.('weaponHit',this.root.position);
    if(this.state.phase==='down'){this.actor.gone=true;this.actor.mode='fall';this.healthBar.visible=false;this.onDefeat?.(WHITE_SHARK.reward);}
    else {this.recoverTime=2.2;this.onHit?.(this.state.health);}
    return true;
  }
  update(dt,{player,from=player,speed=0,onFoot=false,camera,powerTime=0}={}){
    if(!(dt>0)||!player)return;
    this.time+=dt;this.previous.copy(this.root.position);this.minePrevious.copy(this.minePosition);this.flash=Math.max(0,this.flash-dt*3.5);this.contactCooldown=Math.max(0,this.contactCooldown-dt);
    if(this.state.phase==='waiting'){if(this.time>=WHITE_SHARK.spawnDelay)this.spawn(player,speed);return;}
    if(this.state.phase==='down'){
      this.phaseTime+=dt;this.visual.root.rotation.z=THREE.MathUtils.damp(this.visual.root.rotation.z,1.5,3,dt);this.root.position.y-=dt*2;
      this.visual.animate(this.time,false,this.flash);if(this.phaseTime>2.7)this.root.visible=false;this.syncMine();return;
    }
    const aiDt = dt * signatureMotion(this.actor, powerTime);
    this.attackIn=Math.max(0,this.attackIn-aiDt);this.phaseTime+=aiDt;
    const dx=player.x-this.root.position.x,dz=player.z-this.root.position.z,distance=Math.hypot(dx,dz);
    if (aiDt > 0) {
    if(this.state.phase==='chase'){
      const at=nearestTrack(player.x,player.z),center=sampleTrack(at.progress);
      const gap=forwardTrackGap(at.progress,this.progress,TRACK_LENGTH);
      // Once the shark has passed the kart, start a fresh head-on approach.
      if(gap<-5){this.placeAhead(player,speed);return;}
      const lane=THREE.MathUtils.clamp((player.x-center.position.x)*center.tangent.z-(player.z-center.position.z)*center.tangent.x,-TRACK_WIDTH/2+3.5,TRACK_WIDTH/2-3.5);
      this.lane=THREE.MathUtils.damp(this.lane,lane,2.6,aiDt);
      this.speed=THREE.MathUtils.damp(this.speed,-WHITE_SHARK.approachSpeed,4,aiDt);
      this.progress=(this.progress+this.speed*aiDt/TRACK_LENGTH+1)%1;
      const next=sampleTrack(this.progress,this.lane);this.root.position.lerp(next.position,1-Math.exp(-aiDt*9));this.root.position.y=1.6+Math.sin(this.time*2)*.1;
      this.root.lookAt(player.x,this.root.position.y,player.z);
      const warningDistance=Math.max(WHITE_SHARK.windupDistance,Math.abs(speed)*1.15+12);
      if(distance<warningDistance&&this.attackIn<=0){this.state.phase='windup';this.phaseTime=0;this.onSound?.('spaceCharge',this.root.position);}
    }else if(this.state.phase==='windup'){
      this.aim.copy(player);const factor=Math.min(.24/aiDt,20);this.aim.x+=(player.x-from.x)*factor;this.aim.z+=(player.z-from.z)*factor;
      this.direction.subVectors(this.aim,this.root.position).setY(0).normalize();this.root.lookAt(this.aim.x,this.root.position.y,this.aim.z);
      if(this.phaseTime>=WHITE_SHARK.windup){this.state.phase='dash';this.phaseTime=0;}
    }else if(this.state.phase==='dash'){
      this.root.position.addScaledVector(this.direction,WHITE_SHARK.dashSpeed*aiDt);this.root.position.y=1.45+Math.sin(this.phaseTime/WHITE_SHARK.dashSeconds*Math.PI)*.45;
      if(this.phaseTime>=WHITE_SHARK.dashSeconds)this.recover();
    }else if(this.state.phase==='recover'){
      if(this.phaseTime>this.recoverTime){this.state.phase='chase';this.phaseTime=0;this.placeAhead(player,speed);}
    }
    }
    if(distance>6)this.touching=false;
    const contact=kartContactSweep(from,player,this.previous,this.root.position,3.25);
    if(contact&&!this.touching&&this.contactCooldown<=0&&player.y<2.8){
      if(playerRamsShark(contact,from,player,this.previous,this.root.position,dt,onFoot)){
        this.touching=true;this.contactCooldown=.65;
        if(this.hit('ram',`shark-ram:${++this.serial}`))this.onRam?.();
      }else if(aiDt>0&&this.state.phase==='dash'){
        this.touching=true;this.contactCooldown=.65;
        this.onAttack?.(this.root.position.clone());this.recover();
      }
    }
    this.warning.visible=this.state.phase==='windup'||this.state.phase==='dash';this.warning.position.y=.045-this.root.position.y;this.warning.scale.setScalar(1+Math.sin(this.time*18)*.045);
    this.visual.animate(this.time,this.state.phase==='windup'||this.state.phase==='dash',this.flash);
    if(camera)this.healthBar.quaternion.copy(this.root.quaternion).invert().multiply(camera.quaternion);
    this.syncMine();
  }
  recover(){this.state.phase='recover';this.phaseTime=0;this.recoverTime=WHITE_SHARK.recovery;this.attackIn=.9;}
  dispose(){this.root.removeFromParent();for(const g of this.geometries)g.dispose();for(const m of this.materials)m.dispose();for(const t of this.textures)t.dispose();}
}
