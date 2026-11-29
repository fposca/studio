import * as THREE from 'three';
import { createStartGantry } from './StartGantry.js';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { createGlacierBoulder, createIcicleGeometry } from './glacierVisuals.js';

export const ICE_BRIDGE_STATIONS = Object.freeze([.105, .305, .51, .715, .895]);
export const ICE_FALL_LANES = Object.freeze([-5, 0, 5, -4, 4]);

function ribbon(offset, width, y, segments = 600) {
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const { position, tangent } = sampleTrack(i / segments);
    for (const side of [-1, 1]) {
      const lane = offset + side * width / 2;
      positions.push(position.x + tangent.z * lane, y, position.z - tangent.x * lane);
      uvs.push(side < 0 ? 0 : width / 17, i / segments * TRACK_LENGTH / 22);
    }
    if (i < segments) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices); g.computeVertexNormals(); return g;
}

function skyTexture() {
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
  const c = canvas.getContext('2d'), sky = c.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#587d9a'); sky.addColorStop(.31, '#91b0c5');
  sky.addColorStop(.5, '#c5d5dc'); sky.addColorStop(.58, '#7da6b4'); sky.addColorStop(1, '#496f86');
  c.fillStyle = sky; c.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 42; i++) {
    const x = i * 137 % 1120 - 50, y = 45 + i * 43 % 175, w = 65 + i % 6 * 22;
    c.save(); c.translate(x, y); c.scale(1, .21 + i % 4 * .035);
    const cloud = c.createRadialGradient(0, 0, 0, 0, 0, w);
    cloud.addColorStop(0, '#edf1f264'); cloud.addColorStop(.45, '#edf1f23d'); cloud.addColorStop(1, '#edf1f200');
    c.fillStyle = cloud; c.fillRect(-w, -w, w * 2, w * 2); c.restore();
  }
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace;
  t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

