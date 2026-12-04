import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crossedFoliageGeometry } from './SevenLakesDetails.js';
import { winterDust } from './SevenLakesWinter.js';

const fract = n => n - Math.floor(n);
function noise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const hash = (a, b) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix, iz), hash(ix + 1, iz), u), THREE.MathUtils.lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v);
}
function fbm(x, z) { return noise(x, z) * .57 + noise(x * 2.13 + 8, z * 2.13) * .28 + noise(x * 4.47, z * 4.47 + 4) * .15; }

export function patagoniaTerrainHeight(x, z) {
  const r = Math.hypot(x, z), f = THREE.MathUtils.clamp((r - 340) / 400, 0, 1);
  if (!f) return -2.02;
  const a = Math.atan2(z, x), nx = Math.cos(a), nz = Math.sin(a);
  const skyline = 155 + fbm(nx * 3.1 + 21, nz * 3.1 - 9) * 190;
  const crest = .59 + (noise(nx * 4 + 5, nz * 4 + 8) - .5) * .19;
  const profile = Math.exp(-(((f - crest) / .235) ** 2)) * THREE.MathUtils.smoothstep(f, 0, .22);
  const erosion = (1 - Math.abs(noise(nx * 24 + f * 3, nz * 24 + f * 3) * 2 - 1));
  const crags = (fbm(x * .043, z * .043) - .5) * 26;
  const foothills = 25 * Math.exp(-(((f - .17) / .15) ** 2)) * fbm(x * .018, z * .018);
  return -2.02 + skyline * profile - erosion * 35 * profile + crags * Math.min(1, f * 5) + foothills;
}

