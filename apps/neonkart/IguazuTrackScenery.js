import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createStartGantry } from './StartGantry.js';
import { createIguazuCliffGeometry, createIguazuFallGeometry, createIguazuWaterMaterials, createIguazuMist } from './iguazuWaterVisuals.js';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';

function ribbon(offset, width, y, segments = 360) {
  const vertices = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const { position, tangent } = sampleTrack(i / segments);
    for (const side of [-1, 1]) {
      const lane = offset + side * width / 2;
      vertices.push(position.x + tangent.z * lane, y, position.z - tangent.x * lane);
      uvs.push(side < 0 ? 0 : width / 5, i / segments * TRACK_LENGTH / 5);
    }
    if (i < segments) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices); g.computeVertexNormals(); return g;
}

function forestElevation(t, lane) {
  const d = Math.max(0, lane - TRACK_WIDTH / 2 - 5);
  const gorge = THREE.MathUtils.smoothstep(t, .12, .17) * (1 - THREE.MathUtils.smoothstep(t, .35, .4));
  if (gorge > 0) return -1.8 - 6.6 * gorge * Math.min(d / 9, 1);
  return -1.8 + Math.min(d / 35, 1) * (4.5 + Math.sin(t * Math.PI * 18) * 2.1 + Math.sin(t * Math.PI * 46) * 1.2);
}

