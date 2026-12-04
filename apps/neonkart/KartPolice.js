import { signatureMotion } from './kartSignatureRules.js';
import * as THREE from 'three';
import { nearestTrack, sampleTrack, TRACK_LENGTH, TRACK_WIDTH, canDrive } from './track.js';
import { newPoliceState, advancePoliceTrigger, damagePolice, forwardTrackGap } from './kartThreatRules.js';
import { kartContactSweep, vehicleContactSweep, rivalContact } from './kartCollisionRules.js';
import { segmentSphereHit } from './kartItemRules.js';
import { wheelchairFlight } from './kartCrowdRules.js';
const clamp=THREE.MathUtils.clamp;
export class KartPolice {
  constructor(scene,items,callbacks,profile={}){
    this.profile={kind:'police',name:'Policía / patrulla de persecución',health:1,autoSpawn:true,siren:true,extraGuns:true,roofHeight:2.22,beaconZ:.65,beaconSpacing:.22,beaconMountHeight:0,gunHeight:1.03,shotInterval:2.6,shotRange:29,bulletSpeed:58,bulletSize:.07,bulletColor:0xffe49a,maxSpeed:48,ramSpeed:50,ramBonus:14,hitRadius:.65,shotSound:'policeShot',...profile};
    Object.assign(this,callbacks);this.items=items;this.root=new THREE.Group();this.root.name=this.profile.name;scene.add(this.root);
    this.actor={kind:this.profile.kind,hitRadius:this.profile.hitRadius,hitHeight:this.profile.gunHeight,holder:this.root,loaded:false,gone:true,mode:'walk',across:1,visuals:{},flyTime:0};
    this.previous=new THREE.Vector3();this.bullets=[];this.bulletRoot=new THREE.Group();this.bulletRoot.name='Policía / disparos';scene.add(this.bulletRoot);
    this.geometries=[];this.materials=[];this.contactSerial=0;
    const geo=g=>{this.geometries.push(g);return g;},mat=m=>{this.materials.push(m);return m;};
    this.bulletGeometry=geo(new THREE.BoxGeometry(this.profile.bulletSize,this.profile.bulletSize,.95));this.bulletMaterial=mat(new THREE.MeshBasicMaterial({color:this.profile.bulletColor,toneMapped:false}));
    const bulbGeo=geo(new THREE.SphereGeometry(.14,12,8));
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const c=canvas.getContext('2d'),gradient=c.createRadialGradient(32,32,0,32,32,32);
    gradient.addColorStop(0,'#ffffffaa');gradient.addColorStop(.3,'#ffffff55');gradient.addColorStop(1,'#ffffff00');c.fillStyle=gradient;c.fillRect(0,0,64,64);
    this.glowTexture=new THREE.CanvasTexture(canvas);const glowGeo=geo(new THREE.PlaneGeometry(10,10));
    this.sirenLight=new THREE.PointLight(0xff183b,0,28,2);scene.add(this.sirenLight);
    // The snowmobile carries its light bar on the rear rack, below the rider's head.
    if(this.profile.beaconMountHeight>0){
      const {roofHeight,beaconZ,beaconSpacing,beaconMountHeight}=this.profile;
      const housing=mat(new THREE.MeshStandardMaterial({color:0x273846,metalness:.75,roughness:.3}));
      const bar=new THREE.Mesh(geo(new THREE.BoxGeometry(beaconSpacing*2+.28,.1,.3)),housing);
      bar.position.set(0,roofHeight-.16,beaconZ);bar.castShadow=true;this.root.add(bar);
      const postGeo=geo(new THREE.CylinderGeometry(.045,.045,beaconMountHeight,8));
      for(const side of [-1,1]){
        const post=new THREE.Mesh(postGeo,housing);post.position.set(side*beaconSpacing,roofHeight-.21-beaconMountHeight/2,beaconZ);post.castShadow=true;this.root.add(post);
      }
    }
    this.beacons=[0xff183b,0x237dff].map((color,i)=>{
      const material=mat(new THREE.MeshBasicMaterial({color,toneMapped:false})),bulb=new THREE.Mesh(bulbGeo,material);bulb.position.set((i?1:-1)*this.profile.beaconSpacing,this.profile.roofHeight,this.profile.beaconZ);this.root.add(bulb);
      const glow=new THREE.Mesh(glowGeo,mat(new THREE.MeshBasicMaterial({color,map:this.glowTexture,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false})));glow.rotation.x=-Math.PI/2;glow.position.set(i?2:-2,.035,0);this.root.add(glow);
      return{bulb,glow};
    });
    const gunMaterial=mat(new THREE.MeshStandardMaterial({color:0x202834,metalness:.8,roughness:.3}));
    for(const side of (this.profile.extraGuns?[-1,1]:[])){const barrel=new THREE.Mesh(geo(new THREE.CylinderGeometry(.085,.1,.5,8)),gunMaterial);barrel.rotation.x=Math.PI/2;barrel.position.set(side*.48,1,-1.25);this.root.add(barrel);}
    this.muzzle=new THREE.Mesh(geo(new THREE.SphereGeometry(.19,8,6)),mat(new THREE.MeshBasicMaterial({color:0xffe8a6,toneMapped:false})));this.muzzle.position.set(this.profile.extraGuns ? .48 : 0,this.profile.gunHeight,this.profile.kind==='armyTank'?-2.85:-1.55);this.root.add(this.muzzle);
    this.reset();
  }
  get active(){return !['idle','down'].includes(this.state.phase);}
  reset(){this.state=newPoliceState(this.profile.health);this.wreckTime=0;this.time=0;this.progress=0;this.lane=0;this.speed=0;this.touching=false;this.contactCooldown=0;this.muzzleTime=0;this.actor.gone=true;this.actor.mode='walk';this.root.visible=false;for(const b of this.bullets)b.mesh.removeFromParent();this.bullets=[];this.lights(false);}
  lights(active){
    const phase=Math.floor(this.time*7)%4, siren=active&&this.profile.siren;
    this.beacons.forEach((b,i)=>{const on=siren&&(i?phase>=2:phase<2);b.bulb.visible=siren;b.bulb.material.color.setHex(on?(i?0x4aa0ff:0xff3850):(i?0x091b43:0x390610));b.glow.material.opacity=on?.42:0;});
    this.sirenLight.visible=this.profile.autoSpawn||siren;
    this.sirenLight.intensity=siren?165:0;
    this.sirenLight.color.setHex(phase<2?0xff183b:0x237dff);
    if(siren)this.beacons[phase<2?0:1].bulb.getWorldPosition(this.sirenLight.position);
    this.muzzle.visible=active&&this.muzzleTime>0;
  }
  spawn(player,speed){
    const at=nearestTrack(player.x,player.z),path=sampleTrack(at.progress);
    const playerLane=(player.x-path.position.x)*path.tangent.z-(player.z-path.position.z)*path.tangent.x;
    this.progress=at.progress-30/TRACK_LENGTH;this.lane=clamp(playerLane+(playerLane>0?-2.8:2.8),-TRACK_WIDTH/2+2.2,TRACK_WIDTH/2-2.2);
    this.speed=Math.max(25,speed+5);this.touching=false;this.actor.mode='walk';this.actor.gone=false;this.root.visible=true;
    const spawn=sampleTrack(this.progress,this.lane);this.root.position.copy(spawn.position);this.root.rotation.set(0,spawn.heading,0);this.previous.copy(this.root.position);
    this.onSpawn();
  }
  hit(token,damage=1){
    if(!damagePolice(this.state,token,damage))return false;
    this.speed*=.48;this.contactCooldown=.8;this.lane=clamp(this.lane+(this.lane>=0?2.3:-2.3),-TRACK_WIDTH/2+2.2,TRACK_WIDTH/2-2.2);
    this.items.burst(this.root.position.clone().add(new THREE.Vector3(0,1,0)),0xffd9a0,18,4);
    this.onSound('policeHit',this.root.position);
    if(this.state.health===0){
      this.lights(false);
      if(!this.profile.autoSpawn){
        this.actor.mode='fall';this.wreckTime=0;
        for(const bullet of this.bullets)bullet.mesh.removeFromParent();this.bullets=[];
        this.items.burst(this.root.position.clone().add(new THREE.Vector3(0,1,0)),0xffa04c,36,6);
        this.onSound('bazookaImpact',this.root.position);
      }
      this.onDefeat?.();
    }
    this.onHit?.();return true;
  }
  shoot(player,heading,speed){
    if(this.bullets.length>=6)return;
    const from=this.root.position.clone();from.y+=this.profile.gunHeight;
    const target=player.clone();target.y+=.95;target.x-=Math.sin(heading)*Math.max(0,speed)*.15;target.z-=Math.cos(heading)*Math.max(0,speed)*.15;
    const direction=target.sub(from).normalize();from.addScaledVector(direction,1.65);
    const mesh=new THREE.Mesh(this.bulletGeometry,this.bulletMaterial);mesh.position.copy(from);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),direction);this.bulletRoot.add(mesh);
    this.bullets.push({mesh,direction,age:0});this.muzzleTime=.08;this.onSound(this.profile.shotSound,from);
  }
  updateBullets(dt,from,to){
    for(let i=this.bullets.length-1;i>=0;i--){
      const b=this.bullets[i],old=b.mesh.position.clone(),next=old.clone().addScaledVector(b.direction,this.profile.bulletSpeed*dt);b.age+=dt;
      const a=old.clone().sub(from),z=next.clone().sub(to);a.y-=1;z.y-=1;
      const targetHit=segmentSphereHit(a,z,{x:0,y:0,z:0},1.06);let wallT=Infinity;
      for(let j=1,n=Math.ceil(old.distanceTo(next)/.4);j<=n;j++){const p=old.clone().lerp(next,j/n);if(!canDrive(p.x,p.z,.1)){wallT=j/n;break;}}
      const hit=targetHit!==null&&targetHit<wallT?targetHit:null;
      b.mesh.position.copy(old).lerp(next,Math.min(hit??1,wallT));
      if(hit!==null){this.onBullet(b.mesh.position);this.items.burst(b.mesh.position,0xffcf85,12,3);}
      if(hit!==null||wallT!==Infinity||b.age>1.4){b.mesh.removeFromParent();this.bullets.splice(i,1);}
    }
  }
  update(dt,{player,from,speed,heading,allowSpawn=true,powerTime=0}){
    if(dt<=0)return;const previousHeading=this.root.rotation.y;this.time+=dt;this.previous.copy(this.root.position);this.muzzleTime=Math.max(0,this.muzzleTime-dt);this.contactCooldown=Math.max(0,this.contactCooldown-dt);
    this.updateBullets(dt,from,player);
    if(this.profile.autoSpawn&&allowSpawn&&advancePoliceTrigger(this.state,dt,speed,this.actor.loaded))this.spawn(player,speed);
    if(this.state.phase==='down'){
      if(!this.profile.autoSpawn){
        this.wreckTime+=dt;this.root.rotation.z=Math.min(.7,this.wreckTime*.8);
        this.root.position.y=-Math.max(0,this.wreckTime-.35)*1.8;
        if(this.wreckTime>1.5){this.root.visible=false;this.actor.gone=true;}
        this.lights(false);return;
      }
      if(this.actor.mode==='fall'){
        const a=this.actor;a.flyTime+=dt;const pose=wheelchairFlight(a.flyTime);
        this.root.position.set(a.flyStart.x+a.flyX*a.flyTime,a.flyStart.y+pose.y,a.flyStart.z+a.flyZ*a.flyTime);this.root.rotation.set(pose.pitch,a.flyYaw+pose.yaw,pose.roll);
        if(pose.gone){this.root.visible=false;a.gone=true;this.state.phase='idle';this.state.cooldown=24;this.state.fastTime=0;}
      }this.lights(false);return;
    }
    if(!this.active){this.lights(false);return;}
    const aiDt = dt * signatureMotion(this.actor, powerTime);
    const s=this.state;s.age+=aiDt;s.attackIn-=aiDt;s.shotIn-=aiDt;
    const playerTrack=nearestTrack(player.x,player.z),center=sampleTrack(playerTrack.progress);
    const gap=forwardTrackGap(this.progress,playerTrack.progress,TRACK_LENGTH);
    const playerLane=clamp((player.x-center.position.x)*center.tangent.z-(player.z-center.position.z)*center.tangent.x,-TRACK_WIDTH/2+2.2,TRACK_WIDTH/2-2.2);
    if(Math.abs(gap)>105)s.escapeTime+=aiDt;else s.escapeTime=0;
    if(s.escapeTime>4){this.root.visible=false;this.actor.gone=true;s.phase='idle';s.cooldown=12;this.lights(false);this.onEscape();return;}
    let targetLane=playerLane,desiredSpeed=clamp(Math.max(0,speed)+(gap>10?9:gap>2?3:-8),5,this.profile.maxSpeed);
    if(s.phase==='recover'){s.recover-=aiDt;desiredSpeed=Math.max(8,speed-10);targetLane=this.lane;if(s.recover<=0)s.phase='chase';}
    else if(s.phase==='chase'&&s.age>2.5&&s.attackIn<=0&&gap>2&&gap<15){s.phase='windup';s.windup=.55;s.ramLane=playerLane;this.onSound('policeThreat',this.root.position);}
    else if(s.phase==='windup'){s.windup-=aiDt;desiredSpeed=Math.max(6,speed-2);targetLane=s.ramLane;if(s.windup<=0){s.phase='ram';s.ramTime=.8;}}
    else if(s.phase==='ram'){s.ramTime-=aiDt;desiredSpeed=clamp(speed+this.profile.ramBonus,25,this.profile.ramSpeed);targetLane=s.ramLane;if(s.ramTime<=0){s.phase='recover';s.recover=1.8;s.attackIn=3.1;}}
    this.speed=aiDt===0?0:THREE.MathUtils.damp(this.speed,desiredSpeed,s.phase==='ram'?7:3.5,aiDt);
    this.lane=clamp(THREE.MathUtils.damp(this.lane,targetLane,s.phase==='ram'?4:2,aiDt),-TRACK_WIDTH/2+2.2,TRACK_WIDTH/2-2.2);
    this.progress=(this.progress+this.speed*aiDt/TRACK_LENGTH+1)%1;
    const at=sampleTrack(this.progress,this.lane);this.root.position.copy(at.position);this.root.rotation.set(0,at.heading,Math.sin(this.time*11)*.012);
    if(aiDt>0&&s.shotIn<=0&&s.age>3&&gap>5&&gap<this.profile.shotRange&&s.phase!=='recover'){this.shoot(player,heading,speed);s.shotIn=this.profile.shotInterval;}
    const body = this.profile.body && { ...this.profile.body, playerHeading: heading, fromHeading: previousHeading, heading: at.heading };
    const contact = body
      ? vehicleContactSweep(from, player, this.previous, this.root.position, body)
      : kartContactSweep(from, player, this.previous, this.root.position);
    const stillTouching = body
      ? vehicleContactSweep(player, player, this.root.position, this.root.position, { ...body, fromHeading: at.heading, padding: .65 })
      : player.distanceTo(this.root.position) <= 3.4;
    if (!stillTouching) this.touching = false;
    if (contact && player.y < 1.2 && !this.touching && this.contactCooldown <= 0) {
      const p = { x: contact.nx * 2.75, z: contact.nz * 2.75, heading, speed };
      const c = { x: 0, z: 0, heading: at.heading, speed: this.speed,
        vx: (this.root.position.x-this.previous.x)/dt, vz: (this.root.position.z-this.previous.z)/dt };
      const impact = rivalContact(p, c);
      if (impact.enemyRam || impact.playerRam) {
        this.touching = true; this.contactCooldown = .75;
        // Both drivers contribute to a head-on crash. Resolve the enemy's ram
        // first so player damage cannot be discarded or a wreck revived.
        if (impact.enemyRam) {
          this.onEnemyRam(contact.nx);
          s.phase = 'recover'; s.recover = 2; s.attackIn = 3; this.speed *= .68;
        }
        if (impact.playerRam) this.onPlayerRam(this.actor, `ram:${++this.contactSerial}`);
      }
    }
    this.lights(this.active);
  }
  dispose(){this.sirenLight.removeFromParent();this.reset();this.root.removeFromParent();this.bulletRoot.removeFromParent();for(const g of this.geometries)g.dispose();for(const m of this.materials)m.dispose();this.glowTexture.dispose();}
}
