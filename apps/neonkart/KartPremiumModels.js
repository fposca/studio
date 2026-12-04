import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Batch decorative parts by material: detailed silhouettes with few draw calls.
function builder(keep) {
  const batches = new Map(), transform = new THREE.Object3D();
  const part = (geometry, material, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) => {
    transform.position.fromArray(position); transform.rotation.set(...rotation); transform.scale.fromArray(scale); transform.updateMatrix();
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (g !== geometry) geometry.dispose();
    g.applyMatrix4(transform.matrix);
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(g);
  };
  const box = (size, m, p, r, bevel = .018) => part(new RoundedBoxGeometry(...size, 1, bevel), m, p, r);
  const tube = (radius, length, m, p, r = [Math.PI / 2, 0, 0]) => part(new THREE.CylinderGeometry(radius, radius, length, 16), m, p, r);
  const ring = (radius, thickness, m, p, r) => part(new THREE.TorusGeometry(radius, thickness, 6, 32), m, p, r);
  const finish = name => {
    const root = new THREE.Group(); root.name = name;
    for (const [material, pieces] of batches) {
      const geometry = keep(mergeGeometries(pieces)); pieces.forEach(g => g.dispose());
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = !material.transparent && !material.isMeshBasicMaterial;
      mesh.receiveShadow = mesh.castShadow; root.add(mesh);
    }
    return root;
  };
  return { part, box, tube, ring, finish };
}

function materials(keep) {
  const metal = (color, roughness = .3, metalness = .72) => keep(new THREE.MeshStandardMaterial({ color, metalness, roughness }));
  return {
    dark: metal(0x101c2b, .4, .55), steel: metal(0x91acba, .25), silver: metal(0xd4e5e9, .23, .8),
    cyan: keep(new THREE.MeshBasicMaterial({ color: 0x68f6ec, toneMapped: false })),
    blue: metal(0x16607b, .3), gold: metal(0xd6a64c, .28),
  };
}

export function createNeonSpoiler(keep) {
  const b = builder(keep), m = materials(keep);
  const pixels = new Uint8Array(64 * 64 * 4);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
    const weave = ((x >> 3) + (y >> 3)) % 2;
    const stripe = weave ? x % 8 : y % 8;
    const shade = 45 + Math.sin(stripe / 7 * Math.PI) * 38 + ((x + y) % 3) * 4;
    const i = (y * 64 + x) * 4;
    pixels[i] = shade; pixels[i + 1] = shade + 6; pixels[i + 2] = shade + 10; pixels[i + 3] = 255;
  }
  const carbon = keep(new THREE.DataTexture(pixels, 64, 64)); carbon.colorSpace = THREE.SRGBColorSpace;
  carbon.wrapS = carbon.wrapT = THREE.RepeatWrapping; carbon.repeat.set(4, 1.5);
  carbon.magFilter = THREE.LinearFilter; carbon.minFilter = THREE.LinearMipmapLinearFilter; carbon.generateMipmaps = true; carbon.needsUpdate = true;
  const shell = keep(new THREE.MeshPhysicalMaterial({ map: carbon, color: 0xa8bdc5, roughness: .32, metalness: .4, clearcoat: .75, clearcoatRoughness: .28 }));
  b.box([2.75, .12, .58], shell, [0, 1.66, 1.45], [-.1, 0, 0], .045);
  b.box([2.63, .035, .055], m.silver, [0, 1.69, 1.17]);
  b.box([2.66, .04, .05], m.dark, [0, 1.66, 1.74]);
  for (let i = 0; i < 24; i++) b.box([.083, .027, .035], m.cyan, [-1.25 + i * .109, 1.66, 1.775], undefined, .006);
  for (const side of [-1, 1]) {
    b.box([.085, .39, .72], shell, [side * 1.36, 1.7, 1.44], [0, 0, side * -.12], .028);
    b.box([.025, .23, .035], m.cyan, [side * 1.4, 1.74, 1.78], [0, 0, side * -.12], .006);
    b.box([.11, .66, .17], m.steel, [side * .85, 1.28, 1.45], [-.22, 0, 0]);
    b.box([.34, .055, .39], shell, [side * .85, .96, 1.5]);
    for (const z of [1.38, 1.62]) b.tube(.034, .026, m.silver, [side * .85, .998, z], [0, 0, 0]);
    b.box([.025, .38, .08], m.cyan, [side * .915, 1.28, 1.45], [-.22, 0, 0], .005);
  }
  return b.finish('Aleron / carbono, soportes mecanizados y LED segmentado');
}