function forestGeometry() {
  const positions = [], uvs = [], indices = [], columns = 240, rows = 12;
  for (let i = 0; i <= columns; i++) {
    const t = i / columns, path = sampleTrack(t);
    for (let j = 0; j <= rows; j++) {
      const lane = TRACK_WIDTH / 2 + 3 + j / rows * 82;
      positions.push(path.position.x + path.tangent.z * lane, forestElevation(t, lane), path.position.z - path.tangent.x * lane);
      uvs.push(lane / 8, t * TRACK_LENGTH / 8);
      if (i < columns && j < rows) {
        const a = i * (rows + 1) + j; indices.push(a, a + rows + 1, a + 1, a + 1, a + rows + 1, a + rows + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(indices); g.computeVertexNormals(); return g;
}

export function createIguazuTrackScenery(scene) {
  const root = new THREE.Group(); root.name = 'NeonKart / Cataratas del Iguazu'; scene.add(root);
  const geometries = new Set(), materials = new Set(), textures = new Set(), lights = [], pending = [];
  const geo = g => (geometries.add(g), g), mat = m => (materials.add(m), m);
  const load = (url, repeat = false, color = true) => {
    let texture;
    pending.push(new Promise((resolve, reject) => { texture = new THREE.TextureLoader().load(url.href, resolve, undefined, reject); }));
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8; textures.add(texture); return texture;
  };
  const stoneMap = load(new URL('./assets/iguazu-wet-basalt-v2.webp', import.meta.url), true);
  const flowMap = load(new URL('./assets/iguazu-water-flow-v2.webp', import.meta.url), true, false);
  const treeMap = load(new URL('./assets/iguazuTree.webp', import.meta.url));
  const sky = load(new URL('./assets/iguazuSky.webp', import.meta.url));
  const previous = { background: scene.background, fog: scene.fog, environment: scene.environment, environmentIntensity: scene.environmentIntensity };
  sky.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = sky; scene.environment = sky; scene.environmentIntensity = .32; scene.fog = new THREE.Fog(0xb8cfcb, 180, 720);
  const road = mat(new THREE.MeshPhysicalMaterial({ map: stoneMap, color: 0xbcc5bf, bumpMap: stoneMap, bumpScale: .065,
    roughness: .66, metalness: 0, clearcoat: .16, clearcoatRoughness: .5, envMapIntensity: .3, side: THREE.DoubleSide }));
  const basalt = mat(new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: .32,
    color: 0xb2bbb3, roughness: .72, side: THREE.DoubleSide }));
  const cliffMaterial = mat(basalt.clone()); cliffMaterial.vertexColors = true; cliffMaterial.bumpScale = .65; cliffMaterial.color.setRGB(2.1, 2.2, 1.95);
  const wetRock = mat(new THREE.MeshPhysicalMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: .2,
    color: 0xa4b3a6, roughness: .56, clearcoat: .35, side: THREE.DoubleSide }));
  const moss = mat(new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: .3,
    color: 0x819e50, roughness: 1, side: THREE.DoubleSide }));
  const rail = mat(new THREE.MeshStandardMaterial({ color: 0x66766c, metalness: .65, roughness: .43 }));
  const teal = mat(new THREE.MeshBasicMaterial({ color: 0x68efe1, toneMapped: false, side: THREE.DoubleSide }));
  const gold = mat(new THREE.MeshBasicMaterial({ color: 0xffd578, toneMapped: false, side: THREE.DoubleSide }));
  const waterMaterials = createIguazuWaterMaterials(flowMap);
  Object.values(waterMaterials).filter(value => value?.isMaterial).forEach(mat);
  const dummy = new THREE.Object3D();
  const mesh = (geometry, material, name, parent = root) => {
    const m = new THREE.Mesh(geo(geometry), material); m.name = name; m.receiveShadow = true; parent.add(m); return m;
  };
  const instances = (geometry, material, count, name) => {
    const m = new THREE.InstancedMesh(geo(geometry), material, count); m.name = name; m.receiveShadow = true; root.add(m); return m;
  };
  const place = (batch, i, x, y, z, sx, sy, sz, angle = 0) => {
    dummy.position.set(x, y, z); dummy.rotation.set(0, angle, 0); dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix(); batch.setMatrixAt(i, dummy.matrix);
  };
  const water = mesh(new THREE.PlaneGeometry(1400, 1400), waterMaterials.river, 'Rio Iguazu / reflejos y corriente');
  water.rotation.x = -Math.PI / 2; water.position.y = -8;
  mesh(forestGeometry(), moss, 'Barrancas y suelo de selva');
  mesh(ribbon(0, TRACK_WIDTH + 10, -1.2), basalt, 'Puente de piedra / soporte');
  mesh(ribbon(0, TRACK_WIDTH + 3, -.18), wetRock, 'Banquinas de basalto');
  mesh(ribbon(0, TRACK_WIDTH, -.05), road, 'Basalto humedo / circuito');
  for (const side of [-1, 1]) {
    mesh(ribbon(side * (TRACK_WIDTH / 2 + .28), .2, .032), side > 0 ? teal : gold, 'Guia luminosa');
    mesh(ribbon(side * (TRACK_WIDTH / 2 + 1.9), 1.7, -.05), basalt, 'Zocalo lateral');
  }
  const count = Math.floor(TRACK_LENGTH / 6.5);
  const barriers = instances(new THREE.BoxGeometry(.28, .46, 6.1), rail, count * 2, 'Guardarrail de mirador');
  const edgeLeds = instances(new THREE.BoxGeometry(.075, .07, 4.2), teal, count * 2, 'LED de guardarrail');
  const laneMarks = instances(new THREE.BoxGeometry(.14, .015, 2.1), gold, count, 'Marcas centrales');
  const bridgeSupports = instances(new THREE.CylinderGeometry(.8, 1.2, 8, 7), basalt, Math.ceil(count / 5) * 2, 'Pilares de puente');
  for (let i = 0; i < count; i++) {
    const t = i / count, p = sampleTrack(t);
    place(laneMarks, i, p.position.x, .002, p.position.z, 1, 1, 1, p.heading);
    for (const side of [-1, 1]) {
      const q = sampleTrack(t, side * (TRACK_WIDTH / 2 + .95));
      const k = i * 2 + (side > 0 ? 1 : 0);
      place(barriers, k, q.position.x, .43, q.position.z, 1, 1, 1, q.heading);
      place(edgeLeds, k, q.position.x, .71, q.position.z, 1, 1, 1, q.heading);
      if (i % 5 === 0) {
        const base = sampleTrack(t, side * (TRACK_WIDTH / 2 - 1));
        place(bridgeSupports, i / 5 * 2 + (side > 0 ? 1 : 0), base.position.x, -4.3, base.position.z, 1, 1, 1);
      }
    }
  }
  for (const batch of [barriers, edgeLeds, laneMarks, bridgeSupports]) batch.instanceMatrix.needsUpdate = true;


  // The horseshoe is real geometry, visible beyond the opening straight.
  // Every curtain sits in front of the rock envelope and reaches the river.
  const cascades = [
    { x: -147, z: -305, width: 96, height: 36, angle: .15 },
    { x: -53, z: -316, width: 98, height: 42, angle: 0 },
    { x: 43, z: -310, width: 96, height: 39, angle: -.12 },
    { x: 131, z: -283, width: 86, height: 31, angle: -.36 },
  ];
  for (const [i, progress] of [.085, .32, .58, .82].entries()) {
    const at = sampleTrack(progress, -TRACK_WIDTH / 2 - 49);
    cascades.push({ x: at.position.x, z: at.position.z, width: 60 + i % 2 * 8,
      height: 23 + i % 3 * 4, angle: at.heading });
  }
  const mistClouds = [], treePlacements = [];
  const local = new THREE.Vector3();
  cascades.forEach((fall, index) => {
    const group = new THREE.Group(); group.name = 'Salto ' + (index + 1);
    group.position.set(fall.x, 0, fall.z); group.rotation.y = fall.angle; root.add(group); group.updateMatrixWorld(true);
    mesh(createIguazuCliffGeometry(fall.width, fall.height, index), cliffMaterial, 'Acantilado estratificado', group);
    mesh(createIguazuCliffGeometry(fall.width, fall.height, index, true), moss, 'Cornisa con musgo', group);
    const tiered = index % 2 === 1 || index >= 4;
    const ledge = tiered ? fall.height * (.38 + index % 3 * .035) : -8;
    if (tiered) {
      const terrace = mesh(createIguazuCliffGeometry(fall.width * 1.04, ledge, index + 5), cliffMaterial, 'Terraza de basalto', group);
      terrace.position.z = 11;
      const shelf = mesh(createIguazuCliffGeometry(fall.width * 1.04, ledge, index + 5, true), wetRock, 'Roca lavada por el salto', group);
      shelf.position.z = 11;
      const midFoam = mesh(new THREE.PlaneGeometry(fall.width, 13), waterMaterials.foam, 'Espuma sobre terraza', group);
      midFoam.rotation.x = -Math.PI / 2; midFoam.position.set(0, ledge + .9, 7);
    }
    const streams = index < 4 ? 6 : 4, spacing = fall.width / streams;
    for (let j = 0; j < streams; j++) {
      const x = (j - (streams - 1) / 2) * spacing + Math.sin(j * 2.7 + index) * spacing * .13;
      const top = fall.height + Math.sin((x / fall.width + .5) * 19 + index) * 1.8;
      const w = spacing * (.83 + Math.sin(j * 7 + index) * .18);
      const curtain = mesh(createIguazuFallGeometry(w, top - ledge, index * 7 + j), waterMaterials.waterfall,
        'Agua en caida / corriente ' + j, group);
      curtain.position.set(x, top, -Math.sin((x / fall.width + .5) * Math.PI) * 6);
      if (tiered) {
        const lower = mesh(createIguazuFallGeometry(w * (1.03 + Math.sin(j) * .14), ledge + 8, index * 13 + j + 2),
          waterMaterials.waterfall, 'Segundo salto / agua en abanico', group);
        lower.position.set(x + Math.sin(j * 3 + index) * 1.4, ledge + .6, 11 - Math.sin((x / fall.width + .5) * Math.PI) * 6);
      }
    }
    const foam = mesh(new THREE.PlaneGeometry(fall.width * 1.2, 32), waterMaterials.foam, 'Espuma turbulenta de impacto', group);
    foam.rotation.x = -Math.PI / 2; foam.position.set(0, -7.91, tiered ? 23 : 10);
    const mist = createIguazuMist(fall.width, index); mist.position.z = tiered ? 11 : 0; group.add(mist); mistClouds.push(mist);
    geo(mist.geometry); mat(mist.material);
    // Foliage rooted in the ledges breaks the hard rock/water boundaries.
    for (let j = 0; j < streams; j++) {
      if ((j + index) % 3 === 0) continue;
      const x = (j - streams / 2) * spacing;
      const y = tiered ? ledge - 2.2 : fall.height * (.42 + j % 3 * .13);
      local.set(x, y, (tiered ? 10 : 0) - Math.sin((x / fall.width + .5) * Math.PI) * 6).applyMatrix4(group.matrixWorld);
      treePlacements.push({x: local.x, y: local.y, z: local.z, h: 4.8+j%3, angle: fall.angle});
    }
    for (let j = 0; j < Math.ceil(fall.width / 6); j++) {
      local.set((j / Math.ceil(fall.width / 6) - .48) * fall.width,
        fall.height - .2, -6 - j % 3 * 4).applyMatrix4(group.matrixWorld);
      treePlacements.push({ x: local.x, y: local.y, z: local.z, h: 10 + j % 5 * 1.8, angle: fall.angle + j * .7 });
    }
  });

  // A forested horizon encloses the gorge instead of leaving an endless ocean.
  const ridgePositions = [], ridgeUvs = [], ridgeIndices = [], ridgeSegments = 160, ridgeRows = 6;
  for (let i = 0; i <= ridgeSegments; i++) {
    const a = i / ridgeSegments * Math.PI * 2;
    const h = 35 + Math.sin(a * 7) * 11 + Math.sin(a * 17) * 6;
    for (let j = 0; j <= ridgeRows; j++) {
      const v = j / ridgeRows, r = 342 + v * 220;
      ridgePositions.push(Math.cos(a) * r, -8 + Math.sin(v * Math.PI * .8) * h, Math.sin(a) * r - 15);
      ridgeUvs.push(a * 45, v * 18);
      if (i < ridgeSegments && j < ridgeRows) {
        const k = i * (ridgeRows + 1) + j;
        ridgeIndices.push(k,k+1,k+ridgeRows+1,k+1,k+ridgeRows+2,k+ridgeRows+1);
      }
    }
  }
  const ridgeGeo = new THREE.BufferGeometry();
  ridgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(ridgePositions,3));
  ridgeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ridgeUvs,2)); ridgeGeo.setIndex(ridgeIndices); ridgeGeo.computeVertexNormals();
  mesh(ridgeGeo, moss, 'Relieve de selva / horizonte de la garganta');
  for (let i = 0; i < 120; i++) {
    const a = i / 120 * Math.PI * 2, r = 380 + i % 4 * 12, v = (r - 342) / 220;
    const h = 35 + Math.sin(a * 7) * 11 + Math.sin(a * 17) * 6;
    treePlacements.push({ x: Math.cos(a)*r, y: -8+Math.sin(v*Math.PI*.8)*h,
      z: Math.sin(a)*r-15, h: 14+i%5*2, angle: a });
  }

  const boulderGeo = mergeVertices(new THREE.IcosahedronGeometry(1, 2));
  const rockPositions = boulderGeo.attributes.position;
  for (let i = 0; i < rockPositions.count; i++) {
    const x = rockPositions.getX(i), y = rockPositions.getY(i), z = rockPositions.getZ(i);
    const r = 1 + Math.sin(x * 8 + z * 5) * .12 + Math.sin(y * 11 - x * 4) * .07;
    rockPositions.setXYZ(i, x * r, y * r, z * r);
  }
  boulderGeo.computeVertexNormals();
  const rocks = instances(boulderGeo, wetRock, 200, 'Basalto / orillas erosionadas');
  for (let i = 0; i < rocks.count; i++) {
    const p = sampleTrack((i * .754877666) % 1, (i % 2 ? 1 : -1) * (TRACK_WIDTH / 2 + 4.5 + i % 8 * 1.6));
    const s = .65 + i % 6 * .39;
    place(rocks, i, p.position.x, -1.1, p.position.z, s * 1.5, s * .78, s * 1.2, i * .71);
  }
  for (let i = 0; i < 155; i++) {
    const side = i % 6 === 0 ? -1 : 1;
    const t = (i * .6180339887) % 1, lane = side * (TRACK_WIDTH / 2 + (side < 0 ? 28 : 11) + i % 9 * 3.4);
    const p = sampleTrack(t, lane);
    if (side > 0 && t > .13 && t < .39) continue;
    treePlacements.push({ x: p.position.x, y: side > 0 ? forestElevation(t, lane) : -1.8, z: p.position.z, h: 11 + i % 8 * 1.5, angle: p.heading + i * .31 });
  }
  // Understory uses the same cutout/atlas: dense foliage without new materials.
  for (let i = 0; i < 130; i++) {
    const t = (i * .763932) % 1; if (t > .13 && t < .39) continue;
    const lane = TRACK_WIDTH / 2 + 6 + i % 7 * 2.6, p = sampleTrack(t, lane);
    treePlacements.push({ x: p.position.x, y: forestElevation(t, lane) - 1, z: p.position.z, h: 3.7 + i % 4 * .8, angle: p.heading + i });
  }
  const treeMaterial = mat(new THREE.MeshStandardMaterial({ map: treeMap, alphaTest: .24,
    side: THREE.DoubleSide, roughness: 1, metalness: 0 }));
  const treeCards = instances(new THREE.PlaneGeometry(1, 1), treeMaterial, treePlacements.length * 2, 'Selva / dosel y sotobosque');
  const tint = new THREE.Color();
  treePlacements.forEach((p, i) => {
    for (let j = 0; j < 2; j++) {
      const k = i * 2 + j;
      place(treeCards, k, p.x, p.y + p.h * .5, p.z, p.h * (.7 + i % 3 * .05), p.h, 1, p.angle + j * Math.PI * .5);
      tint.setHSL(.22 + i % 5 * .01, .1 + i % 3 * .035, .66 + i % 4 * .065);
      treeCards.setColorAt(k, tint);
    }
  });
  treeCards.instanceMatrix.needsUpdate = rocks.instanceMatrix.needsUpdate = true;
  treeCards.instanceColor.needsUpdate = true;

  const gantry = createStartGantry(root, { iguazu: true });
  const sun = new THREE.DirectionalLight(0xffefdc, 2.1); sun.position.set(-90, 155, -100); scene.add(sun, sun.target); lights.push(sun);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 280 });
  sun.shadow.bias = -.0003; sun.shadow.normalBias = .08; sun.shadow.camera.updateProjectionMatrix();
  const hemi = new THREE.HemisphereLight(0xfff8ed, 0x657253, 1.3); scene.add(hemi); lights.push(hemi);
  return { root, cameraSolids: gantry.solids, colliders: [], buildings: [], ready: Promise.all(pending),
    update(time, racing, position, countdown = null) {
      gantry.update(time, racing, countdown); waterMaterials.update(time);
      for (const mist of mistClouds) mist.material.uniforms.uTime.value = time;
      if (position) {
        sun.position.set(position.x - 90, 155, position.z - 100);
        sun.target.position.set(position.x, 0, position.z); sun.target.updateMatrixWorld();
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
