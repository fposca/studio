import * as THREE from 'three';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { createCaminitoMaterials } from './CaminitoMaterials.js';
import { buildCaminitoNeighbourhood, buildBombonera, buildCaminitoStart } from './CaminitoDetails.js';

function ribbon(offset, width, height, tile = 2.85, segments = 640) {
  const positions = [], uv = [], colors = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const { position, tangent } = sampleTrack(i / segments);
    for (const side of [-1, 1]) {
      const lane = offset + side * width / 2;
      positions.push(position.x + tangent.z * lane, height, position.z - tangent.x * lane);
      uv.push(side < 0 ? 0 : width / tile, i / segments * TRACK_LENGTH / tile);
      const shade = .92 + .035 * Math.sin(i * .47) + .025 * Math.sin(i * .17 + side);
      colors.push(shade, shade, shade);
    }
    if (i < segments) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals(); return geometry;
}

export function createCaminitoTrackScenery(scene) {
  const root = new THREE.Group(); root.name = 'NeonKart / Caminito y La Bombonera'; scene.add(root);
  const geometries = new Set(), materials = new Set(), textures = new Set(), lights = [];
  const previous = { background: scene.background, environment: scene.environment, environmentIntensity: scene.environmentIntensity, fog: scene.fog };
  let alive = true;
  const geo = geometry => (geometries.add(geometry), geometry);
  const mat = material => (materials.add(material), material);
  const pending = [];
  function load(url) {
    let texture;
    pending.push(new Promise(resolve => {
      texture = new THREE.TextureLoader().load(url.href, t => { if (!alive) t.dispose(); resolve(); }, undefined, () => resolve());
    }));
    texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8; textures.add(texture); return texture;
  }
  function canvas(width, height, paint, srgb = true) {
    const element = document.createElement('canvas'); element.width = width; element.height = height;
    paint(element.getContext('2d'), width, height);
    const texture = new THREE.CanvasTexture(element);
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 4;
    textures.add(texture); return texture;
  }
  const m = createCaminitoMaterials({ load, mat, canvas });
  const sky = load(new URL('./assets/iguazuSky.webp', import.meta.url));
  sky.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = sky; scene.environment = sky; scene.environmentIntensity = .44;
  scene.fog = new THREE.Fog(0xc4d9df, 210, 410);
  const g = {
    box: geo(new THREE.BoxGeometry(1, 1, 1)), plane: geo(new THREE.PlaneGeometry(1, 1)),
    sphere: geo(new THREE.SphereGeometry(1, 10, 7)),
    cylinder: geo(new THREE.CylinderGeometry(1, 1, 1, 8)),
    cone: geo(new THREE.ConeGeometry(1, 1, 8)),
    pot: geo(new THREE.CylinderGeometry(1, .69, 1, 8)),
    ring: geo(new THREE.TorusGeometry(1, .065, 4, 12)),
    arch: geo(new THREE.TorusGeometry(1, .075, 4, 16, Math.PI)),
    foliage: geo(new THREE.IcosahedronGeometry(1, 1)),
    pennant: geo(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-.5,.5,0, 0,-.5,0, .5,.5,0], 3)).setAttribute('normal', new THREE.Float32BufferAttribute([0,0,1, 0,0,1, 0,0,1], 3))),
  };
  const batches = new Map(), detailBatches = [], pose = new THREE.Matrix4(), part = new THREE.Object3D(), combined = new THREE.Matrix4();
  let landmarkDetail = false;
  const beamFrom = new THREE.Vector3(), beamTo = new THREE.Vector3(), beamAxis = new THREE.Vector3(0, 1, 0);
  function begin(x, z, heading = 0) { pose.makeRotationY(heading); pose.setPosition(x, 0, z); }
  const paintedMetal = mat(m.walls[0].clone()); paintedMetal.color.setHex(0xffffff);
  // Small rails/slats share one shader; individual colours still remain intact.
  const ornament = mat(new THREE.MeshStandardMaterial({ roughness: .7, metalness: .24 }));
  function enqueue(geometry, material) {
    part.updateMatrix(); combined.multiplyMatrices(pose, part.matrix);
    // One tintable metal material replaces ten colour-only draw calls per cell.
    let tint = m.walls.includes(material) ? material.color : null;
    if (tint) material = paintedMetal;
    const dimensions = [Math.abs(part.scale.x), Math.abs(part.scale.y), Math.abs(part.scale.z)].sort((a, b) => a - b);
    const detail = !landmarkDetail && (dimensions[2] < 1.3 || (dimensions[2] < 4 && dimensions[1] < .28) || geometry === g.ring || geometry === g.arch);
    if (detail && !material.isMeshBasicMaterial) { tint = tint || material.color; material = ornament; }
    const cellX = Math.floor(combined.elements[12] / 64), cellZ = Math.floor(combined.elements[14] / 64);
    const key = `${geometry.uuid}/${material.uuid}/${cellX}/${cellZ}/${detail}`;
    if (!batches.has(key)) batches.set(key, { geometry, material, detail, cellX, cellZ, matrices: [], colors: [] });
    const batch = batches.get(key); batch.matrices.push(combined.clone());
    if (tint) batch.colors.push(tint.clone());
  }
  function put(geometry, material, x, y, z, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0) {
    part.position.set(x, y, z); part.rotation.set(rx, ry, rz); part.scale.set(w, h, d); enqueue(geometry, material);
  }
  const block = (material, x, y, z, w, h, d) => put(g.box, material, x, y, z, w, h, d);
  function beam(material, from, to, width) {
    beamFrom.fromArray(from); beamTo.fromArray(to);
    part.position.copy(beamFrom).add(beamTo).multiplyScalar(.5);
    beamTo.sub(beamFrom); const length = beamTo.length();
    part.quaternion.setFromUnitVectors(beamAxis, beamTo.normalize());
    part.scale.set(width, length, width); enqueue(g.box, material);
  }
  function solid(geometry, material, name) {
    geo(geometry); const mesh = new THREE.Mesh(geometry, material); mesh.name = name;
    mesh.receiveShadow = true; root.add(mesh); return mesh;
  }
  const groundMap = m.pavers.clone(); groundMap.repeat.set(220, 220); textures.add(groundMap);
  const groundMaterial = mat(new THREE.MeshStandardMaterial({ map: groundMap, color: 0xa99f8a, roughness: .96 }));
  const ground = solid(new THREE.PlaneGeometry(720, 720), groundMaterial, 'Suelo urbano de La Boca');
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.18;
  m.road.vertexColors = true;
  solid(ribbon(0, TRACK_WIDTH, -.04), m.road, 'Adoquines de granito / Caminito');
  for (const side of [-1, 1]) {
    solid(ribbon(side * (TRACK_WIDTH / 2 + 1.9), 3.9, .045, 2.6), m.pavement, 'Vereda de baldosas');
    solid(ribbon(side * (TRACK_WIDTH / 2 + .15), .32, .13), m.stone, 'Cordón de piedra');
    solid(ribbon(side * (TRACK_WIDTH / 2 + .17), .04, .145), side > 0 ? m.yellow : m.blue, 'Guía azul y oro');
  }
  // Individual curb joints break up the perfectly smooth edge of the old road.
  const curbCount = Math.floor(TRACK_LENGTH / 1.8);
  for (let i = 0; i < curbCount; i++) for (const side of [-1, 1]) {
    const sample = sampleTrack(i / curbCount, side * (TRACK_WIDTH / 2 + .17));
    begin(sample.position.x, sample.position.z, sample.heading);
    block(i % 8 === 0 ? (side > 0 ? m.yellow : m.blue) : m.stone, 0, .065, 0, .33, .15, TRACK_LENGTH / curbCount - .045);
  }
  const context = { begin, put, block, beam, g, m, canvas, mat, root };
  buildCaminitoNeighbourhood(context);
  landmarkDetail = true; buildBombonera(context); landmarkDetail = false;
  const lamps = buildCaminitoStart(context);

  for (const [key, batch] of batches) {
    const instance = new THREE.InstancedMesh(batch.geometry, batch.material, batch.matrices.length);
    instance.name = 'Caminito / detalle ' + key; instance.castShadow = !batch.detail; instance.receiveShadow = true;
    batch.matrices.forEach((matrix, i) => {
      instance.setMatrixAt(i, matrix); if (batch.colors.length) instance.setColorAt(i, batch.colors[i]);
    });
    instance.instanceMatrix.needsUpdate = true; instance.computeBoundingSphere(); root.add(instance);
    if (batch.detail) detailBatches.push({ mesh: instance, x: (batch.cellX + .5) * 64, z: (batch.cellZ + .5) * 64 });
  }
  batches.clear();
  const sun = new THREE.DirectionalLight(0xffebd1, 2.9); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.00022; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 220 });
  sun.shadow.camera.updateProjectionMatrix(); scene.add(sun, sun.target); lights.push(sun);
  const hemi = new THREE.HemisphereLight(0xddebf1, 0x78684e, .48); scene.add(hemi); lights.push(hemi);
  return {
    root, cameraSolids: [], colliders: [], buildings: [],
    ready: Promise.all(pending).then(() => { if (alive) groundMap.needsUpdate = true; }),
    update(time, racing, position, countdown = null) {
      for (const light of lamps) {
        const waiting = countdown !== null, lit = waiting ? light.userData.index < 4 - countdown : racing;
        light.material.color.setHex(lit ? (waiting ? 0xff5545 : 0x8affb5) : 0x263547);
      }
      if (position) {
        for (const batch of detailBatches) {
          const dx = Math.max(0, Math.abs(position.x - batch.x) - 32);
          const dz = Math.max(0, Math.abs(position.z - batch.z) - 32);
          // Hysteresis prevents tiny ornaments flickering at the distance boundary.
          const range = batch.mesh.visible ? 106 : 96;
          batch.mesh.visible = dx * dx + dz * dz < range * range;
        }
        sun.position.set(position.x - 63, 105, position.z - 35); sun.target.position.copy(position); sun.target.updateMatrixWorld();
      }
    },
    dispose() {
      alive = false; root.removeFromParent(); lights.forEach(l => l.removeFromParent()); sun.target.removeFromParent(); sun.shadow.dispose();
      root.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
      geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose()); textures.forEach(texture => texture.dispose());
      Object.assign(scene, previous);
    },
  };
}
