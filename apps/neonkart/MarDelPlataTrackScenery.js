import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { createHarborStartGate } from './PuertoMaderoStartGate.js';
import { createMarDelPlataSky } from './MarDelPlataSky.js';
import { createMarDelPlataRoad } from './MarDelPlataRoad.js';
import { createMarDelPlataArchitecture } from './MarDelPlataArchitecture.js';
import { createMarDelPlataSeaLion } from './MarDelPlataSeaLion.js';
import { createMarDelPlataCoast } from './MarDelPlataCoast.js';

// A night circuit along the Bristol waterfront. Meter-scale surface maps and
// instanced architectural details retain depth without duplicating every mesh.
export function createMarDelPlataTrackScenery(scene, renderer) {
  const root = new THREE.Group(); root.name = 'Mar del Plata / rambla nocturna'; scene.add(root);
  const previous = { background: scene.background, environment: scene.environment, environmentIntensity: scene.environmentIntensity, fog: scene.fog };
  const geometries = new Set(), materials = new Set(), textures = new Set();
  const geo = g => (geometries.add(g), g), mat = m => (materials.add(m), m);
  let seed = 13047; const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  function canvas(w,h,draw) { const c=document.createElement('canvas'); c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer?.capabilities.getMaxAnisotropy()||4);textures.add(t);return t; }
  function part(g,m,x,y,z,sx=1,sy=1,sz=1,parent=root) {const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=sy>3;o.receiveShadow=true;parent.add(o);return o;}
  const box=geo(new THREE.BoxGeometry(1,1,1)), cylinder=geo(new THREE.CylinderGeometry(1,1,1,12));
  const sky=createMarDelPlataSky({scene,textures,renderer});
  const coastalRoad=createMarDelPlataRoad({root,geo,mat,canvas,rand});
  const maps=coastalRoad.maps,stoneMap=maps.stone;
  const pale=mat(new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.025,color:0xd9d3c6,roughness:.82}));
  const steel=mat(new THREE.MeshStandardMaterial({color:0x304c59,metalness:.6,roughness:.46}));
  const dark=mat(new THREE.MeshStandardMaterial({color:0x132536,metalness:.2,roughness:.7}));
  const warm=mat(new THREE.MeshStandardMaterial({color:0xffe7ad,emissive:0xffbd61,emissiveIntensity:2.3,roughness:.22}));
  const landMap=maps.paving.clone();landMap.repeat.set(180,240);textures.add(landMap);
  const land=part(geo(new THREE.PlaneGeometry(900,1200).rotateX(-Math.PI/2)),mat(new THREE.MeshStandardMaterial({color:0x747c7d,map:landMap,roughness:1})),290,-.32,0);land.receiveShadow=true;
  const coast=createMarDelPlataCoast({root,geo,mat,canvas,rand});
  const dummy=new THREE.Object3D(), batches=new Map();
  function inst(g,m,x,y,z,sx,sy,sz,angle=0){const key=g.uuid+'/'+m.uuid;if(!batches.has(key))batches.set(key,{g,m,a:[]});dummy.position.set(x,y,z);dummy.rotation.set(0,angle,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();batches.get(key).a.push(dummy.matrix.clone());}
  const lampPositions=[];
  for(let i=0;i<24;i++){
    const t=i/24,p=sampleTrack(t,-TRACK_WIDTH/2-4.4),arm=sampleTrack(t,-TRACK_WIDTH/2-2.9),head=sampleTrack(t,-TRACK_WIDTH/2-1.5);
    inst(box,pale,p.position.x,.16,p.position.z,.65,.32,.65,p.heading);
    inst(cylinder,steel,p.position.x,3.45,p.position.z,.105,6.6,.105);
    inst(cylinder,steel,p.position.x,.55,p.position.z,.2,.7,.2);
    inst(box,steel,arm.position.x,6.65,arm.position.z,3.1,.14,.16,p.heading);
    inst(box,dark,head.position.x,6.66,head.position.z,.72,.25,1.1,p.heading);
    inst(box,warm,head.position.x,6.51,head.position.z,.57,.035,.87,p.heading);
    lampPositions.push(new THREE.Vector3(head.position.x,6.3,head.position.z));
  }
  // Guardrail follows the whole sea-facing edge and leaves the driving lane open.
  const rail=[];for(let i=0;i<180;i++){const p=sampleTrack(i/180,TRACK_WIDTH/2+5.55);rail.push(new THREE.Vector3(p.position.x,1.05,p.position.z));inst(cylinder,steel,p.position.x,.54,p.position.z,.055,1.05,.055);}
  for(const height of [.53,1.04]){const points=rail.map(v=>new THREE.Vector3(v.x,height,v.z));const o=new THREE.Mesh(geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),360,.045,5,true)),steel);o.name='Baranda de la rambla';root.add(o);}
  for(const {g,m,a} of batches.values()){const o=new THREE.InstancedMesh(g,m,a.length);a.forEach((matrix,i)=>o.setMatrixAt(i,matrix));o.instanceMatrix.needsUpdate=true;o.frustumCulled=false;root.add(o);}
  // Checkered starting grid and a gantry with countdown lamps.
  const startGate=createHarborStartGate({root,geo,mat,canvas,maps,identity:{number:'11',title:'MAR DEL PLATA',region:'BUENOS AIRES',subtitle:'RAMBLA  /  PLAYA BRISTOL  /  GRAN PREMIO',steel:0x263444,accent:0x66b9d7,emissiveAccent:0x287da1,surfaceHeight:.04}});
  const architecture=createMarDelPlataArchitecture({root,geo,mat,canvas,maps,rand});
  createMarDelPlataSeaLion({root,geo,mat,canvas,rand});
  // Four moving light slots illuminate the nearest lamps; the luminous fixtures
  // and inexpensive baked light pools continue along the full course.
  const lamps=[],streetLights=[];
  for(let i=0;i<4;i++){const l=new THREE.PointLight(0xffd09a,165,37,2);scene.add(l);lamps.push(l);streetLights.push(l);}
  for(const z of [-48,0,45]){const l=new THREE.PointLight(0xffc68c,230,52,2);l.position.set(-108,10,z);scene.add(l);lamps.push(l);}
  const moonLight=new THREE.DirectionalLight(0xb8cce3,1.9);moonLight.position.set(-120,160,90);moonLight.castShadow=true;
  moonLight.shadow.mapSize.set(1024,1024);moonLight.shadow.normalBias=.045;moonLight.shadow.bias=-.00015;
  Object.assign(moonLight.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:350});moonLight.shadow.camera.updateProjectionMatrix();
  scene.add(moonLight,moonLight.target);
  const hemi=new THREE.HemisphereLight(0xa4b8cd,0x4d4e4c,.66);scene.add(hemi);
  let lightAt=-Infinity,lightCount=4;
  function updateLights(time,position){
    if(!position)return;
    if(time-lightAt>.25||time<lightAt){
      lightAt=time;
      const nearest=lampPositions.map((p,i)=>({i,d:p.distanceToSquared(position)})).sort((a,b)=>a.d-b.d);
      streetLights.forEach((light,i)=>{light.position.copy(lampPositions[nearest[i].i]);light.visible=i<lightCount;});
    }
    moonLight.position.set(position.x-70,150,position.z+95);moonLight.target.position.copy(position);moonLight.target.updateMatrixWorld();
  }
  updateLights(0,sampleTrack(0).position);
  return {root,ready:sky.ready,cameraSolids:[],colliders:[],buildings:[],setQuality(tier){architecture.setQuality(tier);lightCount=tier==='low'?2:4;lightAt=-Infinity;},
    update(time,racing,position,countdown=null){coast.update(time,scene.fog);startGate.update(racing,countdown);updateLights(time,position);},
    dispose(){sky.dispose();root.removeFromParent();for(const l of lamps)l.removeFromParent();moonLight.removeFromParent();moonLight.target.removeFromParent();moonLight.shadow.dispose();hemi.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());Object.assign(scene,previous);}
  };
}
