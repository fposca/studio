import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Keep small mechanical details in one draw call per material, including on Android.
export function combatBuilder(keep) {
  const batches = new Map(), transform = new THREE.Object3D();
  const part = (geometry, material, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) => {
    transform.position.fromArray(position); transform.rotation.set(...rotation); transform.scale.fromArray(scale); transform.updateMatrix();
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (g !== geometry) geometry.dispose();
    g.applyMatrix4(transform.matrix);
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(g);
  };
  return {
    part,
    box: (size, m, p, r, bevel = .008) => part(new RoundedBoxGeometry(...size, 1, Math.min(bevel, ...size.map(v => v / 3))), m, p, r),
    tube: (radius, length, m, p, r = [Math.PI / 2, 0, 0]) => part(new THREE.CylinderGeometry(radius, radius, length, 16), m, p, r),
    ring: (radius, thickness, m, p, r = [0, 0, 0]) => part(new THREE.TorusGeometry(radius, thickness, 6, 24), m, p, r),
    finish(name) {
      const group = new THREE.Group(); group.name = name;
      for (const [material, pieces] of batches) {
        const geometry = keep(mergeGeometries(pieces)); pieces.forEach(g => g.dispose());
        const mesh = new THREE.Mesh(geometry, material); mesh.castShadow = !material.isMeshBasicMaterial; group.add(mesh);
      }
      return group;
    },
  };
}

// Tiny repeating micro-surfaces provide grain without extra downloads or large maps.
export function combatSurface(kind, keep) {
  const size = 128, pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const noise = ((x * 73 + y * 151 + x * y * 17) % 97) / 97;
    const value = kind === 'metal' ? 155 + Math.sin(y * 2.4) * 14 + noise * 30
      : kind === 'fabric' ? 130 + (((x + y) % 8 < 4) ? 45 : -20) + noise * 22
        : 118 + (Math.hypot((x % 9) - 4, (y % 9) - 4) < 2.5 ? 65 : 0) + noise * 25;
    const i = (y * size + x) * 4; pixels[i] = pixels[i + 1] = pixels[i + 2] = value; pixels[i + 3] = 255;
  }
  const texture = keep(new THREE.DataTexture(pixels, size, size));
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(2, 2);
  texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.needsUpdate = true; return texture;
}

export function combatSoftTexture(keep) {
  const size = 32, pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.hypot((x + .5) / size * 2 - 1, (y + .5) / size * 2 - 1), i = (y * size + x) * 4;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = 255; pixels[i + 3] = Math.pow(Math.max(0, 1 - r), 2.4) * 255;
  }
  const texture = keep(new THREE.DataTexture(pixels, size, size)); texture.needsUpdate = true; return texture;
}
