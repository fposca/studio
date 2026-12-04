import * as THREE from 'three';
import { sampleTrack, nearestTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { harborSurfaceMaps, harborAsphaltMaterial, createHarborWater } from './PuertoMaderoSurfaces.js';
import { buildHarborBridge, buildHarborArchitecture } from './PuertoMaderoStructures.js';
import { buildHarborRoadDetails } from './PuertoMaderoRoad.js';
import { buildHarborPromenade } from './PuertoMaderoPromenade.js';
import { createHarborStartGate } from './PuertoMaderoStartGate.js';
import { createUrbanNightSky } from './UrbanNightSky.js';

function ribbon(offset, width, y, tile = 5, segments = 440) {
  const vertices = [], uv = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const { position, tangent } = sampleTrack(i / segments);
    for (const side of [-1, 1]) {
      const lane = offset + side * width / 2;
      vertices.push(position.x + tangent.z * lane, y, position.z - tangent.x * lane);
      uv.push(side < 0 ? 0 : width / tile, i / segments * TRACK_LENGTH / tile);
    }
    if (i < segments) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices); g.computeVertexNormals(); return g;
}

export function createPuertoMaderoTrackScenery(scene, renderer) {
  const root = new THREE.Group(); root.name = 'NeonKart / Puerto Madero y Puente de la Mujer'; scene.add(root);
  const previous = { background: scene.background, environment: scene.environment, environmentIntensity: scene.environmentIntensity, fog: scene.fog };
  const geometries = new Set(), materials = new Set(), textures = new Set();
  const geo = g => (geometries.add(g), g);
  const mat = m => (materials.add(m), m);
  const boxGeo = geo(new THREE.BoxGeometry(1, 1, 1));
  const portGeo = geo(new THREE.SphereGeometry(1,8,6));
  const cylinderGeo = geo(new THREE.CylinderGeometry(1, 1, 1, 10));
  const dummy = new THREE.Object3D(), batches = new Map(), threadBatches = new Map();
  let seed = 3310;
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  function canvas(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; textures.add(t); return t;
  }
  const sky = createUrbanNightSky(74, { moonDirection: [-100, 112, 120], harbor: true }); textures.add(sky);
  scene.background = sky; scene.environment = sky; scene.environmentIntensity = .24;
  scene.fog = new THREE.Fog(0x18273a, 400, 940);
  const maps = harborSurfaceMaps(canvas, rand);
  const asphaltMap = maps.asphalt, paverMap = maps.paving;
  const groundMap=paverMap.clone();groundMap.repeat.set(150,150);textures.add(groundMap);
  const groundPaving=mat(new THREE.MeshStandardMaterial({map:groundMap,bumpMap:groundMap,bumpScale:.025,roughness:.9,side:THREE.DoubleSide}));
  const road = mat(harborAsphaltMaterial(asphaltMap));
  const stone = mat(new THREE.MeshStandardMaterial({color:0xaab9b8,map:maps.stone,bumpMap:maps.stone,bumpScale:.04,roughness:.84}));
  const concrete = mat(new THREE.MeshStandardMaterial({color:0xc6cfcc,map:maps.stone,bumpMap:maps.stone,bumpScale:.025,roughness:.79}));
  const dark = mat(new THREE.MeshStandardMaterial({color:0x26343c,metalness:.5,roughness:.5}));
  const white = mat(new THREE.MeshStandardMaterial({color:0xf0f4ec,metalness:.22,roughness:.45,side:THREE.DoubleSide}));
  const yellow = mat(new THREE.MeshBasicMaterial({color:0xf6d77c}));
  const shipDark = mat(new THREE.MeshStandardMaterial({color:0x253139,roughness:.8}));
  const timber = mat(new THREE.MeshStandardMaterial({color:0x8e6c4c,roughness:.9}));
  const lineMat = mat(new THREE.LineBasicMaterial({color:0xdde9dc,transparent:true,opacity:.8}));
  function mesh(g,m,name,parent=root){const o=new THREE.Mesh(geo(g),m);o.name=name;o.receiveShadow=true;parent.add(o);return o;}
  function part(m,x,y,z,sx,sy,sz,parent=root,name='Detalle portuario'){
    const o=new THREE.Mesh(boxGeo,m);o.name=name;o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=sy>3;o.receiveShadow=true;parent.add(o);return o;
  }
  function inst(g,m,x,y,z,sx,sy,sz,angle=0){const key=g.uuid+'/'+m.uuid;if(!batches.has(key))batches.set(key,{g,m,matrices:[]});
    dummy.position.set(x,y,z);dummy.rotation.set(0,angle,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();batches.get(key).matrices.push(dummy.matrix.clone());}
  function beam(a,b,r,m=white,parent=root){const v=new THREE.Vector3(...a),w=new THREE.Vector3(...b),o=new THREE.Mesh(cylinderGeo,m);
    o.position.copy(v).add(w).multiplyScalar(.5);o.scale.set(r,v.distanceTo(w),r);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),w.sub(v).normalize());o.castShadow=true;parent.add(o);return o;}
  function thread(a,b,m=lineMat,parent=root){if(!threadBatches.has(parent))threadBatches.set(parent,[]);threadBatches.get(parent).push(...a,...b);}
  const basins=[{x:0,z:-91,w:171,l:121},{x:0,z:78,w:171,l:133}];
  const plazaShape=new THREE.Shape();plazaShape.moveTo(-550,-550);plazaShape.lineTo(550,-550);plazaShape.lineTo(550,550);plazaShape.lineTo(-550,550);plazaShape.closePath();
  for(const b of basins){const hole=new THREE.Path();hole.moveTo(b.x-b.w/2,-b.z-b.l/2);hole.lineTo(b.x-b.w/2,-b.z+b.l/2);hole.lineTo(b.x+b.w/2,-b.z+b.l/2);hole.lineTo(b.x+b.w/2,-b.z-b.l/2);hole.closePath();plazaShape.holes.push(hole);}
  const plazaGeo=new THREE.ShapeGeometry(plazaShape);const plazaUv=plazaGeo.attributes.uv;
  for(let i=0;i<plazaUv.count;i++)plazaUv.setXY(i,plazaUv.getX(i)/1100,plazaUv.getY(i)/1100);
  const ground=mesh(plazaGeo,groundPaving,'Explanadas de piedra / diques abiertos');ground.rotation.x=-Math.PI/2;ground.position.y=-.2;
  const harborWater=createHarborWater(scene,renderer,root,basins);
  const waterline=mat(new THREE.MeshStandardMaterial({color:0x536963,map:maps.stone,roughness:.95}));
  for(const b of basins){
    for(const side of [-1,1]){part(stone,side*(b.w/2+1.5),-1.2,b.z,3,2.05,b.l+7);part(dark,side*(b.w/2+1.5),-.08,b.z,.23,.11,b.l+7);}
    for(const side of [-1,1]){part(stone,0,-1.2,b.z+side*(b.l/2+1.2),b.w+4,2.05,2.5);part(dark,0,-.08,b.z+side*(b.l/2+1.2),b.w+4,.11,.22);}
    for(const side of [-1,1]){
      part(waterline,side*(b.w/2+.06),-.76,b.z,.1,.34,b.l);
      part(waterline,0,-.76,b.z+side*(b.l/2+.06),b.w,.34,.1);
      for(let z=b.z-b.l/2;z<b.z+b.l/2;z+=6)inst(boxGeo,dark,side*(b.w/2+.02),-.4,z,.08,.45,.055);
    }
  }
  // Causeway, generous asphalt, kerbs and continuous quay railings.
  mesh(ribbon(0,TRACK_WIDTH+12,-.5),stone,'Base de la pista');
  mesh(ribbon(0,TRACK_WIDTH,-.025,4.5),road,'Circuito Puerto Madero');
  for(const side of [-1,1]){
    mesh(ribbon(side*(TRACK_WIDTH/2-.36),.16,.012),white,'Línea lateral');
  }
  const n=Math.floor(TRACK_LENGTH/5);
  for(let i=1;i<n;i+=2){
    const p=sampleTrack(i/n,0);inst(boxGeo,yellow,p.position.x,.012,p.position.z,.11,.018,2.5,p.heading);
  }
  const promenade=buildHarborPromenade({root,geo,mat,canvas,rand,maps,ribbon,inst,boxGeo});
  buildHarborRoadDetails({root,geo,mat,canvas,rand,inst,boxGeo,cylinderGeo,stone,dark,white});
  buildHarborBridge({root,geo,mat,maps,boxGeo,cylinderGeo});
  // ARA museum-style sailing vessel with a white hull, decks, yards and rigging.
  function hull(parent,length,width,color){
    const s=new THREE.Shape();s.moveTo(-width*.34,-length/2);s.lineTo(width*.34,-length/2);s.lineTo(width*.5,-length*.36);
    s.lineTo(width*.5,length*.28);s.quadraticCurveTo(width*.48,length*.43,0,length*.52);s.quadraticCurveTo(-width*.48,length*.43,-width*.5,length*.28);s.lineTo(-width*.5,-length*.36);s.closePath();
    const o=mesh(new THREE.ExtrudeGeometry(s,{depth:2.45,bevelEnabled:true,bevelThickness:.2,bevelSize:.18,bevelSegments:1,steps:1}),color,'Casco del barco',parent);
    o.rotation.x=-Math.PI/2;o.position.y=-1.7;
    part(timber,0,.72,0,width*.65,.22,length*.85,parent,'Cubierta');
    part(dark,0,-.9,-length*.16,width*.91,.35,length*.16,parent);
    return o;
  }
  const ship=new THREE.Group();ship.name='Buque histórico amarrado en el dique';ship.position.set(20,0,92);root.add(ship);
  hull(ship,72,15,white);
  for(const side of [-1,1]){part(shipDark,side*7.42,-.2,0,.32,.75,61,ship,'Franja oscura del casco');
    part(white,side*7.49,.65,0,.23,.18,61,ship,'Regala blanca');
    for(let z=-27;z<=27;z+=4.5)inst(portGeo,dark,20+side*7.62,.27,92+z,.22,.22,.22);
  }
  beam([0,1.3,32],[0,7.8,49],.19,timber,ship);
  part(white,0,2,-16,7,3,13,ship,'Superestructura');part(dark,0,3.65,-17,7.2,.3,13.2,ship);
  for(const mz of [-20,2,23]){
    beam([0,.8,mz],[0,37,mz],.35,shipDark,ship);
    for(const y of [12,20,28]){const span=(34-y)*.58;beam([-span,y,mz],[span,y,mz],.17,timber,ship);
      thread([-span,y,mz],[0,y+6,mz],lineMat,ship);thread([span,y,mz],[0,y+6,mz],lineMat,ship);}
    thread([0,36,mz],[0,1,-34],lineMat,ship);thread([0,36,mz],[0,1,34],lineMat,ship);
  }
  for(const side of [-1,1]){for(let z=-29;z<32;z+=3.2){inst(boxGeo,shipDark,20+side*6.8,1.08,92+z,.1,.8,.1);inst(boxGeo,white,20+side*6.8,1.5,92+z,.1,.08,3.2);}}
  // Small moored boats and yachts in the inner basin. Their bows point along the docks.
  const boats=[[ -46,-105,0,12,4.5],[-29,-110,.08,11,4.3],[40,-111,-.08,13,4.9],[57,-91,.04,10,4],[-52,-67,.13,9,3.6],[44,-64,-.1,11,4.2],[-41,61,.05,11,4.4],[56,55,-.08,10,4.2],[-45,114,.1,12,4.4]];
  for(const [x,z,a,length,width] of boats){const g=new THREE.Group();g.name='Bote amarrado';g.position.set(x,0,z);g.rotation.y=a;root.add(g);
    hull(g,length,width,white);part(dark,0,1,-length*.1,width*.65,1.5,length*.22,g);part(concrete,0,2,-length*.1,width*.67,.12,length*.23,g);
    beam([0,1,1],[0,7,1],.1,white,g);thread([0,7,1],[0,1,length*.42],lineMat,g);
    part(white,0,4.5,2,.09,4,2,g,'Vela');
  }
  // Bollards stay on the quay. A fixed straight railing used to cut across
  // the curving road here, so keep the waterfront open at those crossings.
  for(const side of [-1,1]){
    for(let z=-145;z<=145;z+=13){const x=side*91;
      if(nearestTrack(x,z).distance<TRACK_WIDTH/2+4)continue;
      inst(cylinderGeo,dark,x,-.2,z,.45,.65,.45);inst(boxGeo,stone,x,-.55,z,2,.25,3.2);
      inst(boxGeo,dark,x,1,z,1.7,.15,.2);
    }
  }
  for(const [x,z] of [[-121,-95],[-132,92]]){
    const g=new THREE.Group();g.name='Grúa de puerto';g.position.set(x,0,z);root.add(g);
    beam([0,0,0],[0,25,0],.7,dark,g);beam([-1,24,0],[27,20,0],.28,yellow,g);beam([0,25,0],[-12,21,0],.22,yellow,g);
    thread([21,21,0],[21,6,0],lineMat,g);part(dark,21,5.4,0,1,.8,1,g);
  }
  const harborArchitecture=buildHarborArchitecture({root,geo,mat,canvas,maps,rand,inst,boxGeo,cylinderGeo});
  for(const [parent,vertices] of threadBatches){const g=geo(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));parent.add(new THREE.LineSegments(g,lineMat));}
  threadBatches.clear();
  for(const batch of batches.values()){
    const o=new THREE.InstancedMesh(batch.g,batch.m,batch.matrices.length);o.name='Detalles portuarios agrupados';
    batch.matrices.forEach((matrix,i)=>o.setMatrixAt(i,matrix));o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();root.add(o);
  }
  batches.clear();
  const startGate=createHarborStartGate({root,geo,mat,canvas,maps});
  const sun=new THREE.DirectionalLight(0xc1d5f5,.94);sun.position.set(-100,112,120);scene.add(sun,sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.04;
  Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:330});sun.shadow.camera.updateProjectionMatrix();
  const hemi=new THREE.HemisphereLight(0xa9c6eb,0x203346,.42);scene.add(hemi);
  const quayLights=[];
  for(let i=0;i<8;i++){
    const p=sampleTrack((i+.25)/8, i%2 ? -(TRACK_WIDTH/2+4) : TRACK_WIDTH/2+4);
    const light=new THREE.PointLight(0xffd7a2,40,48,2);
    light.position.copy(p.position).setY(6);root.add(light);quayLights.push(light);
  }
  for(const x of [-58,58]){
    const light=new THREE.PointLight(0x98dcff,55,90,2);
    light.position.set(x,17,-86);root.add(light);quayLights.push(light);
  }
  return {
    root,ready:harborWater.ready,cameraSolids:[],colliders:[],buildings:[],setQuality(tier){harborWater.setQuality(tier);harborArchitecture.setQuality(tier);promenade.setQuality(tier);
      for(let i=0;i<quayLights.length;i++)quayLights[i].visible=tier!=='low'||i%2===0;},
    update(time,racing,position,countdown=null){
      harborWater.update(time);harborArchitecture.update(position);promenade.update(position);
      startGate.update(racing,countdown);
      if(position){sun.position.set(position.x-100,112,position.z+120);sun.target.position.copy(position);sun.target.updateMatrixWorld();}
    },
    dispose(){harborWater.dispose();root.removeFromParent();sun.removeFromParent();sun.target.removeFromParent();sun.shadow.dispose();hemi.removeFromParent();
      root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());Object.assign(scene,previous);
    },
  };
}