function grainTexture() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d'), data = c.createImageData(256, 256);
  let seed = 9149;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const n = 124 + (seed >>> 27) + Math.sin(x * .13 + Math.sin(y * .07) * 2) * 24;
    data.data.set([n, n, n, 255], (y * 256 + x) * 4);
  }
  c.putImageData(data, 0, 0);
  const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function cliffGeometry(start, end, cap = false) {
  const positions = [], uvs = [], colors = [], indices = [], rows = cap ? 4 : 10, columns = 48;
  const shade = new THREE.Color(0x77a3b9), frost = new THREE.Color(0xe3f1f3), color = new THREE.Color();
  for (let i = 0; i <= columns; i++) {
    const t = THREE.MathUtils.lerp(start, end, i / columns), a = t * Math.PI * 2;
    const path = sampleTrack(t), rib = Math.pow(Math.abs(Math.sin(a * 89 + Math.sin(a * 7) * 2)), 3);
    const height = 20 + 5 * Math.sin(a * 4) + 3.4 * Math.sin(a * 13 + .8) + 2 * Math.sin(a * 67);
    const baseLane = TRACK_WIDTH / 2 + 10 + Math.sin(a * 12) * 1.4;
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const lane = cap ? baseLane + rib * 2.1 + v * 19 : baseLane + rib * 2.1 + (1 - v) * 1.8 + Math.sin(v * 19 + a * 8) * .35;
      const y = cap ? height - 3 + Math.sin(v * Math.PI) * 1.3 - v * 3 : -3 + height * v;
      positions.push(path.position.x + path.tangent.z * lane, y, path.position.z - path.tangent.x * lane);
      uvs.push(t * TRACK_LENGTH / 14, cap ? v * 1.8 : v * height / 16);
      const light = cap ? .93 : THREE.MathUtils.clamp(.28 + v * .4 + (1 - rib) * .22 + Math.sin(v * 26 + a * 5) * .045, .12, .98);
      color.copy(shade).lerp(frost, light); colors.push(color.r, color.g, color.b);
      if (i < columns && j < rows) {
        const k = i * (rows + 1) + j;
        indices.push(k, k + rows + 1, k + 1, k + 1, k + rows + 1, k + rows + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(indices);
  g.computeVertexNormals(); return g;
}

function mountainGeometry(radius, height, seed) {
  const positions = [], colors = [], indices = [], angular = 320, rows = 12;
  const rock = new THREE.Color(0x536778), snow = new THREE.Color(0xdce8ec), c = new THREE.Color();
  for (let i = 0; i <= angular; i++) {
    const a = i / angular * Math.PI * 2;
    const summit = height * (1 + .26 * Math.sin(a * 7 + seed) + .16 * Math.sin(a * 13 + seed * 2) + .09 * Math.sin(a * 29));
    for (let j = 0; j <= rows; j++) {
      const v = j / rows, r = radius + v * 200;
      const jagged = Math.sin(a * 37 + v * 13) * Math.sin(v * 19 + a * 8) * 6;
      const y = -7 + Math.pow(Math.sin(v * Math.PI), 1.3) * summit + jagged * Math.sin(v * Math.PI);
      positions.push(30 + Math.cos(a) * r, y, -10 + Math.sin(a) * r);
      const snowLine = .44 + .16 * Math.sin(a * 17 + v * 8) + .08 * Math.sin(a * 51);
      const cover = THREE.MathUtils.smoothstep(y / height, snowLine, snowLine + .22);
      c.copy(rock).lerp(snow, cover); c.multiplyScalar(.87 + .1 * Math.sin(a * 23 + v * 11)); colors.push(c.r, c.g, c.b);
      if (i < angular && j < rows) {
        const k = i * (rows + 1) + j;
        indices.push(k, k + rows + 1, k + 1, k + 1, k + rows + 1, k + rows + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); g.setIndex(indices); g.computeVertexNormals(); return g;
}

export function createGlacierTrackScenery(scene) {
  const root = new THREE.Group(); root.name = 'NeonKart / Glaciar Argentino'; scene.add(root);
  const geometries = new Set(), materials = new Set(), textures = new Set(), lights = [];
  const geo = g => (geometries.add(g), g), mat = m => (materials.add(m), m);
  let readyResolve, readyReject;
  const ready = new Promise((resolve, reject) => { readyResolve = resolve; readyReject = reject; });
  const surfaceMap = new THREE.TextureLoader().load(new URL('./assets/glacier-ice-v2.webp', import.meta.url).href, readyResolve, undefined, readyReject);
  surfaceMap.colorSpace = THREE.SRGBColorSpace; surfaceMap.wrapS = surfaceMap.wrapT = THREE.RepeatWrapping; surfaceMap.anisotropy = 8; textures.add(surfaceMap);
  const sky = skyTexture(), snowGrain = grainTexture(), ripple = grainTexture();
  ripple.repeat.set(80, 80); textures.add(sky); textures.add(snowGrain); textures.add(ripple);
  const previous = { background: scene.background, fog: scene.fog, environment: scene.environment };
  scene.background = sky; scene.environment = sky; scene.fog = new THREE.Fog(0xa6bdc9, 160, 730);
  scene.userData.glacierIceMap = surfaceMap;
  const ice = mat(new THREE.MeshPhysicalMaterial({ color: 0xc7dce2, map: surfaceMap, bumpMap: surfaceMap, bumpScale: .055,
    roughness: .28, metalness: .02, clearcoat: .5, clearcoatRoughness: .25, envMapIntensity: .72, side: THREE.DoubleSide }));
  const glacier = mat(new THREE.MeshStandardMaterial({ color: 0xe1eef3, map: surfaceMap, bumpMap: surfaceMap, bumpScale: .22,
    vertexColors: true, roughness: .5, metalness: .01, envMapIntensity: .65, side: THREE.DoubleSide }));
  const edgeIce = mat(new THREE.MeshStandardMaterial({ color: 0x94c6d9, map: surfaceMap, bumpMap: surfaceMap, bumpScale: .1, roughness: .4, envMapIntensity: .7 }));
  const deepIce = mat(new THREE.MeshStandardMaterial({ color: 0x548ca8, roughness: .42, metalness: .03, side: THREE.DoubleSide }));
  const snow = mat(new THREE.MeshStandardMaterial({ color: 0xeaf0f2, bumpMap: snowGrain, bumpScale: .11, roughness: .93, side: THREE.DoubleSide }));
  const water = mat(new THREE.MeshStandardMaterial({ color: 0x469fae, bumpMap: ripple, bumpScale: .2, roughness: .18, metalness: .16, envMapIntensity: .8 }));
  const rock = mat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, side: THREE.DoubleSide }));
  const cyan = mat(new THREE.MeshBasicMaterial({ color: 0x9cecf0, transparent: true, opacity: .7, toneMapped: false, side: THREE.DoubleSide }));
  const violet = mat(new THREE.MeshBasicMaterial({ color: 0xc5c0f6, transparent: true, opacity: .65, toneMapped: false, side: THREE.DoubleSide }));
  const dummy = new THREE.Object3D();
  function mesh(g, m, name, parent = root) {
    const o = new THREE.Mesh(geo(g), m); o.name = name; o.receiveShadow = true; parent.add(o); return o;
  }
  function instances(g, m, count, name) {
    const o = new THREE.InstancedMesh(geo(g), m, count); o.name = name; o.receiveShadow = true; root.add(o); return o;
  }
  function place(batch, i, x, y, z, sx, sy, sz, angle = 0) {
    dummy.position.set(x, y, z); dummy.rotation.set(0, angle, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); batch.setMatrixAt(i, dummy.matrix);
  }

  const lake = mesh(new THREE.PlaneGeometry(1600, 1600), water, 'Lago glacial / reflejos'); lake.rotation.x = -Math.PI / 2; lake.position.y = -3.1;
  mesh(ribbon(0, TRACK_WIDTH + 12, -1.4), deepIce, 'Plataforma glacial');
  mesh(ribbon(0, TRACK_WIDTH + 5, -.16), snow, 'Banquinas nevadas');
  mesh(ribbon(0, TRACK_WIDTH, -.055), ice, 'Hielo fotografico / superficie');
  for (const side of [-1, 1]) {
    mesh(ribbon(side * (TRACK_WIDTH / 2 + .35), 1.5, .015), edgeIce, 'Borde helado');
    mesh(ribbon(side * (TRACK_WIDTH / 2 + .8), .09, .14), side > 0 ? cyan : violet, 'Guia de carrera');
    mesh(ribbon(side * (TRACK_WIDTH / 2 + 2.6), 2, -.07), snow, 'Nieve acumulada');
  }
  const sections = Math.floor(TRACK_LENGTH / 6.5);
  const center = instances(new THREE.BoxGeometry(.08, .012, 1.1), cyan, sections, 'Guia central');
  const barrier = instances(new THREE.BoxGeometry(.48, .38, 5.9), edgeIce, sections * 2, 'Defensas de hielo');
  for (let i = 0; i < sections; i++) {
    const t = i / sections, p = sampleTrack(t);
    place(center, i, p.position.x, .02, p.position.z, 1, 1, 1, p.heading);
    for (const side of [-1, 1]) {
      const q = sampleTrack(t, side * (TRACK_WIDTH / 2 + 1.7));
      place(barrier, i * 2 + (side > 0 ? 1 : 0), q.position.x, .15, q.position.z, 1, 1, 1, q.heading);
    }
  }
  center.instanceMatrix.needsUpdate = barrier.instanceMatrix.needsUpdate = true;

  // Culling separate stretches keeps the dense relief local to the camera.
  for (let i = 0; i < 16; i++) {
    const cliff = mesh(cliffGeometry(i / 16, (i + 1) / 16), glacier, 'Pared glacial estratificada'); cliff.castShadow = true;
    mesh(cliffGeometry(i / 16, (i + 1) / 16, true), snow, 'Cornisa de nieve');
  }
  mesh(mountainGeometry(365, 62, 2), rock, 'Cordillera patagonica / relieve');
  mesh(mountainGeometry(520, 95, 4), rock, 'Cordillera distante');
  const boulderGeo = geo(createGlacierBoulder(3)), shardGeo = geo(createIcicleGeometry(2));
  const debris = instances(boulderGeo, glacier, 140, 'Bloques desprendidos en la orilla');
  for (let i = 0; i < debris.count; i++) {
    const q = sampleTrack((i + .3) / debris.count, TRACK_WIDTH / 2 + 4.5 + i % 3 * 1.2), s = .7 + i % 7 * .16;
    place(debris, i, q.position.x, .2, q.position.z, s * 1.2, s * .65, s, i * 1.1);
  }
  debris.instanceMatrix.needsUpdate = true;
  const floes = instances(boulderGeo, glacier, 45, 'Tempano con nieve');
  for (let i = 0; i < floes.count; i++) {
    const angle = i * 2.399963, radius = 22 + Math.sqrt(i / 45) * 91;
    place(floes, i, Math.cos(angle) * radius + 25, -2.65, Math.sin(angle) * radius, 2 + i % 5, .5 + i % 3 * .2, 2 + i % 4, angle);
  }
  floes.instanceMatrix.needsUpdate = true;

  for (const [index, t] of ICE_BRIDGE_STATIONS.entries()) {
    const at = sampleTrack(t), group = new THREE.Group();
    group.name = 'Arco de hielo erosionado'; group.position.copy(at.position); group.rotation.y = at.heading; root.add(group);
    for (const side of [-1, 1]) {
      const post = mesh(boulderGeo, glacier, 'Pilar natural', group); post.position.set(side * (TRACK_WIDTH / 2 + 5.6), 8, 0);
      post.scale.set(3.9, 10.2, 5.3); post.rotation.y = side * .3; post.castShadow = true;
    }
    for (let j = -2; j <= 2; j++) {
      const roof = mesh(boulderGeo, glacier, 'Cornisa fracturada', group); roof.position.set(j * 8, 18.6 + Math.sin(j * 2 + index) * .35, 0);
      roof.scale.set(6.4, 2.8, 5.5); roof.rotation.y = j * .16; roof.castShadow = true;
      const cover = mesh(boulderGeo, snow, 'Nieve sobre el arco', group); cover.position.copy(roof.position).y += 2.35; cover.scale.set(6.2, .65, 5.1);
    }
    for (let j = -12; j <= 12; j += 4) {
      if (Math.abs(j + ICE_FALL_LANES[index]) < 2.2) continue;
      const shard = mesh(shardGeo, glacier, 'Carambano unido al techo', group);
      const scale = .42 + (j + 12) % 3 * .08;
      shard.position.set(j, 16.25 - 2.85 * scale, -1); shard.scale.set(scale * .8, scale, scale * .8); shard.rotation.y = j;
    }
  }
  const gantry = createStartGantry(root, { glacier: true });
  const sun = new THREE.DirectionalLight(0xfff5e7, 1.6); sun.position.set(-70, 115, -45); scene.add(sun, sun.target); lights.push(sun);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 220 });
  sun.shadow.bias = -.0003; sun.shadow.normalBias = .08; sun.shadow.camera.updateProjectionMatrix();
  const hemisphere = new THREE.HemisphereLight(0xd8e8f3, 0x456879, .65); scene.add(hemisphere); lights.push(hemisphere);
  return { root, cameraSolids: gantry.solids, colliders: [], buildings: [], ready,
    update(time, racing, position, countdown = null) {
      gantry.update(time, racing, countdown); ripple.offset.set(time * .0012, time * .0006);
      if (position) {
        const x = Math.round(position.x), z = Math.round(position.z);
        sun.position.set(x - 70, 115, z - 45); sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld();
      }
    },
    dispose() {
      root.removeFromParent(); for (const light of lights) light.removeFromParent(); sun.target.removeFromParent(); sun.shadow.dispose();
      Object.assign(scene, previous); if (scene.userData.glacierIceMap === surfaceMap) delete scene.userData.glacierIceMap;
      root.traverse(o => { if (o.geometry) geometries.add(o.geometry); if (o.material) for (const m of [].concat(o.material)) materials.add(m); });
      for (const m of materials) m.dispose(); for (const g of geometries) g.dispose(); for (const t of textures) t.dispose();
    },
  };
}
