import * as THREE from 'three';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { createHarborStartGate } from './PuertoMaderoStartGate.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createUnderwaterMaterials } from './UnderwaterMaterials.js';
import { createUnderwaterAtmosphere } from './UnderwaterAtmosphere.js';
import { createUnderwaterRocks } from './UnderwaterRocks.js';

// A drivable causeway on the sea floor. Shared geometry and instancing keep
// the reef dense without making the mobile renderer draw every pebble alone.
export function createUnderwaterTrackScenery(scene, renderer) {
  const root = new THREE.Group(); root.name = 'NeonKart / abismo submarino'; scene.add(root);
  const previous = { background: scene.background, fog: scene.fog };
  scene.background = new THREE.Color(0x073445);
  scene.fog = new THREE.FogExp2(0x126579, .009);
  const geometries = new Set(), materials = new Set(), textures = new Set(), lights = [];
  const geo = g => (geometries.add(g), g), mat = m => (materials.add(m), m);
  let seed = 739104; const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const surfaces = createUnderwaterMaterials({ mat, textures, renderer });
  const {road,sand,rock,rockLight,steel} = surfaces;
  const coral = [0xe77890,0xefa977,0x4cbba8,0xc190c7].map(color => mat(new THREE.MeshStandardMaterial({ color, roughness: .7, emissive: color, emissiveIntensity: .12, flatShading:true })));
  const glow = mat(new THREE.MeshBasicMaterial({ color: 0x69eaf0, toneMapped:false, side:THREE.DoubleSide }));
  function ribbon(lane,width,y,segments=360) { const vertices=[],uv=[],indices=[];
    for(let i=0;i<=segments;i++){ const p=sampleTrack(i/segments); for(const side of [-1,1]){const offset=lane+side*width/2;vertices.push(p.position.x+p.tangent.z*offset,y,p.position.z-p.tangent.x*offset);uv.push(side<0?0:width/4.5,i/segments*TRACK_LENGTH/4.5);} if(i<segments){const a=i*2;indices.push(a,a+2,a+1,a+1,a+2,a+3);} }
    const g=geo(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
  }
  function mesh(g,m,name,parent=root){const o=new THREE.Mesh(g,m);o.name=name;o.receiveShadow=true;parent.add(o);return o;}
  const seabedHeight=(x,z)=>-1.05+Math.sin(x*.055+Math.sin(z*.031))*.24+Math.cos(z*.074)*.17;
  const seabed=geo(new THREE.PlaneGeometry(1400,1400,140,140).rotateX(-Math.PI/2));
  const points=seabed.attributes.position,uvs=seabed.attributes.uv;
  for(let i=0;i<points.count;i++){const x=points.getX(i),z=points.getZ(i);points.setY(i,seabedHeight(x,z));uvs.setXY(i,x/5,z/5);}
  seabed.computeVertexNormals();mesh(seabed,sand,'Fondo marino / arena ondulada');

  mesh(ribbon(0,TRACK_WIDTH,-.08),road,'Ruta sumergida de piedra');
  for(const side of [-1,1]){ mesh(ribbon(side*(TRACK_WIDTH/2+.45),1.2,-.035),steel,'Borde reforzado'); mesh(ribbon(side*(TRACK_WIDTH/2+.24),.16,.01),glow,'Guia luminosa'); }
  const grid = mat(new THREE.MeshStandardMaterial({color:0xc5e7dc,roughness:.76,transparent:true,opacity:.82,side:THREE.DoubleSide}));
  const d=new THREE.Object3D();
  const laneMarks=new THREE.InstancedMesh(geo(new THREE.BoxGeometry(.13,.018,2.3)),grid,Math.floor(TRACK_LENGTH/6));root.add(laneMarks);
  for(let i=0;i<laneMarks.count;i++){const p=sampleTrack(i/laneMarks.count);d.position.set(p.position.x,.02,p.position.z);d.rotation.set(0,p.heading,0);d.scale.set(1,1,1);d.updateMatrix();laneMarks.setMatrixAt(i,d.matrix);}laneMarks.instanceMatrix.needsUpdate=true;
  const railPost=geo(new THREE.CylinderGeometry(.12,.16,1.35,7)),rail=geo(new THREE.BoxGeometry(.16,.14,3.5));
  const posts=new THREE.InstancedMesh(railPost,steel,160),bars=new THREE.InstancedMesh(rail,steel,160);root.add(posts,bars);
  for(let i=0;i<160;i++){const p=sampleTrack((i>>1)/80,(i%2?1:-1)*(TRACK_WIDTH/2+1.05));d.position.set(p.position.x,.6,p.position.z);d.rotation.set(0,p.heading,0);d.scale.set(1,1,1);d.updateMatrix();posts.setMatrixAt(i,d.matrix);d.position.y=1.12;d.updateMatrix();bars.setMatrixAt(i,d.matrix);}posts.instanceMatrix.needsUpdate=bars.instanceMatrix.needsUpdate=true;
  const branches=[];
  for(let i=0;i<7;i++){const angle=i*Math.PI*2/6;const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(Math.cos(angle)*.13,.28,Math.sin(angle)*.13),new THREE.Vector3(Math.cos(angle)*.36,.55+(i%3)*.09,Math.sin(angle)*.36),new THREE.Vector3(Math.cos(angle)*.48,.82+(i%3)*.11,Math.sin(angle)*.48)]);branches.push(new THREE.TubeGeometry(curve,6,.065,5,false));}
  const coralGeo=geo(mergeGeometries(branches));branches.forEach(g=>g.dispose());

  const reefRocks=createUnderwaterRocks({root,geo,rock,rockLight,rand,seabedHeight});
  for(let color=0;color<4;color++){const batch=new THREE.InstancedMesh(coralGeo,coral[color],90);root.add(batch);for(let i=0;i<90;i++){const p=sampleTrack(((i*4+color)*.3847)%1,((i+color)%2?1:-1)*(TRACK_WIDTH/2+5+rand()*22));d.position.set(p.position.x,seabedHeight(p.position.x,p.position.z)-.07,p.position.z);d.rotation.set(rand()*.35,rand()*6.28,rand()*.35);d.scale.set(.35+rand()*.9,1.1+rand()*3,.35+rand()*.9);d.updateMatrix();batch.setMatrixAt(i,d.matrix);}batch.instanceMatrix.needsUpdate=true;}
  const atmosphere=createUnderwaterAtmosphere(root,{geo,mat});
  const rayGeo=geo(new THREE.PlaneGeometry(10,150));const rayData=new Uint8Array(32*128*4);
  for(let y=0;y<128;y++)for(let x=0;x<32;x++){const v=Math.round(255*Math.pow(Math.sin(x/31*Math.PI),3)*Math.pow(Math.sin(y/127*Math.PI),1.2));rayData.set([v,v,v,255],(y*32+x)*4);}
  const rayMask=new THREE.DataTexture(rayData,32,128);rayMask.magFilter=THREE.LinearFilter;rayMask.needsUpdate=true;textures.add(rayMask);
  const rayMat=mat(new THREE.MeshBasicMaterial({color:0x9eece9,alphaMap:rayMask,transparent:true,opacity:.095,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
  for(let i=0;i<18;i++){const p=sampleTrack(i/18,(i%2?1:-1)*19),r=mesh(rayGeo,rayMat,'Haz de luz filtrada');r.position.set(p.position.x,58,p.position.z);r.rotation.set(.05,i*.75,0);r.scale.set(.8+rand()*.6,1,1);}
  const startGate=createHarborStartGate({root,geo,mat,canvas:(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;textures.add(t);return t;},maps:surfaces.maps,identity:{number:'15',title:'ABISMO SUBMARINO',region:'NIVEL FINAL',subtitle:'ARRECIFE / DEPREDADORES / GRAN PREMIO',steel:0x173b52,accent:0x64e5eb,emissiveAccent:0x128997,surfaceHeight:.04}});
  const sun=new THREE.DirectionalLight(0x86e9e7,2);sun.position.set(-70,100,40);scene.add(sun,sun.target);lights.push(sun);
  const hemi=new THREE.HemisphereLight(0x81cdd0,0x08222f,1.1);scene.add(hemi);lights.push(hemi);
  return {root,ready:surfaces.ready,cameraSolids:[],colliders:[],buildings:[],setQuality(tier){atmosphere.setQuality(tier);reefRocks.setQuality(tier);},
    update(time,racing,position,countdown=null,motion={}){startGate.update(racing,countdown);const p=position||sampleTrack(0).position;surfaces.update(time);atmosphere.update(time,p,motion);sun.position.set(p.x-70,100,p.z+40);sun.target.position.set(p.x,0,p.z);sun.target.updateMatrixWorld();},
    dispose(){surfaces.dispose();root.removeFromParent();for(const l of lights)l.removeFromParent();sun.target.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());Object.assign(scene,previous);}
  };
}