export function patagoniaRelief(columns = 448, rows = 72) {
  const positions = [], uv = [], indices = [];
  for (let row = 0; row <= rows; row++) for (let col = 0; col <= columns; col++) {
    const a = col / columns * Math.PI * 2, r = 340 + row / rows * 400;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, y = patagoniaTerrainHeight(x, z);
    positions.push(x, y, z); uv.push(a * 550 / 25, y / 25);
    if (row < rows && col < columns) { const k = row * (columns + 1) + col; indices.push(k, k + 1, k + columns + 1, k + 1, k + columns + 2, k + columns + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(indices); g.computeVertexNormals();
  // Close the shading seam as well as the vertices of the circular mountain range.
  const normals = g.getAttribute('normal');
  for (let row = 0; row <= rows; row++) {
    const a = row * (columns + 1), b = a + columns;
    const n = new THREE.Vector3().fromBufferAttribute(normals, a).add(new THREE.Vector3().fromBufferAttribute(normals, b)).normalize();
    normals.setXYZ(a, n.x, n.y, n.z); normals.setXYZ(b, n.x, n.y, n.z);
  }
  return g;
}

export function patagoniaCliffMaterial(rockMap) {
  const material = new THREE.MeshStandardMaterial({ roughness: .95, bumpMap: rockMap, bumpScale: .3, side: THREE.DoubleSide });
  material.name = 'Andes / granito estratificado y nieve por pendiente';
  material.onBeforeCompile = shader => {
    shader.uniforms.patagoniaRock = { value: rockMap };
    shader.vertexShader = 'varying vec3 vTerrainPosition; varying vec3 vTerrainNormal;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      vTerrainPosition = (modelMatrix * vec4(transformed, 1.)).xyz;
      vTerrainNormal = normalize(mat3(modelMatrix) * objectNormal);
      #include <project_vertex>`);
    shader.fragmentShader = `varying vec3 vTerrainPosition; varying vec3 vTerrainNormal; uniform sampler2D patagoniaRock;
      float terrainHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float terrainNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(terrainHash(i),terrainHash(i+vec2(1,0)),f.x),mix(terrainHash(i+vec2(0,1)),terrainHash(i+1.),f.x),f.y);}
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec3 p = vTerrainPosition, normalTerrain = normalize(vTerrainNormal);
      vec3 weight = pow(abs(normalTerrain), vec3(4.)); weight /= max(.001, weight.x + weight.y + weight.z);
      vec3 cliff = texture2D(patagoniaRock, p.zy * .018).rgb * weight.x
        + texture2D(patagoniaRock, p.xz * .018).rgb * weight.y
        + texture2D(patagoniaRock, p.xy * .018).rgb * weight.z;
      float grain = terrainNoise(p.xz * .22), patches = terrainNoise(p.xz * .038);
      float woodland = (1. - smoothstep(35., 105., p.y)) * smoothstep(.25, .67, normalTerrain.y);
      vec3 forest = mix(vec3(.19,.27,.3),vec3(.39,.48,.53),patches) * (.85 + grain * .3);
      vec3 granite = cliff * mix(vec3(1.10,1.13,1.16),vec3(.91,.91,.84),patches);
      granite *= .76 + .24 * terrainNoise(vec2(p.x * .015 + p.z * .022, p.y * .045));
      float snowline = 3. + patches * 17. + terrainNoise(p.xz * .11) * 8.;
      float snow = smoothstep(snowline, snowline + 15., p.y) * smoothstep(.12, .57, normalTerrain.y);
      vec3 snowColor = mix(vec3(.59,.69,.75),vec3(.9,.94,.95),grain * .35 + .65);
      diffuseColor.rgb = mix(mix(granite, forest, woodland), snowColor, snow);
    `);
  };
  material.customProgramCacheKey = () => 'patagonia-cliffs-winter-snow-v4'; return material;
}

function treePrototype(broad, seed) {
  let state = seed; const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  const wood = [], leaves = [], cylinder = new THREE.CylinderGeometry(.6, 1, 1, 6, 1, true), card = new THREE.PlaneGeometry(1, 1, 2, 1);
  const cp = card.getAttribute('position'); for (let i = 0; i < cp.count; i++) cp.setZ(i, (1 - Math.abs(cp.getX(i)) * 2) * .09); card.computeVertexNormals();
  const up = new THREE.Vector3(0, 1, 0), transform = new THREE.Object3D();
  function branch(a, b, radius) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), delta = to.clone().sub(from);
    transform.position.copy(from).add(to).multiplyScalar(.5); transform.quaternion.setFromUnitVectors(up, delta.clone().normalize()); transform.scale.set(radius, delta.length(), radius); transform.updateMatrix();
    wood.push(cylinder.clone().applyMatrix4(transform.matrix));
  }
  function spray(x, y, z, width, height, yaw, pitch, roll = 0) {
    transform.position.set(x, y, z); transform.rotation.set(pitch, yaw, roll); transform.scale.set(width, height, width); transform.updateMatrix();
    leaves.push(card.clone().applyMatrix4(transform.matrix));
  }
  const bend = (random() - .5) * .055;
  const trunk = [[0,0,0],[bend * .3,.22,.008],[bend,.48,-.012],[bend * .6,.76,.009],[bend * .4,1,0]];
  for (let i = 0; i < (broad ? 3 : 4); i++) branch(trunk[i], trunk[i+1], .024 * (1 - i * .2));
  for (let i = 0; i < 5; i++) { const a = i * 1.257; branch([Math.cos(a) * .065,0,Math.sin(a) * .065], [bend * .1,.07,0], .014); }
  if (broad) {
    for (let b = 0; b < 8; b++) {
      const a = b * 2.399 + random() * .4, extent = .24 + random() * .13;
      const fork = [Math.cos(a) * extent * .55, .48 + random() * .15, Math.sin(a) * extent * .55];
      const tip = [Math.cos(a) * extent, .69 + random() * .21, Math.sin(a) * extent];
      branch(trunk[1 + b % 2], fork, .012); branch(fork, tip, .007);
      for (let j = 0; j < 3; j++) { const aa = a + (j - 1) * .6; branch(fork, [Math.cos(aa) * extent, tip[1] + .03, Math.sin(aa) * extent], .0035); }
      for (let j = 0; j < 10; j++) {
        const aa = random() * Math.PI * 2, radius = Math.sqrt(random()) * .13;
        spray(tip[0] + Math.cos(aa) * radius, tip[1] + (random() - .5) * .19, tip[2] + Math.sin(aa) * radius, .24 + random() * .09, .17 + random() * .08, random() * 6.28, (random() - .5) * 2.3, random() * 6.28);
      }
    }
  } else {
    for (let tier = 0; tier < 11; tier++) {
      const y = .23 + tier * .064, extent = Math.pow(1 - y, .82) * (seed % 2 ? .34 : .27);
      for (let b = 0; b < 4; b++) {
        const a = b * Math.PI / 2 + tier * 2.399 + random() * .45, radius = extent * (.7 + random() * .4);
        const tip = [Math.cos(a) * radius + bend, y - .035 + random() * .035, Math.sin(a) * radius];
        branch([bend * .7,y + .025,0], tip, .0055 * (1.15 - y));
        const width = radius * 1.2 + .06;
        for (let j = 0; j < 2; j++) spray(tip[0] * .83, tip[1] + j * .017, tip[2] * .83, width, width * .72, -a, .55 + j * .85, (random() - .5) * .45);
      }
    }
    for (let i = 0; i < 3; i++) spray(bend * .4, .95, 0, .1, .15, i * 2.09, .2);
  }
  const bark = mergeGeometries(wood), foliage = mergeGeometries(leaves);
  [...wood, ...leaves, cylinder, card].forEach(g => g.dispose());
  return { bark, foliage };
}

