import * as THREE from 'three';

export function weaponSurface(keep, polymer = false) {
  const size = 256, pixels = new Uint8Array(size * size * 4);
  let seed = 1827;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const grain = random(), brush = Math.sin(y * 2.7 + Math.sin(x * .022) * .6);
    const value = polymer ? 175 + grain * 66 : 202 + grain * 17 + brush * 5;
    const i = (y * size + x) * 4;
    pixels[i] = pixels[i + 1] = pixels[i + 2] = value; pixels[i + 3] = 255;
  }
  // Thin, sparse scuffs stay understated at close range instead of tiling a heavy pattern.
  if (!polymer) for (let n = 0; n < 48; n++) {
    const x = random() * size | 0, y = random() * size | 0, length = 5 + (random() * 43 | 0);
    for (let j = 0; j < length; j++) {
      const i = (y * size + (x + j) % size) * 4;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = 224 + random() * 16;
    }
  }
  const texture = keep(new THREE.DataTexture(pixels, size, size));
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(2, 2);
  texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true; texture.anisotropy = 4; texture.needsUpdate = true;
  return texture;
}


// Small neutral reflection source keeps machined edges readable in dark levels.
// It belongs to this weapon only and adds no lights or scene render passes.
export function weaponReflectionMap(keep) {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 128;
  const c = canvas.getContext('2d'), sky = c.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, '#52565a'); sky.addColorStop(.44, '#747b80');
  sky.addColorStop(.53, '#23282d'); sky.addColorStop(1, '#090b0e');
  c.fillStyle = sky; c.fillRect(0, 0, 256, 128);
  for (const [x, y, radius] of [[54, 41, 29], [174, 31, 20]]) {
    const soft = c.createRadialGradient(x, y, 1, x, y, radius);
    soft.addColorStop(0, '#e3e4df'); soft.addColorStop(.3, '#a7aeaf'); soft.addColorStop(1, '#747b8000');
    c.fillStyle = soft; c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  const map = keep(new THREE.CanvasTexture(canvas)); map.colorSpace = THREE.SRGBColorSpace;
  map.mapping = THREE.EquirectangularReflectionMapping; return map;
}

