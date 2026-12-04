import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Sculpted silhouette: one continuous torso/neck/head, with separate carved
// facial details and long foreflippers. The relief is actual mesh geometry.
export function createMarDelPlataSeaLion({ root, geo, mat, canvas, rand }) {
  const group = new THREE.Group(); group.name = 'Lobo marino / escultura de piedra tallada';
  group.position.set(-117, 0, 2); group.rotation.y = Math.PI * .64; root.add(group);
  const stoneMap = canvas(1024, 1024, (c, w, h) => {
    const data = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const veins = Math.sin(x * .032 + Math.sin(y * .018) * 2) * Math.sin(y * .027) * 8;
      const grain = rand(), value = 161 + veins + grain * 43 - (grain < .035 ? 50 : 0);
      data.data.set([value + 9, value + 5, value - 5, 255], (y * w + x) * 4);
    }
    c.putImageData(data, 0, 0);
    for (let i = 0; i < 6500; i++) {
      c.fillStyle = i % 4 ? '#45443e24' : '#ece9d944';
      c.beginPath(); c.ellipse(rand() * w, rand() * h, .5 + rand() * 2.5, .4 + rand(), rand() * 6, 0, Math.PI * 2); c.fill();
    }
  });
  stoneMap.wrapS = stoneMap.wrapT = THREE.RepeatWrapping;
  const bump = stoneMap.clone(); bump.colorSpace = THREE.NoColorSpace;
  const stone = mat(new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: bump, bumpScale: .055,
    color: 0xb9b6aa, roughness: .9, vertexColors: true }));
  const plainStone = mat(new THREE.MeshStandardMaterial({ map: stoneMap, bumpMap: bump, bumpScale: .045, color: 0xbdb8aa, roughness: .89 }));
  const recess = mat(new THREE.MeshStandardMaterial({ color: 0x5e5b50, map: stoneMap, roughness: .93 }));
  const metal = mat(new THREE.MeshStandardMaterial({ color: 0x4c4b41, roughness: .42, metalness: .7 }));
  const details = [];
  function mesh(g, m, name, position = [0, 0, 0], scale = [1, 1, 1]) {
    const object = new THREE.Mesh(geo(g), m); object.name = name;
    object.position.fromArray(position); object.scale.fromArray(scale); object.castShadow = object.receiveShadow = true;
    group.add(object); return object;
  }
  for (const [w, h, d, y] of [[9.2, .32, 7.8, .16], [8.55, .35, 7.1, .5], [7.85, 1.05, 6.35, 1.2], [8.05, .22, 6.55, 1.83]]) {
    mesh(new RoundedBoxGeometry(w, h, d, 2, .055), plainStone, 'Basamento / arista biselada', [0, y, .15]);
  }
  const profile = [
    [1.91, .6, .95, 1.55], [2.18, .55, 1.54, 1.85], [2.8, .43, 1.91, 1.94],
    [3.5, .26, 1.82, 1.79], [4.25, .09, 1.53, 1.52], [5.1, -.08, 1.32, 1.28],
    [6.05, -.24, 1.2, 1.1], [7, -.39, 1.08, 1.02], [7.85, -.48, 1.02, .96],
    [8.6, -.51, 1.04, .91], [9.15, -.65, 1.03, .9], [9.65, -.8, .96, .9],
    [10.04, -.87, .83, .78], [10.34, -.85, .66, .62], [10.55, -.81, .36, .37], [10.65, -.8, .002, .002],
  ];
  // Catmull-Rom interpolation avoids visible horizontal joins between volumes.
  const form = new THREE.CatmullRomCurve3(profile.map(p => new THREE.Vector3(p[2], p[0], p[3])), false, 'catmullrom', .3);
  const axis = new THREE.CatmullRomCurve3(profile.map(p => new THREE.Vector3(0, p[0], p[1])), false, 'catmullrom', .3);
  function surface(t, a, offset = 0) {
    const p = form.getPoint(t), center = axis.getPoint(t), y = p.y;
    const mane = THREE.MathUtils.smoothstep(y, 3.8, 5.1) * (1 - THREE.MathUtils.smoothstep(y, 8.6, 9.25));
    const fold = .019 * Math.cos(y * 22 + Math.sin(a * 19 + y * .6) * 1.9 + Math.sin(a * 7 - y * 3.1) * .7) * mane;
    const shoulder = .012 * Math.sin(a * 31 + y * 7) * Math.sin(y * 18) * mane;
    const chisel = .008 * Math.sin(a * 71 + y * 31) * Math.sin(y * 47 - a * 17);
    const radius = 1 + fold + shoulder + chisel;
    return new THREE.Vector3(Math.sin(a) * (p.x * radius + offset), y, center.z + Math.cos(a) * (p.z * radius + offset));
  }
  const positions = [], uv = [], colors = [], indices = [], rows = 180, columns = 112;
  const color = new THREE.Color();
  for (let row = 0; row <= rows; row++) for (let col = 0; col <= columns; col++) {
    const t = row / rows, a = col / columns * Math.PI * 2, p = surface(t, a);
    positions.push(p.x, p.y, p.z); uv.push(col / columns * 3, t * 5.5);
    const wear = .91 + .065 * Math.sin(p.y * 5.1 + Math.cos(a * 8)) + .02 * Math.sin(a * 27 + p.y * 11);
    const algae = (1 - THREE.MathUtils.smoothstep(p.y, 1.95, 3.15)) * .13;
    color.setRGB(wear - algae, wear - algae * .7, wear - algae * 1.2); colors.push(color.r, color.g, color.b);
    if (row < rows && col < columns) { const k = row * (columns + 1) + col; indices.push(k, k + 1, k + columns + 1, k + 1, k + columns + 2, k + columns + 1); }
  }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  body.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); body.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); body.setIndex(indices); body.computeVertexNormals();
  mesh(body, stone, 'Cuello, pecho y cabeza / piedra esculpida continua');
  function round(name, position, scale, material = plainStone) {
    return mesh(new THREE.SphereGeometry(1, 32, 20), material, name, position, scale);
  }
  const faceStart = group.children.length;
  const mouth = [];
  for (const side of [-1, 1]) {
    round('Hocico / almohadilla de bigotes', [side * .29, 9.64, -1.67], [.39, .31, .62]);
    round('Cuenca tallada del ojo', [side * .64, 9.58, -1.22], [.17, .12, .12], recess);
    round('Ojo de piedra', [side * .67, 9.59, -1.29], [.095, .073, .07]);
    round('Pabellón de la oreja', [side * .77, 9.24, -.57], [.14, .24, .14]);
    const brow = new THREE.CatmullRomCurve3([new THREE.Vector3(side * .47, 9.72, -1.32), new THREE.Vector3(side * .64, 9.76, -1.29), new THREE.Vector3(side * .79, 9.66, -1.13)]);
    mesh(new THREE.TubeGeometry(brow, 12, .045, 6, false), plainStone, 'Ceja tallada');
    round('Fosa nasal', [side * .135, 9.8, -2.245], [.072, .044, .025], recess);
    for (let i = 0; i < 5; i++) {
      const line = new THREE.CatmullRomCurve3([new THREE.Vector3(side * .2, 9.61 - i * .043, -2.2), new THREE.Vector3(side * .42, 9.62 - i * .063, -2.06), new THREE.Vector3(side * .6, 9.62 - i * .078, -1.85)]);
      details.push(new THREE.TubeGeometry(line, 10, .012, 4, false));
    }
    mouth.push(new THREE.Vector3(side * .51, 9.41, -1.84));
  }
  round('Puente nasal', [0, 9.85, -2.12], [.28, .16, .17]);
  round('Mandíbula inferior', [0, 9.36, -1.59], [.49, .2, .49]);
  const lip = new THREE.CatmullRomCurve3([mouth[0], new THREE.Vector3(-.28, 9.38, -2.08), new THREE.Vector3(0, 9.39, -2.19), new THREE.Vector3(.28, 9.38, -2.08), mouth[1]]);
  details.push(new THREE.TubeGeometry(lip, 28, .019, 5, false));

  const face = new THREE.Group(); face.name = 'Cabeza / hocico ancho y rasgos tallados';
  const faceParts = group.children.slice(faceStart); group.add(face); face.position.set(0, 9.5, -.8); face.scale.set(1.25, 1, 1.25);
  for (const part of faceParts) { part.position.sub(face.position); face.add(part); }
  // The incision meshes use world-local coordinates like the brow curves.
  for (const g of details) { g.translate(0, -9.5, .8); g.scale(1.25, 1, 1.25); g.translate(0, 9.5, -.8); }

  function flipper(side, rear = false) {
    const points = rear ? [[.6, 2.3, 1.65], [1.2, 2.08, 2.5], [1.7, 2.02, 2.95], [2.05, 2, 3.1]] : [[1.03, 4.85, -.55], [1.62, 3.3, -.98], [2.6, 2.14, -1.4], [3.28, 2.01, -2.04]];
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0] * side, p[1], p[2])));
    const vertices = [], tex = [], ids = [], length = 36, radial = 20;
    for (let i = 0; i <= length; i++) {
      const t = i / length, p = curve.getPoint(t), tangent = curve.getTangent(t).normalize();
      const across = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize(), normal = new THREE.Vector3().crossVectors(tangent, across).normalize();
      const width = Math.max(.008, (.26 + Math.sin(t * Math.PI) * .36) * (1 - Math.pow(t, 8))), thickness = .018 + .17 * (1 - t);
      for (let j = 0; j <= radial; j++) {
        const a = j / radial * Math.PI * 2, rib = 1 + .045 * Math.sin(a * 7 + t * 3);
        const q = p.clone().addScaledVector(across, Math.cos(a) * width).addScaledVector(normal, Math.sin(a) * thickness * rib);
        vertices.push(q.x, q.y, q.z); tex.push(j / radial, t * 2);
        if (i < length && j < radial) { const k = i * (radial + 1) + j; ids.push(k, k + radial + 1, k + 1, k + 1, k + radial + 1, k + radial + 2); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(ids); g.computeVertexNormals();
    mesh(g, plainStone, rear ? 'Aleta posterior tallada' : 'Aleta anterior / apoyo extendido');
  }
  for (const side of [-1, 1]) { flipper(side); flipper(side, true); }
  if (details.length) { const merged = mergeGeometries(details); details.forEach(g => g.dispose()); mesh(merged, recess, 'Incisiones del hocico y bigotes'); }
  const plaqueMap = canvas(1024, 256, c => {
    c.fillStyle = '#3f4038'; c.fillRect(0, 0, 1024, 256); c.strokeStyle = '#b9b197'; c.lineWidth = 4; c.strokeRect(14, 14, 996, 228);
    c.textAlign = 'center'; c.fillStyle = '#e0d7b8'; c.font = '600 66px Georgia'; c.fillText('LOBO MARINO', 512, 109);
    c.font = '27px Arial'; c.fillText('RAMBLA · MAR DEL PLATA', 512, 173);
  });
  mesh(new THREE.BoxGeometry(3.1, .78, .06), metal, 'Placa de bronce', [0, 1.18, -3.065]);
  mesh(new THREE.PlaneGeometry(2.95, .68), mat(new THREE.MeshStandardMaterial({ map: plaqueMap, metalness: .35, roughness: .61 })), 'Inscripción de la escultura', [0, 1.18, -3.1]).rotation.y = Math.PI;
  for (const side of [-1, 1]) {
    mesh(new THREE.CylinderGeometry(.22, .28, .16, 16), metal, 'Luminaria del monumento', [side * 3.3, 2.02, -2.8]);
    const light = new THREE.SpotLight(side < 0 ? 0xffd8ac : 0xbed6e6, 105, 19, .58, .9, 2);
    light.position.set(side * 3.3, 2.2, -2.8); light.target.position.set(0, 7, -.2); group.add(light, light.target);
  }
  return group;
}
