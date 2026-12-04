import * as THREE from 'three';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { createHarborStartGate } from './PuertoMaderoStartGate.js';
import { createValleMaterials } from './ValleDeLaLunaMaterials.js';
import { createValleRelief, desertRoadRibbon } from './ValleDeLaLunaTerrain.js';

// Ischigualasto: a bright, dry circuit through pale badlands and red sandstone.
// Eroded terrain, mineral textures and deterministic dressing around a clear track.
export function createValleDeLaLunaTrackScenery(scene, renderer) {
  const previous = { background: scene.background, fog: scene.fog, environment: scene.environment, environmentIntensity: scene.environmentIntensity };
  const root = new THREE.Group(); root.name = 'Valle de la Luna / Ischigualasto'; scene.add(root);
  const geometries = new Set(), materials = new Set(), textures = new Set();
  const geo = value => (geometries.add(value), value);
  const mat = value => (materials.add(value), value);
  let seed = 18429;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const canvas = (width, height, paint) => {
    const element = document.createElement('canvas'); element.width = width; element.height = height;
    paint(element.getContext('2d'), width, height);
    const texture = new THREE.CanvasTexture(element); texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer?.capabilities.getMaxAnisotropy() || 4);
    textures.add(texture); return texture;
  };
  const repeat = texture => { texture.wrapS = texture.wrapT = THREE.RepeatWrapping; return texture; };
  const surfaces = createValleMaterials({ renderer, mat, textures, canvas, rand });
  const { road, shoulder, paint } = surfaces;
  const metalMap = repeat(canvas(256, 256, (c, w, h) => { c.fillStyle = '#9a8470'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? '#ffefce1a' : '#3a302825'; c.fillRect(0, rand() * h, w, .5 + rand()); }
  }));
  const blueSky = canvas(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#367dc0'); g.addColorStop(.4, '#6db6e7'); g.addColorStop(.66, '#c4e8ec'); g.addColorStop(.79, '#f5e8cf'); g.addColorStop(1, '#d6b693');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 55; i++) { const y = 90 + rand() * 210, x = rand() * w;
      c.fillStyle = '#ffffff0b'; c.beginPath(); c.ellipse(x, y, 30 + rand() * 90, 1 + rand() * 3, 0, 0, Math.PI * 2); c.fill(); }
  });
  const sky = new THREE.Mesh(geo(new THREE.SphereGeometry(760, 32, 20)), mat(new THREE.MeshBasicMaterial({ map: blueSky, side: THREE.BackSide, fog: false, depthWrite: false })));
  sky.name = 'Cielo diurno azul con horizonte de polvo'; sky.frustumCulled = false; root.add(sky);
  scene.background = new THREE.Color(0x9ccbe4);
  scene.fog = new THREE.Fog(0xdcc3a7, 260, 800);

  function ribbon(offset, width, height, material, name, tile = 4) {
    const geometry = geo(desertRoadRibbon(offset, width, height, tile, 660, material === road ? 12 : 2));
    const object = new THREE.Mesh(geometry, material); object.name = name; object.receiveShadow = true; root.add(object);
  }
  ribbon(0, TRACK_WIDTH + 9, -.035, shoulder, 'Banquinas de arena compactada');
  ribbon(0, TRACK_WIDTH, .02, road, 'Ruta de ripio, polvo y huellas', 3.3);
  for (const side of [-1, 1]) ribbon(side * (TRACK_WIDTH / 2 - .37), .19, .038, paint, 'Bordes claros desgastados');
  const flat = geo(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const postGeo = geo(new THREE.BoxGeometry(1, 1, 1));
  const wood = mat(new THREE.MeshStandardMaterial({ color: 0x705b46, roughness: 1 }));
  const reflector = mat(new THREE.MeshBasicMaterial({ color: 0xffe1ad, toneMapped: false }));
  const dummy = new THREE.Object3D(), batches = new Map();
  function instance(geometry, material, x, y, z, sx, sy, sz, heading = 0) {
    const key = geometry.uuid + material.uuid;
    if (!batches.has(key)) batches.set(key, { geometry, material, transforms: [] });
    dummy.position.set(x, y, z); dummy.rotation.set(0, heading, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
    batches.get(key).transforms.push(dummy.matrix.clone());
  }
  // Sparse, worn lane marks and low roadside reflectors keep curves legible.
  for (let i = 0; i < Math.floor(TRACK_LENGTH / 13); i++) {
    const t = i * 13 / TRACK_LENGTH, p = sampleTrack(t);
    instance(flat, paint, p.position.x, .047, p.position.z, .13, 1, 3.2, p.heading);
  }
  for (let i = 0; i < Math.floor(TRACK_LENGTH / 18); i++) for (const side of [-1, 1]) {
    const p = sampleTrack(i * 18 / TRACK_LENGTH, side * (TRACK_WIDTH / 2 + 3.5));
    instance(postGeo, wood, p.position.x, .43, p.position.z, .2, .86, .2, p.heading);
    instance(postGeo, reflector, p.position.x, .76, p.position.z, .23, .13, .035, p.heading);
  }
  for (let row = 0; row < 4; row++) for (const lane of [-4.5, 4.5]) {
    const p = sampleTrack(1 - (9 + row * 6) / TRACK_LENGTH, lane);
    instance(flat, paint, p.position.x, .052, p.position.z, 2.8, 1, .11, p.heading);
  }

  const relief = createValleRelief({ root, geo, materials: surfaces, rand, instance });
  for (const { geometry, material, transforms } of batches.values()) {
    const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
    transforms.forEach((matrix, index) => mesh.setMatrixAt(index, matrix)); mesh.instanceMatrix.needsUpdate = true;
    mesh.name = 'Ripio, hitos y formaciones erosionadas'; mesh.receiveShadow = true; mesh.computeBoundingSphere(); root.add(mesh);
  }
  const gate = createHarborStartGate({ root, geo, mat, canvas, maps: { metal: metalMap, stone: surfaces.maps.sandstone.map },
    identity: { number: '12', title: 'VALLE DE LA LUNA', region: 'SAN JUAN', subtitle: 'ISCHIGUALASTO  /  GRAN PREMIO DEL DESIERTO', steel: 0x6b5042, accent: 0xffcb7d, emissiveAccent: 0xc08042, surfaceHeight: .02 } });
  const sun = new THREE.DirectionalLight(0xffe7c1, 3.0); sun.position.set(-80, 145, -70); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = .045; sun.shadow.bias = -.00013;
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 360 });
  sun.shadow.camera.updateProjectionMatrix(); scene.add(sun, sun.target);
  const ambient = new THREE.HemisphereLight(0xc5e5ff, 0xa8795b, .75); scene.add(ambient);
  function update(_time, racing, position, countdown = null) {
    gate.update(racing, countdown);
    relief.update(position);
    if (position) { sky.position.set(position.x, 0, position.z); sun.position.set(position.x - 80, 145, position.z - 70);
      sun.target.position.copy(position); sun.target.updateMatrixWorld(); }
  }
  update(0, false, sampleTrack(0).position);
  return { root, ready: surfaces.ready, cameraSolids: [], colliders: [], buildings: [], setQuality(tier) { relief.setQuality(tier); }, update,
    dispose() { surfaces.dispose(); root.removeFromParent(); sun.removeFromParent(); sun.target.removeFromParent(); sun.shadow.dispose(); ambient.removeFromParent();
      root.traverse(object => { if (object.isInstancedMesh) object.dispose(); if (object.geometry) geometries.add(object.geometry);
        if (object.material) for (const material of [].concat(object.material)) { materials.add(material); for (const value of Object.values(material)) if (value?.isTexture) textures.add(value); } });
      geometries.forEach(value => value.dispose()); materials.forEach(value => value.dispose()); textures.forEach(value => value.dispose()); Object.assign(scene, previous);
    } };
}
