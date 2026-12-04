import * as THREE from 'three';
import { createCasaRosadaMaterials, metricBoxMaterial } from './CasaRosadaMaterials.js';
import { createCasaRosadaArchitecture } from './CasaRosadaArchitecture.js';
import { createCasaRosadaPark } from './CasaRosadaPark.js';
import { createCasaRosadaRoadMaterials, addCasaRosadaStreetDetails } from './CasaRosadaRoad.js';
import { createStartGantry } from './StartGantry.js';
import { createUrbanNightSky } from './UrbanNightSky.js';
import { casaRosadaBudget } from './casaRosadaPerformance.js';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';

function ribbon(offset, width, height, segments = 280) {
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const { position, tangent } = sampleTrack(i / segments);
    for (const side of [-1, 1]) {
      const lane = offset + side * width / 2;
      positions.push(position.x + tangent.z * lane, height, position.z - tangent.x * lane);
      uvs.push(side < 0 ? 0 : width / 5, i / segments * TRACK_LENGTH / 6);
    }
    if (i < segments) {
      const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals(); return geometry;
}

function texture(size, draw) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const context = canvas.getContext('2d'); draw(context, size);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
  return map;
}

export function createCasaRosadaTrackScenery(scene, { mobile = false } = {}) {
  const root = new THREE.Group(); root.name = 'NeonKart / Casa Rosada y Plaza de Mayo'; scene.add(root);
  const geometries = new Set(), materials = new Set(), textures = new Set(), batches = new Map();
  const previous = { background: scene.background, fog: scene.fog, environment: scene.environment, environmentIntensity: scene.environmentIntensity };
  const sky = createUrbanNightSky(51, { resolution: mobile ? 1024 : 2048 }), ready = Promise.resolve();
  textures.add(sky);
  scene.background = sky; scene.environment = sky; scene.environmentIntensity = .24;
  scene.fog = new THREE.Fog(0x18243a, 250, 840);
  const sun = new THREE.DirectionalLight(0xb9d1f4, .92); sun.position.set(-120, 115, -85);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -220; sun.shadow.camera.right = 220;
  sun.shadow.camera.top = 220; sun.shadow.camera.bottom = -220;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 550; sun.shadow.bias = -.00035; sun.shadow.normalBias = .12;
  root.add(sun); root.add(sun.target);
  const ambient = new THREE.HemisphereLight(0x9bb8dd, 0x263348, .48); root.add(ambient);
  const nightLights = [];
  for (const x of [-82, -44, 44, 82]) for (const z of [-73, 46]) {
    const light = new THREE.PointLight(0xffd9a1, 23, 34, 2);
    light.position.set(x, 7, z); root.add(light); nightLights.push(light);
  }
  for (const x of [-43, 0, 43]) {
    const light = new THREE.PointLight(0xffc28f, 60, 62, 2);
    light.position.set(x, 12, 76); root.add(light); nightLights.push(light);
  }
  const geo = g => (geometries.add(g), g), mat = m => (materials.add(m), m);
  const surfaces = createCasaRosadaMaterials(mat, textures);
  const { pavers, stone } = surfaces;
  const road = createCasaRosadaRoadMaterials(mat, textures);
  const { asphalt, paint: roadPaint, whitePaint } = road;
  const gold = mat(new THREE.MeshStandardMaterial({ color: 0xc6a765, metalness: .55, roughness: .34 }));
  const boxGeo = geo(new THREE.BoxGeometry(1, 1, 1));
  const cylinderGeo = geo(new THREE.CylinderGeometry(1, 1, 1, 12));
  const foliageGeo = geo(new THREE.IcosahedronGeometry(1, 1));
  const dummy = new THREE.Object3D(), fineBatches = [], sectorBatches = [];
  let activeBudget = casaRosadaBudget('medium', mobile);
  function instance(geometry, material, x, y, z, sx, sy, sz, angle = 0, fine = false) {
    // Thin glass, window mullions and ornamental rings must not behave like
    // opaque walls in the broad city shadow map. Solid architecture still casts.
    const casts = (geometry === boxGeo
      ? sy > .3 && Math.min(sx, sz) > .65
      : geometry === cylinderGeo ? sy > 1 && sx > .22 : geometry === foliageGeo);
    const key = geometry.uuid + '/' + material.uuid + '/' + casts + '/' + fine;
    if (!batches.has(key)) batches.set(key, { geometry, material, casts, fine, matrices: [], scales: [] });
    dummy.position.set(x, y, z); dummy.rotation.set(0, angle, 0); dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix(); batches.get(key).matrices.push(dummy.matrix.clone());
    const tile = material.userData.tileSize || 1;
    batches.get(key).scales.push(sx / tile, sy / tile, sz / tile);
  }
  const box = (material, x, y, z, w, h, d, angle = 0, fine = false) => instance(boxGeo, material, x, y, z, w, h, d, angle, fine);
  const pillar = (material, x, y, z, r, height) => instance(cylinderGeo, material, x, y, z, r, height, r);
  const ball = (material, x, y, z, sx, sy, sz) => instance(foliageGeo, material, x, y, z, sx, sy, sz);
  const mesh = (geometry, material, name) => {
    const object = new THREE.Mesh(geo(geometry), material); object.name = name;
    object.receiveShadow = true; root.add(object); return object;
  };

  // A continuous paved loop around the Plaza, with a broad view of the palace.
  box(pavers, 0, -.48, 0, 720, .85, 720);
  box(pavers, 0, .032, -10, 32, .09, 130);
  box(pavers, 0, .035, -10, 185, .09, 20);
  for (const side of [-1, 1]) {
    const curb = mesh(ribbon(side * (TRACK_WIDTH / 2 + 1.3), 2.8, .06), pavers, 'Cordón y vereda de granito');
    curb.receiveShadow = true;
    mesh(ribbon(side * (TRACK_WIDTH / 2 + .18), .22, .092), whitePaint, 'Borde blanco del circuito');
  }
  mesh(ribbon(0, TRACK_WIDTH, .12), asphalt, 'Avenida de Plaza de Mayo / asfalto texturado');
  for (const side of [-1, 1]) {
    mesh(ribbon(side * .2, .13, .143), road.yellowPaint, 'Doble linea central / pintura desgastada');
    mesh(ribbon(side * (TRACK_WIDTH / 2 - .32), .14, .143), whitePaint, 'Linea de borde / calzada');
  }
  for (let i = 0; i < 150; i++) for (const lane of [-6, 6]) {
    const { position, heading } = sampleTrack(i / 150, lane);
    box(roadPaint, position.x, .144, position.z, .15, .008, 2.8, heading);
  }
  for (const progress of [.02, .22, .48, .75]) {
    const point = sampleTrack(progress);
    const cross = new THREE.Group(); cross.position.copy(point.position); cross.rotation.y = point.heading; root.add(cross);
    for (let x = -9; x <= 9; x += 2) {
      const stripe = new THREE.Mesh(boxGeo, whitePaint); stripe.position.set(x, .148, 0);
      stripe.scale.set(1.05, .009, 2.1); cross.add(stripe);
    }
  }

  addCasaRosadaStreetDetails({ geo, box, instance, surfaces, road });
  createCasaRosadaArchitecture({ root, geo, mat, box, pillar, instance, ball, surfaces, gold });
  const park = createCasaRosadaPark({ root, geo, mat, textures, box, pillar, surfaces, mobile });
  pillar(stone, 0, 17, 78, .2, 34);
  const flagMap = texture(256, (c, size) => {
    c.fillStyle = '#80c9ec'; c.fillRect(0, 0, size, size / 3);
    c.fillStyle = '#f7f8f4'; c.fillRect(0, size / 3, size, size / 3);
    c.fillStyle = '#80c9ec'; c.fillRect(0, size * 2 / 3, size, size / 3);
    c.fillStyle = '#d9a340'; c.beginPath(); c.arc(size / 2, size / 2, 15, 0, Math.PI * 2); c.fill();
  }); textures.add(flagMap);
  const flagGeo = geo(new THREE.PlaneGeometry(7, 4, 12, 3));
  flagGeo.translate(3.4, 31, 78);
  const flag = new THREE.Mesh(flagGeo, mat(new THREE.MeshBasicMaterial({ map: flagMap, side: THREE.DoubleSide })));
  flag.name = 'Bandera argentina / Plaza de Mayo'; root.add(flag);

  for (const { geometry, material, matrices, scales, casts, fine } of batches.values()) {
    // Cull whole city blocks instead of drawing every instance in one giant batch.
    const sectors = new Map();
    matrices.forEach((matrix, index) => {
      const x = Math.floor(matrix.elements[12] / 72);
      const z = Math.floor(matrix.elements[14] / 72);
      const key = `${x}/${z}`;
      if (!sectors.has(key)) sectors.set(key, { matrices: [], scales: [] });
      sectors.get(key).matrices.push(matrix);
      sectors.get(key).scales.push(...scales.slice(index * 3, index * 3 + 3));
    });
    const batchMaterial = geometry === boxGeo && material.userData.tileSize ? mat(metricBoxMaterial(material)) : material;
    for (const sector of sectors.values()) {
      let batchGeo = geometry;
      if (batchMaterial !== material) {
        batchGeo = geo(geometry.clone());
        batchGeo.setAttribute('surfaceScale', new THREE.InstancedBufferAttribute(new Float32Array(sector.scales), 3));
      }
      const batch = new THREE.InstancedMesh(batchGeo, batchMaterial, sector.matrices.length);
      batch.castShadow = casts;
      batch.name = 'Casa Rosada / arquitectura repetida';
      if (fine) { fineBatches.push(batch); batch.userData.sceneryManaged = true; }
      sector.matrices.forEach((matrix, i) => batch.setMatrixAt(i, matrix));
      batch.instanceMatrix.needsUpdate = true;
      batch.computeBoundingSphere();
      batch.userData.fine = fine; sectorBatches.push(batch);
      batch.receiveShadow = true; root.add(batch);
    }
  }
  const gantry = createStartGantry(root, { casaRosada: true });
  return {
    root, ready, cameraSolids: [...gantry.solids, ...park.solids],
    update(time, racing, position, countdown) {
      gantry.update(time, racing, countdown); park.update(time);
      if (mobile && position) {
        const range = activeBudget.far * .68;
        for (const batch of sectorBatches) {
          const center = batch.boundingSphere.center;
          const dx = center.x - position.x, dz = center.z - position.z;
          const limit = range + Math.min(batch.boundingSphere.radius, 45);
          batch.visible = dx * dx + dz * dz < limit * limit && (!batch.userData.fine || activeBudget.fine);
        }
      }
      const attribute = flagGeo.attributes.position;
      for (let i = 0; i < attribute.count; i++) {
        const x = attribute.getX(i);
        attribute.setZ(i, 78 + Math.sin(time * 3.5 + x * .6) * Math.max(0, x) * .15);
      }
      attribute.needsUpdate = true; flagGeo.computeVertexNormals();
    },
    setQuality(tier) {
      const budget = casaRosadaBudget(tier, mobile);
      activeBudget = budget;
      sun.castShadow = tier !== 'low'; park.setQuality(budget.fine ? tier : 'low');
      for (let i = 0; i < nightLights.length; i++) nightLights[i].visible = budget.lights.includes(i);
      for (const batch of fineBatches) batch.visible = budget.fine;
      const size = tier === 'high' || tier === 'ultra' ? 2048 : 1024;
      if (sun.shadow.mapSize.x !== size) {
        sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null;
      }
    },
    dispose() {
      scene.background = previous.background; scene.fog = previous.fog;
      scene.environment = previous.environment; scene.environmentIntensity = previous.environmentIntensity;
      sun.shadow.map?.dispose();
      root.traverse(object => {
        if (object.isInstancedMesh) object.dispose();
        if (object.geometry) geometries.add(object.geometry);
        for (const material of [].concat(object.material || [])) {
          materials.add(material);
          for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
        }
      });
      root.removeFromParent();
      for (const value of geometries) value.dispose();
      for (const value of materials) value.dispose();
      for (const value of textures) value.dispose();
    },
  };
}
