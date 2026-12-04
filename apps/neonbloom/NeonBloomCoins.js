import { caminitoPoint } from './NeonBloomCaminitoPath.js';
import * as THREE from 'three';
import { createBloomCoinArt } from './NeonBloomCoinArt.js';
import { coinHitTime } from '../neonkart/kartCoinRules.js';

// Trails lead players across each playable area. Their different rhythms keep
// the four stages from looking like repeated rows on the same track.
export function bloomCoinPositions(stage) {
  const coins=[];
  const add=(x,z)=>coins.push({x,z,y:1.12,radius:.98,collected:false});
  if(stage===0){
    for(let i=0;i<8;i++){const z=-7+i*3;add([-2.1,0,2.1,0][i%4],z);add([0,2.8,0,-2.8][i%4],z+1.1);}
    for(let i=0;i<8;i++){const z=23+i*2.1;add([-3,0,3,0][i%4],z);add([2.7,-2.7,0,2.7][i%4],z+.7);}
  }else if(stage===1){
    for(let i=0;i<10;i++){const z=46+i*1.75;add([-3.4,0,3.4,0][i%4],z);add([2.8,-2.8,-2.8,2.8][i%4],z+.7);}
  }else if(stage===2){
    for(let i=0;i<34;i++){const z=12-i*3.25;add(-125+[-4,0,4,1.8,-2][i%5],z);if(i%5===2)add(-129,z-1.1);}
  }else if(stage===4){
    for(let i=0;i<78;i++){const p=caminitoPoint(.004+i*.00435,[-3,0,3,6,-5][i%5]);add(p.x,p.z);}
  }else if(stage===3){
    for(let i=0;i<62;i++){const z=91-i*5;add([16.6,20,24,22,18][i%5],z);if(i%5===2)add(17,z-1.3);}
  }
  return coins;
}

export class NeonBloomCoins {
  constructor(scene) {
    this.root=new THREE.Group();this.root.name='Zombie Neon / monedas N';scene.add(this.root);
    this.art=createBloomCoinArt();
    const {dispose,...parts}=this.art;Object.assign(this,parts);
    const capacity=Math.max(...[0,1,2,3,4].map(index=>bloomCoinPositions(index).length));
    this.body=new THREE.InstancedMesh(this.bodyGeometry,this.bodyMaterial,capacity);
    this.face=new THREE.InstancedMesh(this.faceGeometry,this.faceMaterial,capacity);
    this.relief=new THREE.InstancedMesh(this.reliefGeometry,this.reliefMaterial,capacity);
    this.rings=new THREE.InstancedMesh(this.ringGeometry,this.ringMaterial,capacity);
    for(const mesh of [this.body,this.face,this.relief,this.rings]){mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.root.add(mesh);}
    this.transform=new THREE.Object3D();this.coins=[];this.stage=-1;this.elapsed=0;this.collected=0;
    this.root.visible=false;
  }
  setStage(stage) {
    this.stage=stage;this.coins=bloomCoinPositions(stage);this.collected=0;this.elapsed=0;
    for(const mesh of [this.body,this.face,this.relief,this.rings])mesh.count=this.coins.length;
    this.root.visible=this.coins.length>0;this.update(0);
  }
  hide(){this.root.visible=false;}
  collect(previous,current,onCollect,driving=false) {
    const hits=[];
    for(const coin of this.coins){const time=coinHitTime(previous,current,coin,driving?1.9:1);if(time!==null)hits.push({coin,time});}
    hits.sort((a,b)=>a.time-b.time);
    for(const {coin} of hits){coin.collected=true;this.collected++;onCollect(coin);}
    if(hits.length)this.update(0);
    return hits.length;
  }
  update(dt) {
    this.elapsed+=dt;this.ringMaterial.uniforms.time.value=this.elapsed;
    const object=this.transform;
    this.coins.forEach((coin,index)=>{
      const size=coin.collected ? .00001 : this.stage===3 ? .57 : .5;
      object.position.set(coin.x,coin.y+Math.sin(this.elapsed*2.8+index*.7)*.12,coin.z);
      object.rotation.set(0,this.elapsed*2.2+index*.8,0);object.scale.setScalar(size);object.updateMatrix();
      this.body.setMatrixAt(index,object.matrix);this.face.setMatrixAt(index,object.matrix);this.relief.setMatrixAt(index,object.matrix);
      object.position.set(coin.x,.035,coin.z);object.rotation.set(0,0,0);object.scale.setScalar(coin.collected ? .00001 : size);object.updateMatrix();
      this.rings.setMatrixAt(index,object.matrix);
    });
    for(const mesh of [this.body,this.face,this.relief,this.rings])mesh.instanceMatrix.needsUpdate=true;
  }
  dispose() {
    this.root.removeFromParent();
    this.art.dispose();
  }
}