export function createPatagoniaForest(parent, sites, maps) {
  const root = new THREE.Group(); root.name = 'Siete Lagos / bosque con ramas y copas en 3D'; parent.add(root);
  const time = { value: 0 }, meshes = [], cells = [], geometries = new Set(), materials = new Set();
  const bark = new THREE.MeshStandardMaterial({ map: maps.bark, bumpMap: maps.bark, bumpScale: .045, color: 0xaaaeb2, roughness: .98 }); winterDust(bark, .3); materials.add(bark);
  function wind(material) {
    material.onBeforeCompile = shader => {
      shader.uniforms.forestTime = time; shader.vertexShader = 'uniform float forestTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float phase = instanceMatrix[3].x * .43 + instanceMatrix[3].z * .31;
          float bend = pow(max(0., position.y), 2.);
          transformed.x += sin(forestTime * .8 + phase) * .008 * bend;
          transformed.z += cos(forestTime * .59 + phase) * .005 * bend;
        #endif`);
    }; material.customProgramCacheKey = () => 'patagonia-forest-wind-v3'; return material;
  }
  function leafMaterial(map) {
    const material = wind(new THREE.MeshStandardMaterial({ map, color: 0xffffff, roughness: .91, alphaTest: .36, alphaToCoverage: true, side: THREE.DoubleSide, emissive: 0x8295a4, emissiveMap: map, emissiveIntensity: .08 }));
    winterDust(material, 1.3);
    const depth = wind(new THREE.MeshDepthMaterial({ map, alphaTest: .36, side: THREE.DoubleSide, depthPacking: THREE.RGBADepthPacking })); materials.add(material); materials.add(depth); return { material, depth };
  }
  const needles = leafMaterial(maps.spray), broad = leafMaterial(maps.leaves), distantPine = leafMaterial(maps.farNeedles);
  const prototypes = [treePrototype(false, 731), treePrototype(false, 492), treePrototype(true, 915)];
  const farTrunk = new THREE.CylinderGeometry(.007, .023, .72, 5, 1, true); farTrunk.translate(0,.36,0);
  const farConifer = crossedFoliageGeometry(); farConifer.scale(.6,1,.6);
  const farBroad = crossedFoliageGeometry(); farBroad.scale(.78,.63,.78); farBroad.translate(0,.38,0);
  for (const p of prototypes) { geometries.add(p.bark); geometries.add(p.foliage); } [farTrunk,farConifer,farBroad].forEach(g => geometries.add(g));
  const groups = new Map(), dummy = new THREE.Object3D();
  for (const site of sites) {
    const [x,z,height,variant] = site, key = `${Math.floor(x/64)},${Math.floor(z/64)}`;
    if (!groups.has(key)) groups.set(key, []); groups.get(key).push(site);
  }
  function batch(g, material, instances, holder, depth = null) {
    if (!instances.length) return;
    const mesh = new THREE.InstancedMesh(g, material, instances.length); mesh.name = 'Bosque / árboles agrupados por sector'; mesh.castShadow = mesh.receiveShadow = true;
    if (depth) mesh.customDepthMaterial = depth;
    instances.forEach(([x,z,height,variant],i) => {
      dummy.position.set(x, patagoniaTerrainHeight(x,z) + .02, z); dummy.rotation.set(0, variant * 61, 0); dummy.scale.setScalar(height); dummy.updateMatrix(); mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,new THREE.Color().setRGB(.8 + variant * .2,.89 + variant * .11,.77 + variant * .17));
    }); mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 1; holder.add(mesh); meshes.push(mesh);
  }
  for (const [key, group] of groups) {
    const near = new THREE.Group(), far = new THREE.Group(); root.add(near, far);
    const [cx,cz] = key.split(',').map(Number); cells.push({ near, far, x:cx*64+32, z:cz*64+32 });
    for (let variant = 0; variant < 3; variant++) {
      const instances = group.filter(s => (s[3] > .74 ? 2 : s[3] > .37 ? 1 : 0) === variant);
      const p = prototypes[variant], leaf = variant === 2 ? broad : needles, distant = variant === 2 ? broad : distantPine;
      batch(p.bark,bark,instances,near); batch(p.foliage,leaf.material,instances,near,leaf.depth);
      batch(farTrunk,bark,instances,far); batch(variant===2?farBroad:farConifer,distant.material,instances,far,distant.depth);
    }
  }
  // Distant hillside forest uses bounded batches without extra branch geometry or shadows.
  const hillBatches = Array.from({length:20},() => []);
  for (let i = 0; i < 1800; i++) {
    const a = i * 2.399963, radius = 355 + noise(i * .37, 93) * 137;
    const x = Math.cos(a) * radius, z = Math.sin(a) * radius, y = patagoniaTerrainHeight(x,z);
    if (y > 83 || y < -1) continue;
    const angle = (Math.atan2(z,x) + Math.PI) / (Math.PI * 2);
    hillBatches[Math.min(19,Math.floor(angle * 20))].push([x,z,8 + noise(i,19) * 11,noise(i,73)]);
  }
  for (const sites of hillBatches) {
    if (!sites.length) continue;
    const holder = new THREE.Group(); holder.name = 'Bosque andino en las laderas'; root.add(holder);
    batch(farConifer,distantPine.material,sites,holder,distantPine.depth);
    holder.children[0].castShadow = false;
  }
  let distance = 115, previousUpdate = -1; const last = new THREE.Vector3();
  function update(t, position, force = false) {
    time.value = t; if (!position) return; const moved = last.distanceToSquared(position) > 256; last.copy(position);
    if (!force && !moved && t - previousUpdate < .22 && t >= previousUpdate) return; previousUpdate = t;
    for (const cell of cells) { const detailed = (cell.x-position.x)**2 + (cell.z-position.z)**2 < distance**2; cell.near.visible = detailed; cell.far.visible = !detailed; }
  }
  update(0,new THREE.Vector3(-185,0,20),true);
  return { root, update, setFarNeedles(texture) {
      distantPine.material.map = texture; distantPine.material.emissiveMap = texture; distantPine.material.needsUpdate = true;
      distantPine.depth.map = texture; distantPine.depth.needsUpdate = true;
    }, setQuality(tier) { distance = tier === 'low' ? 64 : tier === 'medium' ? 88 : tier === 'ultra' ? 145 : 115; update(time.value,last,true); },
    dispose() { meshes.forEach(m => m.dispose()); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); root.removeFromParent(); } };
}
