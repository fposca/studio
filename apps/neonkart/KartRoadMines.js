import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canDrive } from './track.js';
import { MINE_ARM_SECONDS, MINE_LIFE_SECONDS, MINE_LIMIT, mineTriggerTime, mineBlastHits } from './kartMineRules.js';

// Shared geometry and instanced batches keep a road full of mines inexpensive.
export class KartRoadMines {
  constructor(scene, effects, { onExplosion, onSound }) {
    this.effects = effects; this.onExplosion = onExplosion; this.onSound = onSound;
    this.root = new THREE.Group(); this.root.name = 'NeonKart / minas rojas'; scene.add(this.root);
    this.mines = []; this.waves = []; this.batches = []; this.dummy = new THREE.Object3D();
    const batch = (parts, material, pulse = false) => {
      const geometry = mergeGeometries(parts); parts.forEach(part => part.dispose());
      const mesh = new THREE.InstancedMesh(geometry, material, MINE_LIMIT);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0;
      this.root.add(mesh); this.batches.push({ mesh, pulse }); return mesh;
    };
    const metal = (color, roughness = .38) => new THREE.MeshStandardMaterial({color, metalness:.65, roughness});
    const cylinder = (a,b,h,y,sides=32) => new THREE.CylinderGeometry(a,b,h,sides).translate(0,y,0);
    batch([cylinder(.65,.74,.14,.13), cylinder(.48,.51,.09,.37)], metal(0x151b22));
    batch([cylinder(.59,.67,.18,.26), cylinder(.48,.52,.08,.4)], metal(0xb51023,.3));
    const bolts = [], fins = [];
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      bolts.push(cylinder(.035,.035,.035,.375,6).translate(Math.sin(a)*.55,0,Math.cos(a)*.55));
      fins.push(new THREE.BoxGeometry(.1,.07,.16).translate(0,.2,.66).rotateY(a));
    }
    batch([...bolts,...fins],metal(0x8b98a5));
    const ring = new THREE.TorusGeometry(.57,.024,6,48).rotateX(Math.PI/2).translate(0,.34,0);
    batch([ring,cylinder(.105,.105,.045,.46,16)],new THREE.MeshBasicMaterial({color:0xff283f,toneMapped:false}),true);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const c=canvas.getContext('2d');c.fillStyle='#3b080f';c.fillRect(0,0,256,256);
    c.strokeStyle='#ff5362';c.lineWidth=8;c.beginPath();c.arc(128,128,115,0,Math.PI*2);c.stroke();
    c.strokeStyle='#ffc365';c.lineWidth=12;
    for(let i=0;i<8;i++){c.beginPath();c.arc(128,128,94,i*Math.PI/4,i*Math.PI/4+.32);c.stroke();}
    c.textAlign='center';c.fillStyle='#fff0e2';c.font='900 90px sans-serif';c.fillText('!',128,132);
    c.font='bold 23px sans-serif';c.fillText('MINA',128,168);c.font='bold 12px sans-serif';c.fillText('NK / PROXIMIDAD',128,191);
    this.texture=new THREE.CanvasTexture(canvas);this.texture.colorSpace=THREE.SRGBColorSpace;
    batch([new THREE.CircleGeometry(.45,32).rotateX(-Math.PI/2).translate(0,.445,0)],new THREE.MeshBasicMaterial({map:this.texture,toneMapped:false}));
    batch([new THREE.RingGeometry(.78,.86,48).rotateX(-Math.PI/2).translate(0,.035,0)],
      new THREE.MeshBasicMaterial({color:0xff2539,transparent:true,opacity:.5,depthWrite:false,toneMapped:false}),true);
    this.waveGeometry=new THREE.RingGeometry(.88,1,48).rotateX(-Math.PI/2);
    this.waveMaterial=new THREE.MeshBasicMaterial({color:0xff4936,transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
  }
  drop(player, heading) {
    const position=player.clone();
    for(const distance of [2.6,1.5,0]) {
      position.set(player.x+Math.sin(heading)*distance,.035,player.z+Math.cos(heading)*distance);
      if(canDrive(position.x,position.z,.8))break;
    }
    if(!canDrive(position.x,position.z,.8))return false;
    if(this.mines.length>=MINE_LIMIT)this.mines.shift();
    this.mines.push({position,age:0,heading});this.onSound('mineDrop',position);this.sync();return true;
  }
  explode(mine, actors, trigger, at) {
    const position=mine.position.clone();position.y=.3;
    this.effects.impact(position,'fire');this.effects.impact(position,'fire');
    const wave=new THREE.Mesh(this.waveGeometry,this.waveMaterial.clone());
    wave.position.copy(mine.position);wave.position.y=.09;this.root.add(wave);this.waves.push({mesh:wave,age:0});
    this.onSound('bombImpact',position);
    // No owner exemption: the player is treated exactly like any other kart.
    this.onExplosion(position,actors.filter(actor=>actor===trigger||mineBlastHits(position,actor,at)));
  }
  update(dt, actors) {
    if(dt<=0)return;
    for(let i=this.mines.length-1;i>=0;i--) {
      const mine=this.mines[i];let trigger=null,first=Infinity;
      for(const actor of actors) {
        // Chasing enemies can reach a dropped mine before the owner's escape grace ends.
        const at=mineTriggerTime(mine,actor.from,actor.to,dt,actor.radius,actor.id==='player'?MINE_ARM_SECONDS:0);
        if(at!==null&&at<first){trigger=actor;first=at;}
      }
      const previousAge=mine.age;mine.age+=dt;
      if(trigger){this.explode(mine,actors,trigger,first);this.mines.splice(i,1);}
      else if(mine.age>=MINE_LIFE_SECONDS)this.mines.splice(i,1);
      else if(previousAge<MINE_ARM_SECONDS&&mine.age>=MINE_ARM_SECONDS)this.onSound('mineArmed',mine.position);
    }
    for(let i=this.waves.length-1;i>=0;i--){
      const wave=this.waves[i];wave.age+=dt;wave.mesh.scale.setScalar(.3+wave.age*8);
      wave.mesh.material.opacity=Math.max(0,1-wave.age/.55);
      if(wave.age>=.55){wave.mesh.removeFromParent();wave.mesh.material.dispose();this.waves.splice(i,1);}
    }
    this.sync();
  }
  sync() {
    for(const {mesh,pulse} of this.batches){
      mesh.count=this.mines.length;
      this.mines.forEach((mine,i)=>{
        this.dummy.position.copy(mine.position);this.dummy.rotation.set(0,mine.heading,0);
        const scale=pulse ? (mine.age<MINE_ARM_SECONDS ? .82 : 1+Math.sin(mine.age*10)*.045) : 1;
        this.dummy.scale.setScalar(scale);this.dummy.updateMatrix();mesh.setMatrixAt(i,this.dummy.matrix);
      });mesh.instanceMatrix.needsUpdate=true;
    }
  }
  reset(){this.mines.length=0;for(const wave of this.waves){wave.mesh.removeFromParent();wave.mesh.material.dispose();}this.waves.length=0;this.sync();}
  dispose(){this.reset();for(const {mesh} of this.batches){mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}this.texture.dispose();this.waveGeometry.dispose();this.waveMaterial.dispose();this.root.removeFromParent();}
}
