import * as THREE from 'three';
import { iceCreamSurfaceMaps } from './iceCreamSurfaceMaps.js';

// Shared PBR leather/metal assets, with a separate walnut finish and engraved instruments.
export function zombieCabinMaterials(renderer) {
  const { textures, surfaces, ready } = iceCreamSurfaceMaps(renderer);
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const canvasMap = (name, canvas, repeat = false) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = anisotropy;
    if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    textures[name] = texture; return texture;
  };
  const wood = document.createElement('canvas'); wood.width = wood.height = 512;
  const wc = wood.getContext('2d'), pixels = wc.createImageData(512, 512);
  let seed = 1927;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const u = x / 512 * Math.PI * 2, v = y / 512 * Math.PI * 2;
    const flow = v * 24 + Math.sin(u * 2 + Math.sin(v) * 2) * 2.6 + Math.sin(u * 5) * .3;
    const grain = Math.sin(flow) * 8 + Math.sin(flow * 4) * 3 + Math.sin(v * 5 + Math.cos(u) * 2) * 11;
    const pore = Math.pow(Math.max(0, Math.sin(flow * 13)), 18) * 12;
    const n = grain - pore + (seed >>> 28) * .35;
    pixels.data.set([74 + n, 45 + n * .65, 26 + n * .38, 255], (y * 512 + x) * 4);
  }
  wc.putImageData(pixels, 0, 0);
  const woodMap = canvasMap('walnut', wood, true);

  const atlas = document.createElement('canvas'); atlas.width = atlas.height = 1024;
  const c = atlas.getContext('2d');
  for (let index = 0; index < 4; index++) {
    c.save(); c.translate(index * 256 + 128, 128);
    const face = c.createRadialGradient(-25, -35, 1, 0, 0, 126);
    face.addColorStop(0, '#e0d9b8'); face.addColorStop(.72, '#b5b79b'); face.addColorStop(1, '#747e69');
    c.fillStyle = face; c.beginPath(); c.arc(0, 0, 127, 0, Math.PI * 2); c.fill();
    for (const r of [117, 113, 76]) {
      c.strokeStyle = r === 76 ? '#5e695544' : '#39493d'; c.lineWidth = 1;
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
    }
    const count = index < 2 ? 40 : 20;
    for (let tick = 0; tick <= count; tick++) {
      const a = (-225 + tick / count * 270) * Math.PI / 180, major = tick % 5 === 0;
      c.strokeStyle = index === 1 && tick > 32 ? '#8c3d30' : '#243c32'; c.lineWidth = major ? 2.8 : 1;
      c.beginPath(); c.moveTo(Math.cos(a) * 106, Math.sin(a) * 106);
      c.lineTo(Math.cos(a) * (major ? 93 : 100), Math.sin(a) * (major ? 93 : 100)); c.stroke();
      if (major) {
        const label = index === 0 ? tick * 4 : index === 1 ? tick / 5 : index === 2 ? ['E', '', '½', '', 'F'][tick / 5] : ['40', '', '90', '', '140'][tick / 5];
        c.fillStyle = '#263b30'; c.font = `600 ${index < 2 ? 17 : 22}px Georgia`;
        c.textAlign = 'center'; c.fillText(String(label), Math.cos(a) * 82, Math.sin(a) * 82 + 6);
      }
    }
    c.textAlign = 'center'; c.fillStyle = '#334c3c'; c.font = '600 11px Georgia';
    c.fillText(['KM / H', 'RPM × 1000', 'COMBUSTIBLE', 'TEMPERATURA'][index], 0, 45);
    c.font = '9px Georgia'; c.fillText('ÚLTIMO VIAJE', 0, 62);
    c.restore();
  }
  const label = (cell, title, sub, size = 25) => {
    const x = cell % 4 * 256, y = Math.floor(cell / 4) * 256;
    c.textAlign = 'center'; c.fillStyle = '#d4c69c'; c.font = `${size}px Georgia`; c.fillText(title, x + 128, y + 119);
    c.fillStyle = '#a5ac87'; c.font = '10px sans-serif'; c.fillText(sub, x + 128, y + 143);
    c.strokeStyle = '#96886a'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x + 35, y + 158); c.lineTo(x + 221, y + 158); c.stroke();
  };
  label(5, 'ÚLTIMO VIAJE', 'CARROCERÍAS ESPECIALES · 1937', 26);
  label(6, 'LUCES    AIRE    NIEBLA', 'SERVICIOS / CABINA', 14);
  label(8, 'ZOMBIE', 'SERVICIO NOCTURNO', 36);
  label(9, 'NO. 013', 'ÚLTIMO VIAJE', 29);
  // A period radio scale, printed speaker fabric and the horn's little skull crest.
  c.fillStyle = '#14291f'; c.fillRect(4, 264, 248, 125);
  c.fillStyle = '#b5c190'; c.textAlign = 'center'; c.font = '11px Georgia'; c.fillText('RADIO · ETERNA', 128, 289);
  for (let i = 0; i <= 40; i++) {
    const x = 19 + i * 5.45;
    c.fillStyle = '#a5ad7d'; c.fillRect(x, 305, 1, i % 5 ? 9 : 16);
    if (!(i % 10)) { c.font = '10px sans-serif'; c.fillText(String(54 + i * 3), x, 339); }
  }
  c.fillStyle = '#e4a16c'; c.fillRect(147, 301, 2, 32);
  c.fillStyle = '#91a17b'; c.font = '9px sans-serif'; c.fillText('AM  /  FRECUENCIA DE ULTRATUMBA', 128, 370);
  c.save(); c.translate(896, 384); c.fillStyle = '#ded4b6';
  c.beginPath(); c.ellipse(0, -9, 48, 52, 0, 0, Math.PI * 2); c.fill(); c.fillRect(-30, 15, 60, 37);
  c.fillStyle = '#263b30';
  for (const x of [-20, 20]) { c.beginPath(); c.ellipse(x, -7, 13, 16, x < 0 ? -.2 : .2, 0, Math.PI * 2); c.fill(); }
  c.beginPath(); c.moveTo(0, 7); c.lineTo(-7, 24); c.lineTo(7, 24); c.fill();
  for (const x of [-18, -6, 6, 18]) c.fillRect(x, 36, 2, 17);
  c.restore();
  canvasMap('atlas', atlas);

  const envCanvas = document.createElement('canvas'); envCanvas.width = 256; envCanvas.height = 128;
  const ec = envCanvas.getContext('2d'), gradient = ec.createLinearGradient(0, 0, 0, 128);
  gradient.addColorStop(0, '#8c9c9c'); gradient.addColorStop(.44, '#a8b2a5'); gradient.addColorStop(.5, '#454e43');
  gradient.addColorStop(.68, '#292e26'); gradient.addColorStop(1, '#0b100d');
  ec.fillStyle = gradient; ec.fillRect(0, 0, 256, 128);
  ec.fillStyle = '#e4dec5'; ec.fillRect(15, 28, 55, 25); ec.fillRect(156, 26, 72, 28);
  const env = new THREE.CanvasTexture(envCanvas); env.colorSpace = THREE.SRGBColorSpace; env.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer), environment = pmrem.fromEquirectangular(env);
  pmrem.dispose(); env.dispose();
  const physical = options => new THREE.MeshPhysicalMaterial({ envMap: environment.texture, envMapIntensity: .65, ...options });
  const materials = {
    wood: physical({ map: woodMap, bumpMap: woodMap, bumpScale: .0008, roughness: .38, clearcoat: .6, clearcoatRoughness: .25 }),
    paint: physical({ ...surfaces.paint, color: 0x344b3e, roughness: .46, metalness: .3, clearcoat: .45 }),
    leather: physical({ ...surfaces.leather, color: 0x486158, roughness: .86, normalScale: new THREE.Vector2(.75, .75), clearcoat: .12 }),
    pad: physical({ ...surfaces.leather, color: 0x262e28, roughness: .86, normalScale: new THREE.Vector2(.5, .5) }),
    rubber: physical({ ...surfaces.plastic, color: 0x121814, roughness: 1, normalScale: new THREE.Vector2(.4, .4) }),
    chrome: physical({ ...surfaces.steel, color: 0x9ea89e, roughness: .5, metalness: .93, normalScale: new THREE.Vector2(.15, .15) }),
    brass: physical({ ...surfaces.steel, color: 0x9d8555, roughness: .62, metalness: .85, normalScale: new THREE.Vector2(.18, .18) }),
    ivory: physical({ ...surfaces.paint, color: 0xc5bc91, roughness: .48, clearcoat: .32 }),
    cloth: physical({ ...surfaces.cloth, color: 0x7b8170, roughness: 1, side: THREE.DoubleSide }),
    curtain: physical({ ...surfaces.cloth, color: 0xbeb9a1, roughness: 1, side: THREE.DoubleSide }),
    floor: physical({ ...surfaces.floor, color: 0x202923, roughness: 1 }),
    thread: physical({ color: 0x8b9676, roughness: .95 }),
    glass: physical({ color: 0x7c958a, roughness: .09, metalness: 1 }),
    atlas: new THREE.MeshBasicMaterial({ map: textures.atlas, transparent: true, alphaTest: .05, depthWrite: false, toneMapped: false }),
    needle: new THREE.MeshBasicMaterial({ color: 0xa4462d, toneMapped: false }),
    glow: new THREE.MeshBasicMaterial({ color: 0xb7ca89, toneMapped: false }),
  };
  for (const [name, density] of Object.entries({ wood: 1.15, paint: 2, leather: 2, pad: 2, chrome: 1.5, brass: 1.5, cloth: 3, curtain: 3, floor: 3 })) materials[name].userData.cabinDensity = density;
  return { textures, materials, environment, ready };
}
