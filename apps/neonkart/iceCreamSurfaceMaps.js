import * as THREE from 'three';

const FILES = {
  leather: [new URL('./assets/cabin/leather-color.webp', import.meta.url).href, new URL('./assets/cabin/leather-normal.webp', import.meta.url).href, new URL('./assets/cabin/leather-orm.webp', import.meta.url).href],
  plastic: [new URL('./assets/cabin/plastic-color.webp', import.meta.url).href, new URL('./assets/cabin/plastic-normal.webp', import.meta.url).href, new URL('./assets/cabin/plastic-orm.webp', import.meta.url).href],
  steel: [new URL('./assets/cabin/steel-color.webp', import.meta.url).href, new URL('./assets/cabin/steel-normal.webp', import.meta.url).href, new URL('./assets/cabin/steel-orm.webp', import.meta.url).href],
};

export function iceCreamSurfaceMaps(renderer) {
  const textures = {}, surfaces = {}, pending = [];
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const loader = new THREE.TextureLoader();
  for (const [name, urls] of Object.entries(FILES)) {
    const maps = urls.map((url, index) => {
      let done, failed;
      pending.push(new Promise((resolve, reject) => { done = resolve; failed = reject; }));
      const texture = loader.load(url, done, undefined, failed);
      texture.name = `Neon Cream / ${name} ${['albedo', 'normal', 'ORM'][index]}`;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = anisotropy;
      if (index === 0) texture.colorSpace = THREE.SRGBColorSpace;
      textures[`${name}${index}`] = texture; return texture;
    });
    surfaces[name] = { map: maps[0], normalMap: maps[1], roughnessMap: maps[2], aoMap: maps[2], aoMapIntensity: .55 };
  }

  // Tiny shared technical finishes: molded floor ribs, acoustic cloth and paint orange peel.
  function finish(name, painter, scale) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
    painter(canvas.getContext('2d'));
    const texture = new THREE.CanvasTexture(canvas); texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = anisotropy;
    textures[name] = texture;
    return { map: texture, bumpMap: texture, roughnessMap: texture, bumpScale: scale };
  }
  surfaces.floor = finish('floor', c => {
    c.fillStyle = '#b0b0b0'; c.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      const g = c.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, '#343434'); g.addColorStop(.18, '#6b6b6b'); g.addColorStop(.32, '#bcbcbc'); g.addColorStop(.72, '#b1b1b1'); g.addColorStop(1, '#404040');
      c.fillStyle = g; c.fillRect(x, 0, 16, 256);
    }
    let seed = 715;
    for (let i = 0; i < 6000; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; c.fillStyle = i % 2 ? '#ffffff10' : '#00000016'; c.fillRect(seed % 256, (seed >>> 9) % 256, 1, 1); }
  }, .003);
  surfaces.cloth = finish('cloth', c => {
    c.fillStyle = '#bcbcbc'; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) {
      c.fillStyle = (x + y) % 8 ? '#d7d7d7' : '#777777'; c.fillRect(x, y, 2, 3);
      c.fillStyle = '#a4a4a4'; c.fillRect(x + 2, y + 1, 2, 1);
    }
  }, .0012);
  surfaces.paint = finish('paint', c => {
    const data = c.createImageData(256, 256); let seed = 287;
    for (let i = 0; i < data.data.length; i += 4) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; const n = 227 + (seed >>> 28); data.data.set([n, n, n, 255], i); }
    c.putImageData(data, 0, 0);
  }, .00035);
  return { textures, surfaces, ready: Promise.all(pending) };
}

// Box mapping in meters keeps grain consistent on long panels, bezels and door inserts.
export function cabinPanelUv(geometry, density = 2) {
  const p = geometry.attributes.position, n = geometry.attributes.normal, uv = geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i) * density, p.getZ(i) * density);
    else if (ax >= az) uv.setXY(i, p.getZ(i) * density, p.getY(i) * density);
    else uv.setXY(i, p.getX(i) * density, p.getY(i) * density);
  }
  return geometry;
}
