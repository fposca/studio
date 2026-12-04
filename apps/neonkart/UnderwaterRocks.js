import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { sampleTrack, TRACK_WIDTH } from './track.js';

function erodedRock(variant,detail) {
  const raw=new THREE.IcosahedronGeometry(1,detail),p=raw.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),phase=variant*2.13;
    const broad=Math.sin(x*3.1+phase)*Math.cos(z*3.8-y)*.13+Math.sin(y*4.2+z*2.8+phase)*.1;
    const ridge=Math.sin(y*12+Math.sin(x*4+z*3)+phase)*.035;
    const fissure=Math.exp(-((x*.9+z*.65-.22)**2)*90)*smooth(-.8,.4,y)*.15;
    const radius=1+broad+ridge-fissure;
    p.setXYZ(i,x*radius,Math.max(-.66,y*radius),z*radius);
  }
  raw.deleteAttribute('normal');
  const g=mergeVertices(raw,1e-4);raw.dispose();g.computeVertexNormals();return g;
}
const smooth=(a,b,x)=>{const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

export function createUnderwaterRocks({root,geo,rock,rockLight,rand,seabedHeight}) {
  const d=new THREE.Object3D(),color=new THREE.Color(),batches=[];
  for(let variant=0;variant<3;variant++){
    const levels=[2,3,5].map(detail=>geo(erodedRock(variant,detail)));
    const batch=new THREE.InstancedMesh(levels[2],variant===1?rockLight:rock,90);batches.push({batch,levels});
    batch.name=`Roca erosionada / variedad ${variant+1}`;batch.receiveShadow=true;root.add(batch);
    for(let i=0;i<90;i++){
      const n=i*3+variant,side=n%2?1:-1,p=sampleTrack((n*.61803398875)%1,side*(TRACK_WIDTH/2+7+rand()*34));
      const height=1.2+rand()*3.8;
      d.position.set(p.position.x,seabedHeight(p.position.x,p.position.z)+height*.34,p.position.z);
      d.rotation.set((rand()-.5)*.16,rand()*Math.PI*2,(rand()-.5)*.16);
      d.scale.set(1.3+rand()*4.5,height,1.4+rand()*4.2);d.updateMatrix();batch.setMatrixAt(i,d.matrix);
      color.setHSL(.13+rand()*.08,.06+rand()*.12,.62+rand()*.27);batch.setColorAt(i,color);
    }
    batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true;batch.computeBoundingSphere();
  }
  // Smaller stones anchor the big formations and break up the sand silhouette.
  const rubble=new THREE.InstancedMesh(geo(erodedRock(4,1)),rockLight,420);rubble.name='Cantos y fragmentos del arrecife';rubble.receiveShadow=true;root.add(rubble);
  for(let i=0;i<rubble.count;i++){
    const p=sampleTrack((i*.381966)%1,(i%2?1:-1)*(TRACK_WIDTH/2+2.4+rand()*30)),size=.12+rand()*.55;
    d.position.set(p.position.x,seabedHeight(p.position.x,p.position.z)+size*.2,p.position.z);d.rotation.set(rand()*.3,rand()*Math.PI*2,rand()*.2);d.scale.set(size*1.3,size*.65,size);d.updateMatrix();rubble.setMatrixAt(i,d.matrix);
    color.setScalar(.65+rand()*.35);rubble.setColorAt(i,color);
  }
  rubble.instanceMatrix.needsUpdate=rubble.instanceColor.needsUpdate=true;
  return {setQuality(tier){const detail=tier==='low'?0:tier==='medium'?1:2;for(const {batch,levels} of batches){batch.geometry=levels[detail];batch.computeBoundingSphere();}}};
}
