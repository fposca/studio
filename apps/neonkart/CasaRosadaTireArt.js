import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const ROLLING_TIRE_RADIUS = 1.84;
export const ROLLING_TIRE_GROUND = .12;

// One set of geometry and maps for every truck wheel; details are merged by finish.
export function createRollingTireArt() {
  const textures = [], parts = new Map(), geometries = [];
  let seed = 29031;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const size = 128, heights = new Float32Array(size * size);
  for (let i = 0; i < heights.length; i++) heights[i] = random();
  const normals = new Uint8Array(size * size * 4), roughness = new Uint8Array(normals.length);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, k = i * 4;
    const dx = heights[y * size + (x + 1) % size] - heights[y * size + (x + size - 1) % size];
    const dy = heights[((y + 1) % size) * size + x] - heights[((y + size - 1) % size) * size + x];
    const n = new THREE.Vector3(-dx * .65, -dy * .65, 1).normalize();
    normals.set([(n.x * .5 + .5) * 255, (n.y * .5 + .5) * 255, (n.z * .5 + .5) * 255, 255], k);
    const v = 207 + heights[i] * 48; roughness.set([v, v, v, 255], k);
  }
  function dataMap(data) {
    const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(14, 3);
    map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter;
    map.anisotropy = 4; map.needsUpdate = true; textures.push(map); return map;
  }
  const normalMap = dataMap(normals), roughnessMap = dataMap(roughness);
  const materials = {
    rubber: new THREE.MeshStandardMaterial({ color: 0x25282a, roughness: .96, normalMap, roughnessMap, normalScale: new THREE.Vector2(.24, .24) }),
    tread: new THREE.MeshStandardMaterial({ color: 0x35393a, roughness: .91, normalMap, roughnessMap, normalScale: new THREE.Vector2(.3, .3) }),
    steel: new THREE.MeshStandardMaterial({ color: 0xadb7bc, metalness: .78, roughness: .34, roughnessMap }),
    recess: new THREE.MeshStandardMaterial({ color: 0x333c40, metalness: .65, roughness: .55 }),
    bolts: new THREE.MeshStandardMaterial({ color: 0xc1c5c2, metalness: .86, roughness: .27 }),
    brass: new THREE.MeshStandardMaterial({ color: 0x8d7348, metalness: .7, roughness: .48 }),
  };
  const add = (name, geometry, position = [0, 0, 0], rotation = [0, 0, 0]) => {
    geometry.rotateX(rotation[0]); geometry.rotateY(rotation[1]); geometry.rotateZ(rotation[2]); geometry.translate(...position);
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    if (flat !== geometry) geometry.dispose();
    if (!parts.has(name)) parts.set(name, []);
    parts.get(name).push(flat);
  };
  const lathe = points => new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), 80).rotateX(Math.PI / 2);
  const ring = (radius, tube, z, name = 'rubber') => add(name, new THREE.TorusGeometry(radius, tube, 6, 80), [0, 0, z]);
  const frontProfile = [[.94, .46], [.97, .56], [1.04, .595], [1.26, .61], [1.46, .585], [1.62, .51], [1.73, .39], [1.755, .25]];
  const profile = [...frontProfile.map(([r, z]) => [r, -z]), ...frontProfile.toReversed(), [.94, -.46]];
  add('rubber', lathe(profile));

  // Five staggered rows of curved, bevelled blocks with narrow sipes and deep channels.
  const rows = [-.43, -.215, 0, .215, .43], blocks = 40;
  for (let row = 0; row < rows.length; row++) {
    const shoulder = row === 0 || row === 4, axial = shoulder ? .18 : .185;
    const baseRadius = shoulder ? 1.735 : 1.765, height = shoulder ? .06 : .075;
    const arcLength = 2 * Math.PI * baseRadius / blocks * .84;
    for (let i = 0; i < blocks; i++) for (const half of [-1, 1]) {
      const angle = (i + (row % 2) * .48) * Math.PI * 2 / blocks;
      const from = half < 0 ? -arcLength / 2 : .008, to = half < 0 ? -.008 : arcLength / 2;
      const skew = (row < 2 ? 1 : -1) * .026;
      const shape = new THREE.Shape();
      shape.moveTo(from - skew, -axial / 2); shape.lineTo(to - skew, -axial / 2);
      shape.lineTo(to + skew, axial / 2); shape.lineTo(from + skew, axial / 2); shape.closePath();
      const block = new THREE.ExtrudeGeometry(shape, { depth: height - .012, bevelEnabled: true, bevelSize: .007, bevelThickness: .006, bevelSegments: 1, steps: 1, curveSegments: 1 });
      const vertices = block.attributes.position;
      for (let v = 0; v < vertices.count; v++) {
        const theta = angle + vertices.getX(v) / baseRadius, radius = baseRadius + vertices.getZ(v);
        vertices.setXYZ(v, Math.cos(theta) * radius, Math.sin(theta) * radius, rows[row] + vertices.getY(v));
      }
      block.computeVertexNormals(); add('tread', block);
    }
  }
  // A recessed steel barrel, dished perforated faces, rolled lips and ten lug nuts per face.
  add('recess', new THREE.CylinderGeometry(.9, .9, 1.02, 64, 1, true), [0, 0, 0], [Math.PI / 2, 0, 0]);
  const face = new THREE.Shape(); face.absarc(0, 0, .875, 0, Math.PI * 2, false);
  const centerHole = new THREE.Path(); centerHole.absarc(0, 0, .275, 0, Math.PI * 2, true); face.holes.push(centerHole);
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5, hole = new THREE.Path();
    hole.absarc(Math.cos(angle) * .68, Math.sin(angle) * .68, .105, 0, Math.PI * 2, true); face.holes.push(hole);
  }
  for (const side of [-1, 1]) {
    add('steel', lathe([[.87, side * .405], [.91, side * .46], [.955, side * .51], [.995, side * .53], [1.005, side * .49], [.96, side * .45], [.9, side * .37]]));
    ring(.974, .025, side * .51, 'bolts'); ring(.895, .018, side * .43, 'steel');
    ring(1.025, .012, side * .596); ring(1.49, .009, side * .575);
    add('steel', new THREE.ExtrudeGeometry(face, { depth: .045, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1, curveSegments: 12 }), [0, 0, side * .405], [0, side < 0 ? Math.PI : 0, 0]);
    add('recess', new THREE.CylinderGeometry(.3, .33, .2, 40), [0, 0, side * .49], [Math.PI / 2, 0, 0]);
    add('steel', new THREE.CylinderGeometry(.265, .3, .075, 40), [0, 0, side * .6], [Math.PI / 2, 0, 0]);
    ring(.25, .016, side * .638, 'bolts');
    for (let i = 0; i < 10; i++) {
      const angle = (i + .5) * Math.PI / 5, x = Math.cos(angle) * .435, y = Math.sin(angle) * .435;
      add('recess', new THREE.TorusGeometry(.06, .013, 6, 12), [x, y, side * .46]);
      add('bolts', new THREE.CylinderGeometry(.047, .052, .07, 6), [x, y, side * .493], [Math.PI / 2, 0, angle]);
      add('recess', new THREE.CircleGeometry(.016, 10), [x, y, side * .53], [0, side < 0 ? Math.PI : 0, 0]);
    }
    const vx = Math.cos(.62) * .81, vy = Math.sin(.62) * .81;
    add('rubber', new THREE.CylinderGeometry(.023, .035, .105, 8), [vx, vy, side * .51], [Math.PI / 2, 0, 0]);
    add('brass', new THREE.CylinderGeometry(.027, .027, .035, 8), [vx, vy, side * .58], [Math.PI / 2, 0, 0]);
  }

  // Raised sidewall lettering follows the rubber's curved profile on both faces.
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1024;
    const c = canvas.getContext('2d'), center = 512, pixelsPerMetre = 1024 / 3.3;
    function arcText(text, radius, font, top) {
      c.font = '700 ' + font + 'px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const r = radius * pixelsPerMetre, widths = [...text].map(letter => c.measureText(letter).width + 4);
      const span = widths.reduce((sum, width) => sum + width, 0) / r;
      let angle = top ? Math.PI / 2 + span / 2 : -Math.PI / 2 - span / 2;
      [...text].forEach((letter, i) => {
        const step = widths[i] / r, at = angle + (top ? -1 : 1) * step / 2;
        c.save(); c.translate(center + Math.cos(at) * r, center - Math.sin(at) * r);
        c.rotate(top ? Math.PI / 2 - at : -Math.PI / 2 - at);
        c.fillStyle = '#626967'; c.fillText(letter, 0, 1.7);
        c.fillStyle = '#414644'; c.fillText(letter, 0, 0); c.restore(); angle += (top ? -1 : 1) * step;
      });
    }
    arcText('NEON ROADMASTER', 1.36, 39, true);
    arcText('315/80 R22.5  /  HEAVY DUTY', 1.32, 23, false);
    for (let i = 0; i < 950; i++) {
      const angle = random() * Math.PI * 2, r = (1.05 + random() * .48) * pixelsPerMetre;
      c.strokeStyle = 'rgba(160,149,126,' + (.04 + random() * .12) + ')'; c.lineWidth = 1 + random() * 1.6;
      c.beginPath(); c.arc(center, center, r, angle, angle + .004 + random() * .02); c.stroke();
    }
    c.fillStyle = '#c1a460'; c.beginPath(); c.arc(center + pixelsPerMetre * 1.17, center, 6, 0, Math.PI * 2); c.fill();
    const label = new THREE.CanvasTexture(canvas); label.colorSpace = THREE.SRGBColorSpace; label.anisotropy = 4; textures.push(label);
    materials.lettering = new THREE.MeshStandardMaterial({ map: label, transparent: true, alphaTest: .06, roughness: .95, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const radii = [1.04, 1.15, 1.26, 1.36, 1.46, 1.53], positions = [], uvs = [], indices = [];
    for (const radius of radii) {
      const upper = frontProfile.findIndex(p => p[0] >= radius), a = frontProfile[upper - 1], b = frontProfile[upper];
      const z = THREE.MathUtils.lerp(a[1], b[1], (radius - a[0]) / (b[0] - a[0])) + .006;
      for (let i = 0; i <= 80; i++) {
        const angle = i / 80 * Math.PI * 2, x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
        positions.push(x, y, z); uvs.push(x / 3.3 + .5, y / 3.3 + .5);
      }
    }
    for (let row = 0; row < radii.length - 1; row++) for (let i = 0; i < 80; i++) {
      const a = row * 81 + i, b = a + 81; indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const labels = new THREE.BufferGeometry(); labels.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    labels.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); labels.setIndex(indices); labels.computeVertexNormals();
    add('lettering', labels.clone()); add('lettering', labels, [0, 0, 0], [0, Math.PI, 0]);
  }
  const merged = [];
  for (const [name, pieces] of parts) {
    // Extruded geometry has material groups; flatten to one draw call per finish.
    const geometry = mergeGeometries(pieces, false); pieces.forEach(piece => piece.dispose());
    geometry.computeBoundingSphere(); geometries.push(geometry); merged.push([name, geometry]);
  }
  return {
    createModel() {
      const group = new THREE.Group(); group.name = 'Neumatico de camion / acero y caucho';
      for (const [name, geometry] of merged) {
        const mesh = new THREE.Mesh(geometry, materials[name]); mesh.name = 'Rueda / ' + name;
        mesh.castShadow = name !== 'lettering'; mesh.receiveShadow = true; group.add(mesh);
      }
      return group;
    },
    dispose() {
      geometries.forEach(geometry => geometry.dispose()); textures.forEach(texture => texture.dispose());
      Object.values(materials).forEach(material => material.dispose());
    },
  };
}
