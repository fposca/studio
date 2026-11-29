import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export function glacierNoise(x, y, z, seed = 1) {
  return Math.sin(x * 3.1 + y * 2.7 + seed) * Math.cos(z * 3.8 - y * 1.6)
    + .42 * Math.sin(x * 8.7 - z * 5.3 + seed * 2) * Math.cos(y * 9.2 + x);
}

export function createGlacierBoulder(seed = 1, detail = 2) {
  const base = new THREE.IcosahedronGeometry(1, detail);
  base.deleteAttribute('normal');
  const g = mergeVertices(base); base.dispose();
  const p = g.attributes.position, colors = [];
  const blue = new THREE.Color(0x5998b4), white = new THREE.Color(0xe4f4f8), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = glacierNoise(x, y, z, seed);
    const stretch = 1 + .13 * n;
    p.setXYZ(i, x * stretch + y * .08, y * (1 + .08 * n), z * stretch);
    c.copy(blue).lerp(white, THREE.MathUtils.clamp(.48 + y * .32 + n * .14, .1, .98));
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

// Broad broken attachment at the top, asymmetrical taper and a chipped tip.
export function createIcicleGeometry(seed = 1) {
  const radial = 12, rings = 8, positions = [], colors = [], uvs = [], indices = [];
  const blue = new THREE.Color(0x5aa5c2), white = new THREE.Color(0xe8f8fa), c = new THREE.Color();
  for (let j = 0; j <= rings; j++) {
    const v = j / rings, y = (v - .5) * 5.7;
    for (let i = 0; i <= radial; i++) {
      const a = i / radial * Math.PI * 2;
      const ridge = 1 + .16 * Math.sin(a * 3 + seed) + .09 * Math.cos(a * 7 + v * 5 + seed);
      const radius = (.035 + Math.pow(v, .68) * 1.16) * ridge * (1 + .08 * Math.sin(v * 25 + a));
      positions.push(Math.cos(a) * radius + .17 * Math.sin(v * 4 + seed), y, Math.sin(a) * radius + .12 * v * v);
      c.copy(blue).lerp(white, THREE.MathUtils.clamp(.46 + .24 * v + .15 * Math.sin(a * 3 + v * 13), .15, .94));
      colors.push(c.r, c.g, c.b); uvs.push(i / radial, v);
      if (j < rings && i < radial) {
        const k = j * (radial + 1) + i;
        indices.push(k, k + radial + 1, k + 1, k + 1, k + radial + 1, k + radial + 2);
      }
    }
  }
  const cap = positions.length / 3; positions.push(0, 2.85, 0); colors.push(1, 1, 1); uvs.push(.5, .5);
  for (let i = 0; i < radial; i++) indices.push(cap, rings * (radial + 1) + i + 1, rings * (radial + 1) + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(indices);
  g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

export function createSnowballGeometry() {
  const g = new THREE.SphereGeometry(1.8, 28, 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = glacierNoise(x, y, z, 7);
    p.setXYZ(i, x * (1 + n * .035), y * (1 + n * .03), z * (1 + n * .035));
  }
  g.computeVertexNormals(); return g;
}

export function createIceMaterial(map = null) {
  return new THREE.MeshPhysicalMaterial({ color: 0xd8f2f7, map, bumpMap: map,
    bumpScale: .08, roughness: .22, metalness: 0, clearcoat: .7,
    clearcoatRoughness: .2, envMapIntensity: .85, vertexColors: true,
    transparent: true, opacity: .96, side: THREE.DoubleSide, forceSinglePass: true });
}
