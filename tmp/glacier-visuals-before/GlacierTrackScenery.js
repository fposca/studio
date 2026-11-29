import * as THREE from 'three';
import { createStartGantry } from './StartGantry.js';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';

export const ICE_BRIDGE_STATIONS = Object.freeze([.105, .305, .51, .715, .895]);

function ribbon(offset, width, y, segments = 480) {
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const { position, tangent } = sampleTrack(i / segments);
    for (const side of [-1, 1]) {
      const lane = offset + side * width / 2;
      positions.push(position.x + tangent.z * lane, y, position.z - tangent.x * lane);
      uvs.push(side < 0 ? 0 : width / 8, i / segments * TRACK_LENGTH / 9);
    }
    if (i < segments) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices); g.computeVertexNormals(); return g;
}

function iceTexture() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d'), pixels = c.createImageData(512, 512);
  let seed = 5002049; const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const wave = 12 * Math.sin(x * .042 + Math.sin(y * .025) * 2) + 8 * Math.sin(y * .081);
    const n = random() * 22 - 11, v = Math.max(0, Math.min(255, 188 + wave + n));
    const i = (y * 512 + x) * 4; pixels.data[i] = v - 22; pixels.data[i + 1] = v + 4; pixels.data[i + 2] = Math.min(255, v + 21); pixels.data[i + 3] = 255;
  }
  c.putImageData(pixels, 0, 0);
  for (let i = 0; i < 110; i++) {
    let x = random() * 512, y = random() * 512;
    c.beginPath(); c.moveTo(x, y);
    for (let j = 0; j < 5; j++) { x += (random() - .5) * 95; y += (random() - .5) * 82; c.lineTo(x, y); }
    c.strokeStyle = i % 3 ? '#ebffffac' : '#245d79b2'; c.lineWidth = .8 + random() * 1.65; c.stroke();
  }
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