export function createHoloCrown(keep, time) {
  const b = builder(keep), m = materials(keep);
  const hologram = keep(new THREE.ShaderMaterial({
    uniforms: { time }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec3 local; void main(){ local=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float time; varying vec3 local; void main(){ float scan=.6+.4*sin(local.y*130.-time*3.); float sweep=pow(.5+.5*sin(local.y*7.-time),12.); gl_FragColor=vec4(mix(vec3(.08,.65,.85),vec3(.68,1.,.88),sweep),.12+scan*.16+sweep*.32); }',
  }));
  b.ring(.53, .035, m.gold, [0, 0, 0], [Math.PI / 2, 0, 0]);
  b.ring(.52, .012, m.cyan, [0, .075, 0], [Math.PI / 2, 0, 0]);
  b.part(new THREE.CylinderGeometry(.52, .52, .12, 42, 1, true), hologram, [0, .06, 0]);
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7, x = Math.sin(a) * .51, z = Math.cos(a) * .51;
    const shape = new THREE.Shape(); shape.moveTo(-.19, .08); shape.lineTo(0, i % 2 ? .54 : .65); shape.lineTo(.19, .08); shape.closePath();
    b.part(new THREE.ExtrudeGeometry(shape, { depth: .018, bevelEnabled: false, curveSegments: 1 }), hologram, [x, 0, z], [0, a, 0]);
    for (const side of [-1, 1]) {
      const height = i % 2 ? .46 : .57;
      b.box([.018, Math.hypot(.19, height), .025], m.gold,
        [Math.sin(a) * .52 + side * .095 * Math.cos(a), .08 + height / 2, Math.cos(a) * .52 - side * .095 * Math.sin(a)], [0, a, side * Math.atan(.19 / height)], .004);
    }
    b.part(new THREE.OctahedronGeometry(.064), m.cyan, [x, i % 2 ? .54 : .65, z], [0, a, 0], [.8, 1.35, .8]);
  }
  b.ring(.68, .009, m.cyan, [0, -.19, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 21; i++) {
    const a = i * Math.PI * 2 / 21;
    b.box([.035, .008, .08], m.gold, [Math.sin(a) * .68, -.19, Math.cos(a) * .68], [0, a, 0], .002);
  }
  return b.finish('Corona / oro, cristales y proyeccion holografica');
}

export function createAbyssWeapon(type, keep) {
  const b = builder(keep), m = materials(keep), harpoon = type === 'harpoon';
  b.box([.19, .16, .42], m.dark, [0, .08, -.1], undefined, .025);
  b.box([.155, .045, .4], m.steel, [0, .178, -.11]);
  b.box([.115, .24, .13], m.dark, [0, -.13, .025], [-.2, 0, 0]);
  for (let i = 0; i < 6; i++) b.box([.12, .009, .14], m.steel, [0, -.06 - i * .027, .03 + i * .005], undefined, .003);
  b.ring(.063, .008, m.steel, [0, -.065, -.09], [0, Math.PI / 2, 0]);
  if (harpoon) {
    // Twin open rails, wound cable spool and a visible barbed spear.
    for (const side of [-1, 1]) {
      b.box([.045, .085, .68], m.blue, [side * .09, .105, -.45]);
      b.box([.012, .017, .55], m.cyan, [side * .115, .145, -.46], undefined, .004);
    }
    b.tube(.028, .94, m.silver, [0, .12, -.49]);
    b.part(new THREE.ConeGeometry(.07, .21, 4), m.silver, [0, .12, -1.06], [-Math.PI / 2, 0, 0]);
    for (const side of [-1, 1]) b.box([.022, .018, .17], m.steel, [side * .049, .12, -.995], [0, side * -.48, 0], .003);
    b.tube(.09, .11, m.dark, [.15, .025, -.12], [0, 0, Math.PI / 2]);
    for (const x of [.1, .12, .14, .16, .18, .2]) b.ring(.073, .008, m.steel, [x, .025, -.12], [0, Math.PI / 2, 0]);
    b.box([.07, .035, .16], m.dark, [0, .23, -.16]);
    b.box([.042, .018, .045], m.cyan, [0, .25, -.2]);
  } else {
    // Pressure cell, protective cage and concentric nozzle.
    const glass = keep(new THREE.MeshPhysicalMaterial({ color: 0x5ccde0, transparent: true, opacity: .28, depthWrite: false, metalness: .12, roughness: .17, clearcoat: .6 }));
    b.tube(.094, .42, glass, [0, .11, -.4]);
    b.tube(.07, .35, m.cyan, [0, .11, -.4]);
    for (const z of [-.22, -.4, -.58]) b.ring(.104, .017, m.steel, [0, .11, z]);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      b.box([.022, .022, .39], m.dark, [Math.sin(a) * .105, .11 + Math.cos(a) * .105, -.4]);
    }
    b.tube(.131, .12, m.steel, [0, .11, -.66]);
    b.tube(.107, .125, m.dark, [0, .11, -.669]);
    b.ring(.087, .014, m.cyan, [0, .11, -.738]);
    b.tube(.055, .31, m.steel, [-.13, .04, -.24]);
    b.box([.032, .025, .19], m.cyan, [-.175, .055, -.24]);
    b.box([.1, .06, .11], m.dark, [0, .25, -.18]);
    b.box([.07, .008, .07], m.cyan, [0, .282, -.18]);
  }
  for (const x of [-.102, .102]) for (const z of [-.23, .04]) b.tube(.013, .012, m.silver, [x, .085, z], [0, 0, Math.PI / 2]);
  const root = b.finish(harpoon ? 'Arpon abisal / rieles y carrete' : 'Canon de marea / camara presurizada');
  root.userData.energy = m.cyan; return root;
}

export function createHarpoonProjectile(keep) {
  const b = builder(keep), m = materials(keep);
  b.tube(.046, 1.7, m.steel, [0, 0, 0]);
  b.tube(.026, 1.12, m.silver, [0, 0, -.42]);
  b.part(new THREE.ConeGeometry(.15, .46, 4), m.silver, [0, 0, -1.04], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    b.box([.026, .12, .35], m.steel, [Math.sin(a) * .11, Math.cos(a) * .11, -.87], [0, 0, -a], .005);
    b.box([.025, .18, .29], m.blue, [Math.sin(a) * .07, Math.cos(a) * .07, .66], [0, 0, -a], .005);
  }
  for (const z of [.4, .52, .78]) b.ring(.065, .015, m.cyan, [0, 0, z]);
  return b.finish('Arpon / punta dentada, estabilizadores y collar luminoso');
}
