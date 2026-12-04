import * as THREE from 'three';

export const BLOOM_ADVERTISING = [
  { id: 'burger', title: 'Doble Neon', accent: 0xf4bf69, url: new URL('./assets/posters/burger-v1.webp', import.meta.url).href },
  { id: 'recharge', title: 'Recarga tu noche', accent: 0x67e4d5, url: new URL('./assets/posters/recharge-v1.webp', import.meta.url).href },
  { id: 'zombies', title: 'Noche de zombis', accent: 0xf573b5, url: new URL('./assets/posters/zombies-v1.webp', import.meta.url).href },
];

function microSurface(keep, metal = false) {
  const size = 128, data = new Uint8Array(size * size * 4);
  let seed = 7919;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const grain = seed / 4294967296;
    const value = metal ? 192 + Math.sin(y * 2.8) * 14 + grain * 17 : 176 + grain * 43 + Math.sin(x * 1.1 + y * .7) * 5;
    const i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = value; data[i + 3] = 255;
  }
  const map = keep(new THREE.DataTexture(data, size, size));
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(5, 3);
  map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true; return map;
}

// Three shared prints serve the entire restaurant. The frames are included in
// the room's existing static material batches and add no dynamic lights.
export function createBloomAdvertising({ renderer, resources, mesh, box, m }) {
  const keep = value => { resources.add(value); return value; };
  const loader = new THREE.TextureLoader(), paper = microSurface(keep), brushed = microSurface(keep, true);
  const frame = keep(new THREE.MeshStandardMaterial({ color: 0x37474b, metalness: .78, roughness: .36, roughnessMap: brushed, bumpMap: brushed, bumpScale: .00035 }));
  const edge = keep(new THREE.MeshStandardMaterial({ color: 0xb0a18a, metalness: .72, roughness: .42, roughnessMap: brushed }));
  const materials = BLOOM_ADVERTISING.map(ad => {
    const map = keep(loader.load(ad.url)); map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const material = keep(new THREE.MeshPhysicalMaterial({
      name: 'NeonBloom print / ' + ad.id, map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .24,
      roughness: .75, metalness: 0, bumpMap: paper, bumpScale: .0011, roughnessMap: paper,
      clearcoat: .16, clearcoatRoughness: .42,
    }));
    material.userData.advertisement = ad.id; return material;
  });
  const accents = BLOOM_ADVERTISING.map(ad => keep(new THREE.MeshStandardMaterial({ color: ad.accent, emissive: ad.accent, emissiveIntensity: .6, roughness: .35, metalness: .25 })));
  const printGeometry = keep(new THREE.PlaneGeometry(3.2, 2));
  function mount(parent, { x, y, z, rotation, variant = 0, width = 3.2 }) {
    const ad = BLOOM_ADVERTISING[variant], height = width / 1.6;
    const root = new THREE.Group(); root.name = 'Advertising frame / ' + ad.id;
    root.position.set(x, y, z); root.rotation.y = rotation; parent.add(root);
    root.userData.advertisement = ad.id;
    box(root, m.dark, 0, 0, -.015, width + .22, height + .22, .11, { bevel: .028, cast: false });
    // Recessed charcoal matte, brushed metal rails and a narrow champagne reveal.
    for (const side of [-1, 1]) {
      box(root, frame, side * (width / 2 + .066), 0, .048, .065, height + .18, .075, { bevel: .011, cast: false });
      box(root, frame, 0, side * (height / 2 + .066), .048, width + .18, .065, .075, { bevel: .011, cast: false });
      box(root, edge, side * (width / 2 + .022), 0, .073, .011, height + .043, .012, { cast: false });
      box(root, edge, 0, side * (height / 2 + .022), .073, width + .043, .011, .012, { cast: false });
      for (const sy of [-1, 1]) {
        const sx = side * (width / 2 + .067), yy = sy * (height / 2 + .067);
        box(root, edge, sx, yy, .09, .025, .025, .008, { bevel: .007, cast: false });
        box(root, m.dark, sx, yy, .095, .017, .003, .003, { cast: false });
      }
    }
    box(root, accents[variant], 0, -height / 2 - .109, -.01, width - .1, .014, .045, { cast: false });
    const face = mesh(root, printGeometry, materials[variant], 0, 0, .075, false);
    face.scale.setScalar(width / 3.2); face.name = 'Printed advertisement / ' + ad.id;
    // Slim integrated top fixture provides a visible diffuser without extra lights.
    box(root, frame, 0, height / 2 + .135, .04, width * .72, .046, .16, { bevel: .012, cast: false });
    box(root, m.gold, 0, height / 2 + .11, .076, width * .69, .009, .065, { cast: false });
    return root;
  }
  return { materials, mount };
}