export function createGlacierTrackScenery(scene) {
  const root = new THREE.Group(); root.name = 'NeonKart / Glaciar Argentino'; scene.add(root);
  const geometries = new Set(), materials = new Set(), textures = new Set(), lights = [];
  const geo = g => (geometries.add(g), g), mat = m => (materials.add(m), m);
  const surfaceMap = iceTexture(); textures.add(surfaceMap);
  const ice = mat(new THREE.MeshStandardMaterial({ color: 0x8bbdce, map: surfaceMap, bumpMap: surfaceMap, bumpScale: .085, roughness: .34, metalness: .08, side: THREE.DoubleSide }));
  const glacier = mat(new THREE.MeshStandardMaterial({ color: 0x64b8d9, roughness: .42, metalness: .04, flatShading: true, side: THREE.DoubleSide }));
  const deepIce = mat(new THREE.MeshStandardMaterial({ color: 0x27759d, roughness: .36, metalness: .07, flatShading: true, side: THREE.DoubleSide }));
  const snow = mat(new THREE.MeshStandardMaterial({ color: 0xecfaff, roughness: .92, side: THREE.DoubleSide }));
  const water = mat(new THREE.MeshStandardMaterial({ color: 0x168da1, roughness: .27, metalness: .22, side: THREE.DoubleSide }));
  const rock = mat(new THREE.MeshStandardMaterial({ color: 0x3e5b70, roughness: .92, flatShading: true }));
  const cyan = mat(new THREE.MeshBasicMaterial({ color: 0x8ffaff, toneMapped: false, side: THREE.DoubleSide }));
  const violet = mat(new THREE.MeshBasicMaterial({ color: 0xbcb1ff, toneMapped: false, side: THREE.DoubleSide }));
  const black = mat(new THREE.MeshStandardMaterial({ color: 0x244b62, roughness: .76 }));
  const dummy = new THREE.Object3D();
  function mesh(g, m, name, parent = root) {
    const o = new THREE.Mesh(geo(g), m); o.name = name; o.receiveShadow = true; parent.add(o); return o;
  }
  function instances(g, m, count, name) {
    const o = new THREE.InstancedMesh(geo(g), m, count); o.name = name; o.frustumCulled = false; o.receiveShadow = true; root.add(o); return o;
  }
  function place(batch, i, x, y, z, sx, sy, sz, angle = 0) {
    dummy.position.set(x, y, z); dummy.rotation.set(0, angle, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); batch.setMatrixAt(i, dummy.matrix);
  }

  const lake = mesh(new THREE.PlaneGeometry(1000, 1000), water, 'Lago turquesa del glaciar');
  lake.rotation.x = -Math.PI / 2; lake.position.y = -3.1;
  mesh(ribbon(0, TRACK_WIDTH + 12, -1.4), deepIce, 'Plataforma glacial maciza');
  mesh(ribbon(0, TRACK_WIDTH + 4, -.18), snow, 'Banquinas de nieve');
  mesh(ribbon(0, TRACK_WIDTH, -.055), ice, 'Pista de hielo resbaladizo');
  for (const side of [-1, 1]) {
    mesh(ribbon(side * (TRACK_WIDTH / 2 + .35), 1.55, .015), glacier, 'Cordón de hielo');
    mesh(ribbon(side * (TRACK_WIDTH / 2 + .88), .12, .19), side > 0 ? cyan : violet, 'Guía LED bajo hielo');
    mesh(ribbon(side * (TRACK_WIDTH / 2 + 2.55), 1.6, -.08), snow, 'Acumulación de nieve');
  }
  const sections = Math.floor(TRACK_LENGTH / 5.5);
  const seams = instances(new THREE.BoxGeometry(TRACK_WIDTH - 1, .012, .06), deepIce, sections, 'Grietas finas de hielo');
  const center = instances(new THREE.BoxGeometry(.11, .02, 1.2), cyan, sections, 'Puntos de guía central');
  const barrier = instances(new THREE.BoxGeometry(.55, .5, 5.1), glacier, sections * 2, 'Defensas de hielo');
  for (let i = 0; i < sections; i++) {
    const t = i / sections, p = sampleTrack(t);
    place(seams, i, p.position.x, .018, p.position.z, 1, 1, 1, p.heading);
    place(center, i, p.position.x, .022, p.position.z, 1, 1, 1, p.heading);
    for (const side of [-1, 1]) {
      const q = sampleTrack(t, side * (TRACK_WIDTH / 2 + 1.7));
      place(barrier, i * 2 + (side > 0 ? 1 : 0), q.position.x, .2, q.position.z, 1, 1, 1, q.heading);
    }
  }
  for (const o of [seams, center, barrier]) o.instanceMatrix.needsUpdate = true;

  // Serrated blue glacier wall on the outer edge; the inner edge opens to the lake.
  const needles = instances(new THREE.IcosahedronGeometry(1, 1), glacier, 190, 'Picos azulados del glaciar');
  const blueCracks = instances(new THREE.IcosahedronGeometry(1, 0), deepIce, 86, 'Grietas profundas del hielo');
  for (let i = 0; i < needles.count; i++) {
    const q = sampleTrack(i / needles.count, TRACK_WIDTH / 2 + 14 + (i % 3) * 2);
    const h = 8 + i % 9 * 2.9;
    place(needles, i, q.position.x, h * .39 - 2, q.position.z, 5.2 + i % 3 * 1.1, h, 4.3 + i % 4, i * .8);
    if (i < blueCracks.count) place(blueCracks, i, q.position.x + 1.5, h * .13, q.position.z - 1.3, 2.6, h * .31, 1.7, i * .5);
  }
  needles.instanceMatrix.needsUpdate = true; blueCracks.instanceMatrix.needsUpdate = true;
  const mountains = instances(new THREE.ConeGeometry(1, 1, 5), rock, 72, 'Cordillera patagónica');
  const peaks = instances(new THREE.ConeGeometry(1, 1, 5), snow, 72, 'Cumbres nevadas');
  for (let i = 0; i < 72; i++) {
    const q = sampleTrack((i + .37) / 72, TRACK_WIDTH / 2 + 120 + i % 5 * 10);
    const h = 42 + (i * 17) % 61, r = 20 + (i * 13) % 18;
    place(mountains, i, q.position.x, h / 2 - 4, q.position.z, r, h, r, i * .3);
    place(peaks, i, q.position.x, h * .79 - 4, q.position.z, r * .37, h * .43, r * .37, i * .3);
  }
  mountains.instanceMatrix.needsUpdate = true; peaks.instanceMatrix.needsUpdate = true;
  const floes = instances(new THREE.IcosahedronGeometry(1, 0), snow, 48, 'Témpanos sobre el lago');
  for (let i = 0; i < 48; i++) {
    const angle = i * 2.399963, radius = 18 + Math.sqrt(i / 48) * 75;
    place(floes, i, Math.cos(angle) * radius + 15, -2.95, Math.sin(angle) * radius, 2 + i % 4, .4 + i % 3 * .18, 1.6 + i % 5, angle);
  }
  floes.instanceMatrix.needsUpdate = true;

  // Overhanging ice bridges give falling icicles a visible source above the road.
  const bridges = [];
  for (const [index, t] of ICE_BRIDGE_STATIONS.entries()) {
    const at = sampleTrack(t), group = new THREE.Group();
    group.name = 'Techo de hielo / carámbanos'; group.position.copy(at.position); group.rotation.y = at.heading; root.add(group); bridges.push(group);
    for (const side of [-1, 1]) {
      const post = mesh(new THREE.IcosahedronGeometry(1, 1), glacier, 'Pilar del arco glacial', group);
      post.position.set(side * (TRACK_WIDTH / 2 + 3.3), 8, 0); post.scale.set(3.8, 10.5, 5.4);
    }
    const roof = mesh(new THREE.BoxGeometry(TRACK_WIDTH + 9, 2.5, 10), glacier, 'Bóveda glacial', group); roof.position.y = 18.1;
    const snowcap = mesh(new THREE.BoxGeometry(TRACK_WIDTH + 11, .8, 11), snow, 'Nieve sobre la bóveda', group); snowcap.position.y = 19.7;
    for (let j = -3; j <= 3; j++) {
      const shard = mesh(new THREE.ConeGeometry(.6 + (j + 3) % 3 * .2, 2.1 + j % 3 * .6, 7), deepIce, 'Carámbano fijo', group);
      shard.position.set(j * (TRACK_WIDTH / 8), 15.9 - j % 2 * .4, -2.4);
      shard.rotation.z = Math.PI;
    }
  }

  const gantry = createStartGantry(root, { glacier: true });
  const sun = new THREE.DirectionalLight(0xe8f8ff, 1.35); sun.position.set(-70, 115, -45); scene.add(sun, sun.target); lights.push(sun);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 220 }); sun.shadow.camera.updateProjectionMatrix();
  const hemisphere = new THREE.HemisphereLight(0xd5efff, 0x2f8297, .9); scene.add(hemisphere); lights.push(hemisphere);
  const following = new THREE.PointLight(0xc5f9ff, 42, 55, 2); root.add(following); lights.push(following);
  const previous = { background: scene.background, fog: scene.fog };
  scene.background = new THREE.Color(0x728fa7); scene.fog = new THREE.Fog(0x728fa7, 240, 580);
  return { root, cameraSolids: gantry.solids, colliders: [], buildings: [], ready: Promise.resolve(),
    update(time, racing, position, countdown = null) {
      gantry.update(time, racing, countdown);
      lake.material.color.setHSL(.51, .5, .52 + Math.sin(time * .5) * .012);
      if (position) {
        following.position.set(position.x, 5, position.z);
        const x = Math.round(position.x), z = Math.round(position.z);
        sun.position.set(x - 70, 115, z - 45); sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld();
      }
    },
    dispose() {
      root.removeFromParent(); for (const light of lights) light.removeFromParent(); sun.target.removeFromParent(); sun.shadow.dispose();
      Object.assign(scene, previous);
      root.traverse(o => { if (o.geometry) geometries.add(o.geometry); if (o.material) for (const m of [].concat(o.material)) materials.add(m); });
      for (const m of materials) m.dispose(); for (const g of geometries) g.dispose(); for (const t of textures) t.dispose();
    },
  };
}
