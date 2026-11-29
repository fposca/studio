import * as THREE from 'three';
import { createRecoletaArchitecture } from './RecoletaArchitecture.js';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';

function roadRibbon(offset, width, height, segments = 480) {
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const { position, tangent } = sampleTrack(i / segments);
    for (const side of [-1, 1]) {
      const lane = offset + side * width / 2;
      positions.push(position.x + tangent.z * lane, height, position.z - tangent.x * lane);
      uvs.push(side < 0 ? 0 : width / 4.5, i / segments * TRACK_LENGTH / 4.5);
    }
    if (i < segments) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(indices); g.computeVertexNormals(); return g;
}

export function createCemeteryTrackScenery(scene) {
  const root = new THREE.Group(); root.name = 'NeonKart / Cementerio de la Recoleta'; scene.add(root);
  const geometries = new Set(), materials = new Set(), textures = new Set(), lights = [], pending = [];
  const previous = { background: scene.background, fog: scene.fog, environment: scene.environment, environmentIntensity: scene.environmentIntensity };
  let alive = true;
  const load = url => {
    let texture;
    pending.push(new Promise((resolve, reject) => { texture = new THREE.TextureLoader().load(url.href, t => {
      if (!alive) t.dispose(); resolve(t);
    }, undefined, reject); }));
    texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8; textures.add(texture); return texture;
  };
  const stoneMap = load(new URL('./assets/recoleta-stone-v1.webp', import.meta.url));
  const floorMap = load(new URL('./assets/recoleta-pavers-v1.webp', import.meta.url));
  const sky = load(new URL('./assets/iguazuSky.webp', import.meta.url)); sky.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = sky; scene.environment = sky; scene.environmentIntensity = .35;
  scene.fog = new THREE.Fog(0xc8ccc8, 220, 410);
  const mat = m => (materials.add(m), m);
  const stone = mat(new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: .04,
    color: 0xc4c0af, roughness: .86, side: THREE.DoubleSide }));
  const road = mat(new THREE.MeshStandardMaterial({ map: floorMap, bumpMap: floorMap, bumpScale: .065,
    color: 0xbab5a7, roughness: .9, side: THREE.DoubleSide }));
  const iron = mat(new THREE.MeshStandardMaterial({ color: 0x343735, metalness: .6, roughness: .65 }));
  const amber = mat(new THREE.MeshBasicMaterial({ color: 0xf4ce85, toneMapped: false }));
  const cyan = mat(new THREE.MeshBasicMaterial({ color: 0xadd7cf, toneMapped: false }));
  const line = mat(new THREE.MeshStandardMaterial({ color: 0xd3cab2, roughness: 1 }));
  function mesh(g, m, name) { geometries.add(g); const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = true; root.add(o); return o; }
  const groundMap = floorMap.clone(); groundMap.repeat.set(135, 135); textures.add(groundMap);
  // Source is shared, so mark the clone ready after the image has loaded as well.
  const groundMat = mat(new THREE.MeshStandardMaterial({ map: groundMap, color: 0x9c9688, roughness: 1 }));
  const ground = mesh(new THREE.PlaneGeometry(720, 720), groundMat, 'Pasajes adoquinados de Recoleta');
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.12;
  mesh(roadRibbon(0, TRACK_WIDTH, -.025), road, 'Avenida de adoquines / circuito');
  for (const side of [-1, 1]) {
    mesh(roadRibbon(side * (TRACK_WIDTH / 2 + 2.4), 4.8, .055), stone, 'Vereda de granito');
    mesh(roadRibbon(side * (TRACK_WIDTH / 2 + .28), .56, .12), stone, 'Cordon de piedra');
    mesh(roadRibbon(side * (TRACK_WIDTH / 2 + .28), .065, .134), side > 0 ? amber : cyan, 'Guia luminosa discreta');
  }
  const count = Math.floor(TRACK_LENGTH / 8), box = new THREE.BoxGeometry(1, 1, 1); geometries.add(box);
  const marks = new THREE.InstancedMesh(box, line, count), kerbs = new THREE.InstancedMesh(box, stone, count * 2);
  marks.name = 'Guias centrales de carrera'; kerbs.name = 'Bordes tallados'; root.add(marks, kerbs);
  const drains = new THREE.InstancedMesh(box, iron, Math.ceil(count / 3) * 2); drains.name = 'Rejillas de desague'; root.add(drains);
  const o = new THREE.Object3D();
  function place(batch, index, p, y, w, h, d) {
    o.position.set(p.position.x, y, p.position.z); o.rotation.set(0, p.heading, 0); o.scale.set(w,h,d);
    o.updateMatrix(); batch.setMatrixAt(index,o.matrix);
  }
  for(let i=0;i<count;i++) {
    place(marks,i,sampleTrack(i/count),.009,.11,.016,1.15);
    for(const side of [-1,1]) {
      const id=i*2+(side>0?1:0),p=sampleTrack(i/count,side*(TRACK_WIDTH/2+.28));
      place(kerbs,id,p,.065,.56,.18,7.85);
      if(i%3===0)place(drains,i/3*2+(side>0?1:0),sampleTrack(i/count,side*(TRACK_WIDTH/2-.3)),.014,.36,.02,1.1);
    }
  }
  for(const b of [marks,kerbs,drains]) {b.instanceMatrix.needsUpdate=true;b.receiveShadow=true;b.computeBoundingSphere();}
  const architecture = createRecoletaArchitecture(root, stoneMap);
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.65); scene.add(sun,sun.target); lights.push(sun);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00025;sun.shadow.normalBias=.035;
  Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,near:1,far:230});sun.shadow.camera.updateProjectionMatrix();
  const hemi = new THREE.HemisphereLight(0xe4f0ff,0x8b7960,.9);scene.add(hemi);lights.push(hemi);
  return {root,cameraSolids:architecture.solids,colliders:[],buildings:[],ready:Promise.all(pending).then(()=>{if(alive)groundMap.needsUpdate=true;}),
    update(time,racing,position,countdown=null){architecture.update(time,racing,countdown);
      if(position){sun.position.set(position.x-70,100,position.z+45);sun.target.position.copy(position);sun.target.updateMatrixWorld();}
    },
    dispose(){alive=false;architecture.dispose();root.removeFromParent();lights.forEach(l=>l.removeFromParent());sun.target.removeFromParent();sun.shadow.dispose();Object.assign(scene,previous);
      root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);if(o.isInstancedMesh)o.dispose();});
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
    }
  };
}
