import * as THREE from 'three';
import { createStartGantry } from './StartGantry.js';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { createChapter16EnergyCore } from '../../src/game/chapter16EnergyCore.js';

const SKY = new URL('../../src/assets/environments/sky-space-nebula-v3.png', import.meta.url).href;
const STEEL = new URL('../../src/assets/environments/ship-forged-gunmetal-v1.png', import.meta.url).href;

function ribbon(offset, width, y, segments = 420) {
  const vertices = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const { position, tangent } = sampleTrack(i / segments);
    for (const side of [-1, 1]) {
      const lane = offset + side * width / 2;
      vertices.push(position.x + tangent.z * lane, y, position.z - tangent.x * lane);
      uvs.push(side < 0 ? 0 : width / 4, i / segments * TRACK_LENGTH / 5);
    }
    if (i < segments) { const a = 2 * i; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices); g.computeVertexNormals(); return g;
}

function wall(offset) {
  const vertices = [], indices = [], segments = 420;
  for (let i = 0; i <= segments; i++) {
    const { position, tangent } = sampleTrack(i / segments);
    for (const y of [-3.2, -.25]) vertices.push(position.x + tangent.z * offset, y, position.z - tangent.x * offset);
    if (i < segments) { const a = i * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices); g.computeVertexNormals(); return g;
}

export function createSpaceTrackScenery(scene) {
  const root = new THREE.Group(); root.name = 'NeonKart / circuito orbital'; scene.add(root);
  const materials = new Set(), geometries = new Set(), textures = new Set(), lights = [];
  const mat = m => (materials.add(m), m), geo = g => (geometries.add(g), g);
  const metal = mat(new THREE.MeshStandardMaterial({ color: 0xaab9d0, metalness: .72, roughness: .46, side: THREE.DoubleSide }));
  const deck = mat(new THREE.MeshStandardMaterial({ color: 0x7d899a, metalness: .68, roughness: .64, side: THREE.DoubleSide }));
  const dark = mat(new THREE.MeshStandardMaterial({ color: 0x172234, metalness: .82, roughness: .38, side: THREE.DoubleSide }));
  const bolt = mat(new THREE.MeshStandardMaterial({ color: 0xc6a57a, metalness: .75, roughness: .35 }));
  const cyan = mat(new THREE.MeshBasicMaterial({ color: 0x80f7ff, toneMapped: false, side: THREE.DoubleSide }));
  const violet = mat(new THREE.MeshBasicMaterial({ color: 0xc259ff, toneMapped: false, side: THREE.DoubleSide }));
  const blue = mat(new THREE.MeshBasicMaterial({ color: 0x557fb9, toneMapped: false, side: THREE.DoubleSide }));
  function mesh(g, m, name, parent = root) { const o = new THREE.Mesh(geo(g), m); o.name = name; o.receiveShadow = true; parent.add(o); return o; }
  function instances(g, m, count, name) { const o = new THREE.InstancedMesh(geo(g), m, count); o.name = name; o.frustumCulled = false; o.receiveShadow = true; root.add(o); return o; }
  const dummy = new THREE.Object3D();

  // A continuous navigable ribbon; all decoration sits on or beyond the physical guardrails.
  mesh(ribbon(0, TRACK_WIDTH + 3.2, -.45), dark, 'Estructura inferior de la plataforma');
  mesh(ribbon(0, TRACK_WIDTH, -.09), deck, 'Placas de acero de la pista');
  for (const side of [-1, 1]) {
    mesh(wall(side * (TRACK_WIDTH / 2 + 1.3)), dark, 'Costilla lateral de la pista');
    mesh(ribbon(side * (TRACK_WIDTH / 2 + .25), .22, .055), cyan, 'Guia LED cian');
    mesh(ribbon(side * (TRACK_WIDTH / 2 + .77), .12, .04), violet, 'Guia LED violeta');
    mesh(ribbon(side * (TRACK_WIDTH / 2 + 1.25), .42, -.1), metal, 'Remate de titanio');
  }
  const count = Math.floor(TRACK_LENGTH / 4.2);
  const slabs = instances(new THREE.BoxGeometry(TRACK_WIDTH - 2, .06, .08), dark, count, 'Juntas de dilatacion del piso');
  const lanes = instances(new THREE.BoxGeometry(.15, .025, 1.55), cyan, count, 'Marcadores de navegacion');
  const barrier = instances(new THREE.BoxGeometry(.46, .64, 3.8), metal, count * 2, 'Barreras blindadas');
  const trim = instances(new THREE.BoxGeometry(.12, .12, 3.35), violet, count * 2, 'Filamentos luminosos de barrera');
  const studs = instances(new THREE.CylinderGeometry(.075, .075, .04, 6), bolt, count * 4, 'Fijaciones del piso');
  for (let i = 0; i < count; i++) {
    const t = i / count, center = sampleTrack(t);
    dummy.position.set(center.position.x, -.045, center.position.z); dummy.rotation.set(0, center.heading, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); slabs.setMatrixAt(i, dummy.matrix);
    dummy.position.y = -.015; lanes.setMatrixAt(i, dummy.matrix);
    for (const side of [-1, 1]) {
      const edge = sampleTrack(t, side * (TRACK_WIDTH / 2 + .98)), id = i * 2 + (side > 0 ? 1 : 0);
      dummy.position.set(edge.position.x, .26, edge.position.z); dummy.rotation.set(0, edge.heading, 0); dummy.updateMatrix(); barrier.setMatrixAt(id, dummy.matrix);
      dummy.position.y = .61; trim.setMatrixAt(id, dummy.matrix);
      for (let j = 0; j < 2; j++) {
        const stud = sampleTrack(t, side * (TRACK_WIDTH / 2 - .9 - j * .55));
        dummy.position.set(stud.position.x, -.025, stud.position.z); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); studs.setMatrixAt(i * 4 + (side > 0 ? 2 : 0) + j, dummy.matrix);
      }
    }
  }
  for (const batch of [slabs, lanes, barrier, trim, studs]) batch.instanceMatrix.needsUpdate = true;

  const pillarBody = instances(new THREE.BoxGeometry(2.4, 19, 2.4), metal, 28, 'Columnas de la estacion orbital');
  const pillarCore = instances(new THREE.BoxGeometry(.28, 14, .08), cyan, 28, 'Reactores LED de columnas');
  const cap = instances(new THREE.BoxGeometry(3.4, .5, 3.4), dark, 28, 'Coronas mecanizadas de columnas');
  for (let i = 0; i < 28; i++) {
    const side = i % 2 ? 1 : -1, p = sampleTrack((i + .5) / 28, side * (TRACK_WIDTH / 2 + 6.5));
    dummy.position.set(p.position.x, 7.4, p.position.z); dummy.rotation.set(0, p.heading, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); pillarBody.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 7.5; dummy.position.z += .01; dummy.updateMatrix(); pillarCore.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 17; dummy.position.z -= .01; dummy.updateMatrix(); cap.setMatrixAt(i, dummy.matrix);
  }
  for (const batch of [pillarBody, pillarCore, cap]) batch.instanceMatrix.needsUpdate = true;

  const shards = instances(new THREE.IcosahedronGeometry(1, 0), metal, 88, 'Fragmentos orbitales facetados');
  const shardRims = instances(new THREE.IcosahedronGeometry(1.015, 0), blue, 40, 'Nucleos de fragmentos orbitales');
  for (let i = 0; i < shards.count; i++) {
    const p = sampleTrack((i * .6180339887) % 1, (i % 2 ? 1 : -1) * (TRACK_WIDTH / 2 + 16 + i % 17));
    dummy.position.set(p.position.x, 6 + i % 13, p.position.z); dummy.rotation.set(i * .37, i * .71, i * .19);
    dummy.scale.set(1.2 + i % 4, 2.8 + i % 7, .5 + i % 3); dummy.updateMatrix(); shards.setMatrixAt(i, dummy.matrix);
    if (i < shardRims.count) { dummy.scale.multiplyScalar(.35); dummy.updateMatrix(); shardRims.setMatrixAt(i, dummy.matrix); }
  }
  shards.instanceMatrix.needsUpdate = true; shardRims.instanceMatrix.needsUpdate = true;

  // The forbidden frequency is an orbital landmark inside the loop, inherited from chapter 16's visual language.
  const core = new THREE.Group(); core.name = 'Nucleo de la ultima frecuencia'; const landmark = sampleTrack(.27).position; core.position.set(landmark.x, 58, landmark.z); root.add(core);
  const coreVisual = new THREE.Group(); coreVisual.scale.setScalar(9); core.add(coreVisual);
  const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial()); coreVisual.add(coreMesh);
  const energy = createChapter16EnergyCore(coreMesh, coreVisual, { silver: metal }, false);
  energy.applyQuality('medium');
  const orbitA = mesh(new THREE.TorusGeometry(37, .5, 8, 96), metal, 'Anillo exterior', core);
  const orbitB = mesh(new THREE.TorusGeometry(30, .24, 6, 96), violet, 'Anillo interior', core);
  const orbitC = mesh(new THREE.TorusGeometry(42, .16, 6, 96), cyan, 'Resonancia cian', core);
  orbitA.rotation.y = .28; orbitB.rotation.y = -.75; orbitC.rotation.x = .42;
  const coreLight = new THREE.PointLight(0xbd63ff, 260, 110, 2); core.add(coreLight); lights.push(coreLight);

  const gantry = createStartGantry(root, { space: true });
  const sun = new THREE.DirectionalLight(0xbdd5ff, 2.1); sun.position.set(-35, 65, 25); scene.add(sun, sun.target); lights.push(sun);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35, near: 1, far: 140 }); sun.shadow.camera.updateProjectionMatrix();
  const hemisphere = new THREE.HemisphereLight(0xc6d8ff, 0x242344, 1.25); scene.add(hemisphere); lights.push(hemisphere);
  const followLight = new THREE.PointLight(0x8fefff, 85, 42, 2); root.add(followLight); lights.push(followLight);
  const previous = { background: scene.background, environment: scene.environment, fog: scene.fog, backgroundIntensity: scene.backgroundIntensity, environmentIntensity: scene.environmentIntensity };
  scene.background = new THREE.Color(0x090f24); scene.fog = new THREE.FogExp2(0x16112d, .0013); scene.backgroundIntensity = .52; scene.environmentIntensity = .5;
  let alive = true;
  const loader = new THREE.TextureLoader();
  const load = async (url, callback) => { try { const t = await loader.loadAsync(url); if (!alive) { t.dispose(); return; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; textures.add(t); callback(t); } catch (error) { console.warn('NeonKart: textura espacial', error); } };
  const ready = Promise.all([
    load(SKY, t => { t.mapping = THREE.EquirectangularReflectionMapping; scene.background = t; scene.environment = t; }),
    load(STEEL, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; deck.map = t; deck.bumpMap = t; deck.bumpScale = .11; deck.needsUpdate = true; metal.map = t; metal.bumpMap = t; metal.bumpScale = .07; metal.needsUpdate = true; }),
  ]);
  return { root, cameraSolids: gantry.solids, colliders: [], buildings: [], ready,
    update(time, racing, position, countdown = null) {
      gantry.update(time, racing, countdown);
      core.rotation.y = time * .08; orbitB.rotation.z = time * .15; orbitC.rotation.y = .42 + time * .11;
      energy.update(time, { bossIntroduced: true, bossHealth: 8, anomalyAwake: false, finalInput: [] }, Math.min(.05, Math.max(0, time - (this.lastCoreTime ?? time))));
      this.lastCoreTime = time;
      if (position) { followLight.position.set(position.x, 5, position.z); const x = Math.round(position.x * 8) / 8, z = Math.round(position.z * 8) / 8; sun.position.set(x - 35, 65, z + 25); sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld(); }
    },
    dispose() { alive = false; root.removeFromParent(); for (const light of lights) light.removeFromParent(); sun.target.removeFromParent(); sun.shadow.dispose();
      Object.assign(scene, previous); root.traverse(o => { if (o.geometry) geometries.add(o.geometry); if (o.material) for (const m of [].concat(o.material)) materials.add(m); });
      for (const m of materials) { for (const value of Object.values(m)) if (value?.isTexture) textures.add(value); m.dispose(); }
      for (const g of geometries) g.dispose(); for (const t of textures) t.dispose();
    },
  };
}
