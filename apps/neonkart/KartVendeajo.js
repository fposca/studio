import * as THREE from 'three';
import { KartSoundBarrier } from './KartSoundBarrier.js';
import { nearestTrack, sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { VENDEAJO_CIRCUITS, VENDEAJO_HEALTH, damageVendeajo, newVendeajoState, roadblockContact } from './kartVendeajoRules.js';

const modelUrl = new URL('./models/web/camioneta-vendeajo.glb', import.meta.url).href;
const audioUrl = new URL('../../src/assets/neonboy-animaciones/neonkart/enemigos/camioneta-vendeajo.mp3', import.meta.url).href;
const clamp = THREE.MathUtils.clamp;

export class KartVendeajo {
  static supports(circuit) { return VENDEAJO_CIRCUITS.includes(circuit); }
  static get modelUrl() { return modelUrl; }

  constructor(scene, callbacks = {}) {
    this.scene = scene; Object.assign(this, callbacks);
    this.root = new THREE.Group(); this.root.name = 'Camioneta vendeajo / bloqueo'; scene.add(this.root);
    this.root.visible = false;
    this.state = newVendeajoState(); this.loaded = false;
    this.actor = {kind:'vendeajo', holder:this.root, gone:true, mode:'walk', hitRadius:2.2, hitHeight:1.6};
    this.progress = 0; this.speed = 7; this.contactSerial = 0; this.destroyTime = 0;
    this.audio = new Audio(audioUrl); this.audio.preload = 'none'; this.audio.loop = true; this.audio.volume = 0;
    this.ownedGeometries = []; this.ownedMaterials = [];
    const geometry = g => {this.ownedGeometries.push(g); return g;};
    const material = m => {this.ownedMaterials.push(m); return m;};
    this.soundBarrier = new KartSoundBarrier(TRACK_WIDTH / 2 - 1.1);
    this.gate = this.soundBarrier.root;
    this.root.add(this.gate);
    this.healthBar = new THREE.Group(); this.healthBar.position.y=4.3; this.root.add(this.healthBar);
    const healthGeometry=geometry(new THREE.BoxGeometry(.9,.14,.06));
    this.healthSegments=[];
    for(let i=0;i<VENDEAJO_HEALTH;i++){
      const mesh=new THREE.Mesh(healthGeometry,material(new THREE.MeshBasicMaterial({color:0xffa648,depthTest:false,toneMapped:false})));
      mesh.position.x=(i-1)*1.02;this.healthBar.add(mesh);this.healthSegments.push(mesh);
    }
  }

  attach(source) {
    const model=source.scene;
    model.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(model), size=box.getSize(new THREE.Vector3());
    if(size.y<.001) throw Error('Camioneta vacía');
    const scale=Math.min(3.2/size.y,5.6/Math.max(size.x,size.z));
    const normalize=new THREE.Group();normalize.scale.setScalar(scale);
    normalize.position.set(-(box.min.x+box.max.x)*.5*scale,-box.min.y*scale,-(box.min.z+box.max.z)*.5*scale);
    normalize.add(model);
    const orientation=new THREE.Group(); orientation.rotation.y=-Math.PI/2;orientation.add(normalize);
    this.root.add(orientation);this.model=orientation;
    model.traverse(object=>{if(object.isMesh){object.castShadow=true;object.receiveShadow=true;}});
    this.loaded=true;
    return {sourceSize:size.toArray(),worldSize:size.clone().multiplyScalar(scale).toArray()};
  }

  reset() {
    this.state=newVendeajoState();this.root.visible=false;this.soundBarrier.reset();this.actor.gone=true;
    this.progress=0;this.destroyTime=0;this.contactSerial=0;
    this.root.position.set(0,0,0);this.root.rotation.set(0,0,0);this.model?.rotation.set(0,-Math.PI/2,0);this.model?.position.set(0,0,0);
    for(const segment of this.healthSegments)segment.visible=true;
    this.audio.pause();this.audio.currentTime=0;
  }

  spawn(player) {
    if (!this.loaded || this.state.phase !== 'waiting') return false;
    this.progress=(nearestTrack(player.x,player.z).progress+Math.min(.13,68/TRACK_LENGTH))%1;
    this.state.phase='active';this.actor.gone=false;this.root.visible=true;
    this.place();this.onSpawn?.();return true;
  }

  place() {
    const path=sampleTrack(this.progress);
    this.root.position.copy(path.position);this.root.rotation.set(0,path.heading,0);
    this.tangent=path.tangent;
  }

  hit(kind, token, time) {
    if(!damageVendeajo(this.state,kind,token,time))return false;
    this.healthSegments.forEach((segment,index)=>{segment.visible=index<this.state.health;});
    this.soundBarrier.hit(this.state.health, VENDEAJO_HEALTH);
    this.onHit?.(this.state.health,kind,this.root.position);
    if(this.state.phase==='destroyed'){
      this.destroyTime=0;this.actor.gone=true;this.gate.visible=false;this.audio.pause();this.onDestroy?.(this.root.position);
    }
    return true;
  }

  blockPlayer(from,to,speed,time) {
    if(this.state.phase!=='active')return null;
    const contact=roadblockContact(from,to,this.root.position,this.tangent,TRACK_WIDTH/2-1.1);
    if(!contact)return null;
    const ram=Math.abs(speed)>2.5;
    if(ram)this.hit('ram',`ram:${++this.contactSerial}`,time);
    return {...contact,hit:ram,speed:Math.max(0,speed*.18)};
  }

  update(dt,player,{active,muted,volume}) {
    if(dt>0&&this.state.phase==='active'){
      this.progress=(this.progress+this.speed*dt/TRACK_LENGTH)%1;this.place();
      this.soundBarrier.update(dt);
    }else if(dt>0&&this.state.phase==='destroyed'){
      this.destroyTime+=dt;
      if(this.model){this.model.rotation.z=Math.min(1.2,this.destroyTime*1.6);this.model.position.y=-Math.max(0,this.destroyTime-.45)*1.5;}
      if(this.destroyTime>2)this.root.visible=false;
    }
    this.updateAudio(player,active,muted,volume);
  }

  updateAudio(player,active,muted,volume) {
    const distance=this.root.position.distanceTo(player);
    const audible=active&&!muted&&this.state.phase==='active'&&distance<95&&volume>0;
    if(!audible){if(!this.audio.paused)this.audio.pause();return;}
    this.audio.volume=clamp((1-distance/95)*.5*volume,0,1);
    if(this.audio.paused)this.audio.play().catch(()=>{});
  }

  dispose() {
    this.audio.pause();this.audio.removeAttribute('src');this.audio.load();
    const geometries=new Set(),materials=new Set(),textures=new Set();
    this.model?.traverse(object=>{if(!object.isMesh)return;geometries.add(object.geometry);
      for(const material of [].concat(object.material||[])){materials.add(material);for(const value of Object.values(material))if(value?.isTexture)textures.add(value);}});
    geometries.forEach(geo=>geo.dispose());materials.forEach(mat=>mat.dispose());textures.forEach(tex=>tex.dispose());
    for(const geo of this.ownedGeometries)geo.dispose();for(const mat of this.ownedMaterials)mat.dispose();
    this.soundBarrier.dispose();
    this.root.removeFromParent();
  }
}
