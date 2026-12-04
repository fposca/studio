import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const smooth = (a, b, n) => { const t = clamp((n - a) / (b - a)); return t * t * (3 - 2 * t); };

function createNoise(random) {
  const lattice = new Float32Array(32 ** 3);
  for (let i = 0; i < lattice.length; i++) lattice[i] = random();
  const at = (x, y, z) => lattice[(x & 31) + ((y & 31) << 5) + ((z & 31) << 10)];
  return (x, y, z) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    let u = x - ix, v = y - iy, w = z - iz;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    const a = at(ix, iy, iz) * (1 - u) + at(ix + 1, iy, iz) * u;
    const b = at(ix, iy + 1, iz) * (1 - u) + at(ix + 1, iy + 1, iz) * u;
    const c = at(ix, iy, iz + 1) * (1 - u) + at(ix + 1, iy, iz + 1) * u;
    const d = at(ix, iy + 1, iz + 1) * (1 - u) + at(ix + 1, iy + 1, iz + 1) * u;
    return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w;
  };
}

// Baked once per scene: spherical sampling keeps the panorama seamless, with
// no cloud meshes, extra draw calls or per-frame noise work on mobile GPUs.
export function createUrbanNightSky(seed = 42, { moonDirection = [-120, 115, -85], harbor = false, resolution = 2048 } = {}) {
  let state = seed;
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  const noise = createNoise(random);
  const fbm = (x, y, z) => noise(x, y, z) * .54 + noise(x * 2.03 + 7, y * 2.03, z * 2.03) * .27
    + noise(x * 4.11, y * 4.11 + 11, z * 4.11) * .13 + noise(x * 8.23, y * 8.23, z * 8.23 + 3) * .06;
  const canvas = document.createElement('canvas');
  canvas.width = resolution; canvas.height = resolution / 2;
  const c = canvas.getContext('2d'), { width, height } = canvas, scale = width / 2048;
  const sky = c.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#040918'); sky.addColorStop(.24, '#0b1730');
  sky.addColorStop(.42, harbor ? '#25394e' : '#27364d');
  sky.addColorStop(.5, harbor ? '#344655' : '#484550');
  sky.addColorStop(.58, '#202c3c'); sky.addColorStop(1, '#080e19');
  c.fillStyle = sky; c.fillRect(0, 0, width, height);

  const moon = new THREE.Vector3(...moonDirection).normalize();
  const longitude = Math.atan2(moon.z, moon.x);
  const latitude = Math.asin(moon.y);
  const moonX = (longitude / TAU + .5) * width, moonY = (.5 - latitude / Math.PI) * height;
  // Stretch in UV space to keep the visible disc round on the spherical sky.
  const stretch = 1 / Math.cos(latitude), radius = 12 * scale;
  c.save(); c.translate(moonX, moonY); c.scale(stretch, 1);
  const halo = c.createRadialGradient(0, 0, radius * .5, 0, 0, 145 * scale);
  halo.addColorStop(0, 'rgba(171,199,232,.31)');
  halo.addColorStop(.14, 'rgba(142,177,221,.13)');
  halo.addColorStop(.45, 'rgba(93,139,199,.025)');
  halo.addColorStop(1, 'rgba(73,118,184,0)');
  c.fillStyle = halo; c.fillRect(-145 * scale, -145 * scale, 290 * scale, 290 * scale);
  c.restore();

  // Sparse, fine stars: urban light washes them out close to the horizon.
  for (let i = 0; i < 260; i++) {
    const u = random(), altitude = Math.asin(.08 + random() * .9);
    const x = u * width, y = (.5 - altitude / Math.PI) * height;
    const size = (.28 + random() * .48) * scale, opacity = .18 + random() * .42;
    c.fillStyle = 'rgba(205,223,248,' + opacity + ')';
    c.beginPath(); c.ellipse(x, y, size / Math.cos(altitude), size, 0, 0, TAU); c.fill();
  }

  const moonCanvas = document.createElement('canvas'); moonCanvas.width = moonCanvas.height = 128;
  const mc = moonCanvas.getContext('2d'), disc = mc.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const nx = (x - 63.5) / 63, ny = (y - 63.5) / 63, rr = nx * nx + ny * ny;
    if (rr >= 1) continue;
    const nz = Math.sqrt(1 - rr);
    const maria = smooth(.37, .61, fbm(nx * 3.2 + 18, ny * 3.2 + 7, nz * 3.2));
    const grain = noise(nx * 35, ny * 35, nz * 35);
    const value = clamp(.62 + nz * .3 - maria * .3 + grain * .08 - nx * .1);
    const index = (y * 128 + x) * 4;
    disc.data[index] = value * 238; disc.data[index + 1] = value * 239;
    disc.data[index + 2] = value * 224; disc.data[index + 3] = smooth(1, .96, rr) * 255;
  }
  mc.putImageData(disc, 0, 0);
  for (let i = 0; i < 42; i++) {
    const angle = random() * TAU, distance = Math.sqrt(random()) * 51;
    const x = 64 + Math.cos(angle) * distance, y = 64 + Math.sin(angle) * distance;
    const r = 1 + random() * 4;
    mc.strokeStyle = 'rgba(50,61,71,.17)'; mc.lineWidth = .8;
    mc.beginPath(); mc.arc(x, y, r, .15, Math.PI * 1.3); mc.stroke();
    mc.strokeStyle = 'rgba(255,250,229,.2)';
    mc.beginPath(); mc.arc(x, y, r, Math.PI * 1.3, TAU); mc.stroke();
  }
  c.drawImage(moonCanvas, moonX - radius * stretch, moonY - radius, radius * 2 * stretch, radius * 2);

  const clouds = document.createElement('canvas'); clouds.width = width / 2; clouds.height = height / 2;
  const cc = clouds.getContext('2d'), pixels = cc.createImageData(clouds.width, clouds.height);
  for (let y = 0; y < clouds.height * 270 / 512; y++) {
    const elevation = (.5 - y / clouds.height) * Math.PI;
    const sy = Math.sin(elevation), ring = Math.cos(elevation);
    const horizonFade = smooth(-.07, .09, sy), overheadFade = 1 - smooth(.72, 1, sy) * .74;
    for (let x = 0; x < clouds.width; x++) {
      const angle = (x / clouds.width - .5) * TAU;
      const sx = Math.cos(angle) * ring, sz = Math.sin(angle) * ring;
      const warp = noise(sx * 2 + 9, sy * 3, sz * 2) * 1.2;
      const body = fbm(sx * 5.2 + warp, sy * 9.5, sz * 5.2 + warp);
      const detail = noise(sx * 43, sy * 56, sz * 43);
      const density = smooth(harbor ? .39 : .42, .71, body + (detail - .5) * .07);
      const moonDot = Math.max(0, sx * moon.x + sy * moon.y + sz * moon.z);
      const moonFacing = Math.pow(moonDot, 7);
      // A small break in the cloud bank leaves the lunar relief visible.
      const moonOpening = 1 - .8 * Math.pow(moonDot, 190);
      const litEdge = clamp((fbm(sx * 5.2 + warp + .19, sy * 9.5 + .12, sz * 5.2 + warp) - body) * 4 + .2);
      const silver = litEdge * (13 + moonFacing * 42), base = 29 + (1 - density) * 17;
      const index = (y * clouds.width + x) * 4;
      pixels.data[index] = base + silver;
      pixels.data[index + 1] = base + 9 + silver;
      pixels.data[index + 2] = base + 24 + silver;
      pixels.data[index + 3] = density * horizonFade * overheadFade * moonOpening * 225;
    }
  }
  cc.putImageData(pixels, 0, 0);
  c.drawImage(clouds, 0, 0, width, height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.name = harbor ? 'Puerto Madero / cielo lunar' : 'Casa Rosada / cielo lunar';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}
