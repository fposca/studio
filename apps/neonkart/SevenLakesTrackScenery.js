import * as THREE from 'three';
import { sampleTrack, nearestTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { createPatagoniaForest, patagoniaRelief, patagoniaCliffMaterial } from './SevenLakesNature.js';
import { createSevenLakesStart } from './SevenLakesStart.js';
import { patagoniaTextures, patagoniaWater } from './SevenLakesDetails.js';
import { sevenLakesWinterRoad, sevenLakesSnowBank, SevenLakesSnowfall, winterDust } from './SevenLakesWinter.js';

function ribbon(offset, width, y, tile = 5, segments = 500) {
  const points = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const { position, tangent } = sampleTrack(i / segments);
    for (const side of [-1, 1]) {
      const lane = offset + side * width / 2;
      points.push(position.x + tangent.z * lane, y, position.z - tangent.x * lane);
      uvs.push(side < 0 ? 0 : width / tile, i / segments * TRACK_LENGTH / tile);
    }
    if (i < segments) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals(); return geometry;
}

function lakeGeometry(rx, rz, seed, inner = 0) {
  const positions = [0, 0, 0], uvs = [.5, .5], indices = [], segments = 96;
  for (let i = 0; i <= segments; i++) {
    const a = i * Math.PI * 2 / segments;
    const ripple = 1 + Math.sin(a * 7 + seed) * .035 + Math.sin(a * 13 - seed * 3) * .025;
    positions.push(Math.cos(a) * rx * (ripple + inner), 0, Math.sin(a) * rz * (ripple + inner));
    uvs.push(.5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5);
    if (i < segments) indices.push(0, i + 1, i + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geometry.setIndex(indices);
  geometry.computeVertexNormals(); return geometry;
}

export function createSevenLakesTrackScenery(scene, renderer) {
  const root = new THREE.Group(); root.name = 'NeonKart / Ruta de los Siete Lagos'; scene.add(root);
  const previous = { background: scene.background, environment: scene.environment, environmentIntensity: scene.environmentIntensity, fog: scene.fog };
  let alive = true;
  const geometries = new Set(), materials = new Set(), textures = new Set(), lights = [], pending = [];
  const geo = g => (geometries.add(g), g), mat = m => (materials.add(m), m);
  let seed = 907;
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  function canvas(w, h, paint, srgb = true) {
    const element = document.createElement('canvas'); element.width = w; element.height = h; paint(element.getContext('2d'), w, h);
    const texture = new THREE.CanvasTexture(element); texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 4; textures.add(texture); return texture;
  }
  function loadTexture(url, repeat = true) {
    let texture;
    pending.push(new Promise(resolve => {
      texture = new THREE.TextureLoader().load(url.href, t => { if (!alive) t.dispose(); resolve(); }, undefined, resolve);
    }));
    texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
    texture.wrapS = texture.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    textures.add(texture); return texture;
  }
  const sky = canvas(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#647e99'); g.addColorStop(.39, '#a3b8ca'); g.addColorStop(.53, '#d4dfe7'); g.addColorStop(.64, '#c5d5e0'); g.addColorStop(1, '#8ba3b7');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 50; i++) {
      const x = rand() * w, y = h * (.22 + rand() * .28), size = 16 + rand() * 68;
      const cloud = c.createRadialGradient(x, y, 0, x, y, size);
      cloud.addColorStop(0, '#ffffff80'); cloud.addColorStop(1, '#ffffff00');
      c.fillStyle = cloud; c.fillRect(x - size, y - size, size * 2, size * 2);
    }
  });
  sky.mapping = THREE.EquirectangularReflectionMapping; scene.background = sky; scene.environment = sky; scene.environmentIntensity = .5;
  scene.fog = new THREE.Fog(0xbdcedc, 170, 980);
  const earthMap = canvas(512, 512, (c, w, h) => {
    c.fillStyle = '#dce5eb'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const v = 150 + Math.floor(rand() * 100); c.fillStyle = `rgba(${v-9},${v},${Math.min(255,v+8)},.23)`;
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 3);
    }
  });
  const maps = patagoniaTextures(canvas, rand);
  const cliffMap = loadTexture(new URL('./assets/patagonia-rock-v3.webp', import.meta.url));
  const sprayMap = loadTexture(new URL('./assets/patagonia-cypress-v3.webp', import.meta.url), false);
  const barkMap = loadTexture(new URL('./assets/cemetery/cemetery-bark-v1.webp', import.meta.url));
  const groundMap = earthMap.clone(); groundMap.repeat.set(105, 105); textures.add(groundMap);
  const road = mat(sevenLakesWinterRoad(4.8));
  const earth = mat(new THREE.MeshStandardMaterial({ map: groundMap, bumpMap: groundMap, bumpScale: .08, color: 0xffffff, roughness: .96, side: THREE.DoubleSide }));
  const gravel = mat(new THREE.MeshStandardMaterial({ map: earthMap, bumpMap: earthMap, bumpScale: .1, color: 0xc1ced8, roughness: .95, side: THREE.DoubleSide }));
  const snow = mat(new THREE.MeshStandardMaterial({ map: earthMap, bumpMap: earthMap, bumpScale: .075, color: 0xffffff, roughness: .94, side: THREE.DoubleSide }));
  const rock = mat(new THREE.MeshStandardMaterial({ map: maps.stone, bumpMap: maps.stone, bumpScale: .12, color: 0xa1a59a, roughness: .92 }));
  winterDust(rock, 1.15);
  const mountain = mat(patagoniaCliffMaterial(cliffMap));
  const white = mat(new THREE.MeshStandardMaterial({ color: 0xf3f2db, roughness: .92, side: THREE.DoubleSide }));
  const yellow = mat(new THREE.MeshStandardMaterial({ color: 0xe8bd5d, roughness: .91, side: THREE.DoubleSide }));
  const wood = mat(new THREE.MeshStandardMaterial({ map: maps.timber, bumpMap: maps.timber, bumpScale: .065, color: 0xb8a487, roughness: .9 }));
  const woodLight = mat(new THREE.MeshStandardMaterial({ map: maps.timber, bumpMap: maps.timber, bumpScale: .065, color: 0xd9d1b8, roughness: .86 }));
  const iron = mat(new THREE.MeshStandardMaterial({ color: 0x4c5556, metalness: .7, roughness: .43 }));
  winterDust(wood, .95); winterDust(woodLight, .95);
  const lakeColors = [0x254c65, 0x305a70, 0x315f69, 0x264963, 0x315b70, 0x32636b, 0x30536a];
  const lakeTime = { value: 0 };
  const reflection = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const lakeMaterials = lakeColors.map(color => mat(patagoniaWater(color, lakeTime, reflection.texture)));
  const waterMeshes = [];
  const box = geo(new THREE.BoxGeometry(1, 1, 1)), trunkGeo = geo(new THREE.CylinderGeometry(.3, .48, 1, 6)), stoneGeo = geo(new THREE.IcosahedronGeometry(1, 1));
  const dummy = new THREE.Object3D(), batches = new Map();
  function instance(g, m, x, y, z, sx, sy, sz, angle = 0) {
    const key = g.uuid + '/' + m.uuid;
    if (!batches.has(key)) batches.set(key, { g, m, matrices: [] });
    dummy.position.set(x, y, z); dummy.rotation.set(0, angle, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
    batches.get(key).matrices.push(dummy.matrix.clone());
  }
  function mesh(g, m, name) { const o = new THREE.Mesh(geo(g), m); o.name = name; o.receiveShadow = true; root.add(o); return o; }
  function panel(text, subtitle, width = 12, height = 3.4) {
    return canvas(1024, 320, (c, w, h) => {
      c.fillStyle = '#213a34'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f6e9bb'; c.lineWidth = 18; c.strokeRect(11, 11, w - 22, h - 22);
      c.textAlign = 'center'; c.fillStyle = '#fff9df'; c.font = '900 96px Arial'; c.fillText(text, w / 2, 143);
      c.font = '700 42px Arial'; c.fillText(subtitle, w / 2, 242);
    });
  }

  // The seven basins occupy both sides of the mountain road. The central one is visible from the opening straight.
  const lakes = [
    { name: 'LAGO LÁCAR', x: -18, z: -8, rx: 168, rz: 142 },
    { name: 'ESPEJO', x: -169, z: -220, rx: 62, rz: 45 },
    { name: 'CORRENTOSO', x: 40, z: -257, rx: 70, rz: 40 },
    { name: 'ESCONDIDO', x: 267, z: -150, rx: 48, rz: 39 },
    { name: 'VILLARINO', x: 278, z: 76, rx: 55, rz: 48 },
    { name: 'FALKNER', x: 25, z: 265, rx: 77, rz: 46 },
    { name: 'MACHÓNICO', x: -245, z: 153, rx: 58, rz: 44 },
  ];
  const ground = mesh(new THREE.PlaneGeometry(1120, 1120), earth, 'Suelo patagónico nevado'); ground.rotation.x = -Math.PI / 2; ground.position.y = -2.02;
  const highRelief = geo(patagoniaRelief()), lowRelief = geo(patagoniaRelief(224, 40));
  const mountains = mesh(highRelief, mountain, 'Andes / granito, quebradas y nieve'); mountains.frustumCulled = false;
  for (const [index, lake] of lakes.entries()) {
    const beach = mesh(lakeGeometry(lake.rx * 1.07, lake.rz * 1.07, index + 1), gravel, `Ribera de ${lake.name}`);
    beach.position.set(lake.x, -1.94, lake.z);
    const water = mesh(lakeGeometry(lake.rx, lake.rz, index + 1), lakeMaterials[index], `Agua transparente / ${lake.name}`);
    water.position.set(lake.x, -1.78, lake.z); water.renderOrder = 1; waterMeshes.push(water);
    for (let j = 0; j < 36; j++) {
      const a = j * Math.PI * 2 / 36 + index, rr = .91 + rand() * .09;
      const x = lake.x + Math.cos(a) * lake.rx * rr, z = lake.z + Math.sin(a) * lake.rz * rr;
      instance(stoneGeo, rock, x, -1.55, z, 1.1 + rand() * 2.1, .5 + rand() * 1.4, 1.2 + rand() * 2.3);
    }
  }
  mesh(ribbon(0, TRACK_WIDTH + 11, -.52), gravel, 'Terraplén de ruta');
  mesh(ribbon(0, TRACK_WIDTH + 3, -.16), gravel, 'Banquinas de grava');
  mesh(ribbon(0, TRACK_WIDTH, -.036, 4.8), road, 'Ruta de los Siete Lagos / asfalto húmedo y nieve');
  for (const side of [-1,1]) mesh(sevenLakesSnowBank(side), snow, 'Siete Lagos / nieve acumulada en la banquina');
  for (const side of [-1, 1]) {
    mesh(ribbon(side * (TRACK_WIDTH / 2 - .45), .13, .014), white, 'Línea blanca de borde');
    mesh(ribbon(side * (TRACK_WIDTH / 2 + 1.4), 1.2, -.16), gravel, 'Banquina de ruta');
    mesh(ribbon(side * (TRACK_WIDTH / 2 + 3), .5, -.13), rock, 'Drenaje de piedra');
  }
  const segmentCount = Math.floor(TRACK_LENGTH / 6);
  for (let i = 0; i < segmentCount; i++) {
    const t = i / segmentCount, at = sampleTrack(t);
    if (i % 3 !== 0) for (const side of [-1, 1]) {
      const q = sampleTrack(t, side * .19);
      instance(box, yellow, q.position.x, .019, q.position.z, .095, .017, 2.9, q.heading);
    }
    if (i % 2 === 0) for (const side of [-1, 1]) {
      const q = sampleTrack(t, side * (TRACK_WIDTH / 2 + 1.4));
      instance(box, wood, q.position.x, .6, q.position.z, .16, 1.2, .16, q.heading);
      instance(box, woodLight, q.position.x, 1.03, q.position.z, .13, .12, 5.7, q.heading);
      instance(box, iron, q.position.x, .7, q.position.z, .12, .06, 5.7, q.heading);
    }
    if (i % 8 === 0) for (const side of [-1, 1]) {
      const q = sampleTrack(t, side * (TRACK_WIDTH / 2 + 2.2));
      instance(box, white, q.position.x, .48, q.position.z, .12, .88, .12);
      instance(box, yellow, q.position.x, .72, q.position.z, .13, .16, .14);
    }
  }
  // Shared plank geometry and instanced fasteners give the piers grain and depth at low draw cost.
  const peg = geo(new THREE.CylinderGeometry(.065, .065, .07, 6));
  for (const [x, z, angle, length] of [[-166, 12, Math.PI / 2, 58], [139, 47, -Math.PI / 2, 40]]) {
    const dockPoint = (dx, dz) => [x + Math.cos(angle) * dx + Math.sin(angle) * dz, z - Math.sin(angle) * dx + Math.cos(angle) * dz];
    for (let i = 0; i < Math.floor(length / .62); i++) {
      const [px, pz] = dockPoint(0, i * .62);
      instance(box, i % 5 ? woodLight : wood, px, -.42 + (i % 3) * .006, pz, 5.6, .19, .58, angle);
      if (i % 2 === 0) for (const side of [-1, 1]) {
        const [bx, bz] = dockPoint(side * 2.25, i * .62); instance(peg, iron, bx, -.31, bz, 1, 1, 1);
      }
      if (i % 7 === 0) for (const side of [-1, 1]) {
        const [px, pz] = dockPoint(side * 2.65, i * .62); instance(trunkGeo, wood, px, -1.2, pz, .9, 3, .9, angle);
        instance(box, iron, px, .08, pz, .5, .12, .5, angle);
      }
    }
    for (const side of [-1, 1]) {
      const [px, pz] = dockPoint(side * 2.15, length / 2 - .3); instance(box, wood, px, -.71, pz, .28, .4, length, angle);
    }
  }
  // Coihue canopies, cypresses, glacial stones and flowers line the road and shore.
  const treeSites = [];
  for (let i = 0; i < 710; i++) {
    const t = (i * .618034 + rand() * .015) % 1, side = i % 3 ? 1 : -1, lane = side * (TRACK_WIDTH / 2 + 9 + rand() * 76);
    const at = sampleTrack(t, lane); treeSites.push([at.position.x, at.position.z, 8 + rand() * 11, rand()]);
  }
  for (let i = 0; i < 230; i++) {
    const a = i * 2.39996, r = 205 + rand() * 165;
    treeSites.push([Math.cos(a) * r, Math.sin(a) * r, 8 + rand() * 14, rand()]);
  }
  const plantedSites = treeSites.filter(([x,z]) => nearestTrack(x,z).distance >= TRACK_WIDTH / 2 + 6 &&
    !lakes.some(lake => ((x-lake.x)/(lake.rx*1.06))**2 + ((z-lake.z)/(lake.rz*1.06))**2 < 1));
  const forest = createPatagoniaForest(root, plantedSites, { bark: barkMap, spray: sprayMap, leaves: maps.leaves, farNeedles: maps.needles });
  for (let i = 0; i < 170; i++) {
    const t = rand(), lane = (i % 2 ? 1 : -1) * (TRACK_WIDTH / 2 + 6 + rand() * 15), at = sampleTrack(t, lane);
    if (lakes.some(lake => ((at.position.x - lake.x) / lake.rx) ** 2 + ((at.position.z - lake.z) / lake.rz) ** 2 < 1)) continue;
    instance(stoneGeo, rock, at.position.x, -1.6, at.position.z, .55 + rand() * 1.8, .38 + rand(), .6 + rand() * 2);
  }
  for (const batch of batches.values()) {
    const im = new THREE.InstancedMesh(batch.g, batch.m, batch.matrices.length);
    im.name = 'Siete Lagos / vegetación y detalles'; im.receiveShadow = true; im.castShadow = batch.m === rock;
    batch.matrices.forEach((matrix, i) => im.setMatrixAt(i, matrix)); im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere(); root.add(im);
  }
  batches.clear();
  const signs = [
    [.08, 'LAGO ESPEJO', 'MIRADOR  /  400 m'],
    [.27, 'CORRENTOSO', 'AGUA TURQUESA'],
    [.48, 'PRECAUCIÓN', 'NIEVE / CALZADA RESBALADIZA'],
    [.72, 'LAGO FALKNER', 'BOSQUE ANDINO'],
  ];
  for (const [t, title, subtitle] of signs) {
    const at = sampleTrack(t, TRACK_WIDTH / 2 + 8), group = new THREE.Group(); group.position.set(at.position.x, 0, at.position.z); group.rotation.y = at.heading; root.add(group);
    for (const x of [-4.6, 4.6]) { const post = new THREE.Mesh(box, wood); post.position.set(x, 2, 0); post.scale.set(.26, 4, .3); group.add(post); }
    const texture = panel(title, subtitle), sign = new THREE.Mesh(geo(new THREE.PlaneGeometry(11, 3.5)), mat(new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })));
    sign.position.set(0, 3.75, .25); group.add(sign);
  }
  const gantry = createSevenLakesStart(root, maps, canvas);
  const snowfall = new SevenLakesSnowfall(root, renderer);
  const sun = new THREE.DirectionalLight(0xd6e6ff, 1.65); sun.position.set(-120, 170, 130); scene.add(sun, sun.target); lights.push(sun);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0002; sun.shadow.normalBias = .05;
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 350 }); sun.shadow.camera.updateProjectionMatrix();
  const hemi = new THREE.HemisphereLight(0xe4f1ff, 0x91a5b6, .65); scene.add(hemi); lights.push(hemi);
  const ready = Promise.all(pending).then(async () => {
    if (!alive || !renderer) return;
    // Reuse the photographic sprays in the distant silhouette so the forest keeps the same foliage at every distance.
    if (sprayMap.image?.width) {
      const distantNeedles = canvas(512, 1024, (c,w,h) => {
        c.clearRect(0,0,w,h); c.fillStyle = '#514a35'; c.beginPath();
        c.moveTo(w*.486,h*.97); c.lineTo(w*.497,h*.07); c.lineTo(w*.506,h*.97); c.fill();
        for (let layer=0;layer<15;layer++) {
          const f=layer/15, y=h*(.85-f*.74), extent=w*(.41-f*.36);
          for (const side of [-1,1]) for (let spray=0;spray<2;spray++) {
            c.save(); c.translate(w*.5 + side*(spray*8 + Math.sin(layer*2.7)*7),y+spray*17);
            c.scale(side,1); c.rotate(-.11+Math.sin(layer*1.7+spray)*.15);
            c.drawImage(sprayMap.image,-extent*.08,-extent*.31,extent*(1+Math.sin(layer*3.7)*.1),extent*.68); c.restore();
          }
        }
      });
      distantNeedles.wrapS = distantNeedles.wrapT = THREE.ClampToEdgeWrapping;
      forest.setFarNeedles(distantNeedles);
    }
    // Capture only once: reflections retain the mountains/forest without a second scene render each frame.
    const camera = new THREE.CubeCamera(.5, 900, reflection); camera.position.set(-18, 1.2, -8);
    const shadowEnabled = renderer.shadowMap.enabled;
    // Shadow depth textures may not exist during loading. Disable shadow sampling
    // for this one-off bake rather than binding an empty color texture to a shadow sampler.
    try {
      renderer.shadowMap.enabled = false;
      await renderer.compileAsync(scene, camera.children[0]);
      if (!alive) return;
      waterMeshes.forEach(w => { w.visible = false; }); snowfall.points.visible = false;
      camera.update(renderer, scene);
    } finally {
      waterMeshes.forEach(w => { w.visible = true; }); snowfall.points.visible = true;
      renderer.shadowMap.enabled = shadowEnabled;
    }
  });
  return { root, setQuality(tier) {
      forest.setQuality(tier); snowfall.setQuality(tier); mountains.geometry = tier === 'low' || tier === 'medium' ? lowRelief : highRelief;
    }, cameraSolids: gantry.solids, colliders: [], buildings: [], ready, snowfall,
    update(time, racing, position, countdown = null) {
      gantry.update(time, racing, countdown); lakeTime.value = time; forest.update(time, position); snowfall.update(time, position);
      if (position) { sun.position.set(position.x - 120, 170, position.z + 130); sun.target.position.copy(position); sun.target.updateMatrixWorld(); }
    },
    dispose() {
      alive = false; snowfall.dispose(); forest.dispose(); reflection.dispose(); root.removeFromParent(); lights.forEach(light => light.removeFromParent()); sun.target.removeFromParent(); sun.shadow.dispose();
      root.traverse(o => { if (o.geometry) geometries.add(o.geometry); if (o.material) for (const material of [].concat(o.material)) { materials.add(material); for (const value of Object.values(material)) if (value?.isTexture) textures.add(value); } });
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose()); Object.assign(scene, previous);
    },
  };
}
