import * as THREE from 'three';

// Small repeating maps describe grain and joints at a consistent meter scale.
// Height and roughness are linear data, independent from the painted color.
function surface(kind, seed, textures) {
  const size = 512;
  let state = seed;
  const random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
  const canvases = Array.from({ length: 3 }, () => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = size; return canvas;
  });
  const [color, height, rough] = canvases.map(canvas => canvas.getContext('2d'));
  const images = [color, height, rough].map(c => c.createImageData(size, size));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const grain = random(), broad = Math.sin(x * Math.PI / 128) * Math.cos(y * Math.PI / 256);
    const ripple = Math.sin((x + Math.sin(y * Math.PI / 128) * 25) * Math.PI / 64);
    let value = 211 + grain * 25 + broad * 5, h = 125 + grain * 8, r = 210 + grain * 20;
    if (kind === 'copper') { value = 170 + grain * 14 + broad * 12 + ripple * 6; h = 125 + grain * 5; r = 155 + broad * 24 + grain * 30; }
    if (kind === 'paving') { value = 168 + grain * 35 + broad * 9; h = 136 + grain * 25; }
    const index = (y * size + x) * 4;
    images[0].data.set([value, value, value, 255], index);
    images[1].data.set([h, h, h, 255], index);
    images[2].data.set([r, r, r, 255], index);
  }
  [color, height, rough].forEach((c, i) => c.putImageData(images[i], 0, 0));
  if (kind === 'masonry' || kind === 'paving') {
    const rowHeight = kind === 'masonry' ? 64 : 128, width = kind === 'masonry' ? 256 : 128;
    for (let row = 0; row < size / rowHeight; row++) for (let col = -1; col < size / width; col++) {
      const x = col * width + row % 2 * width / 2, y = row * rowHeight;
      color.fillStyle = `rgba(38,30,24,${.025 + random() * .07})`; color.fillRect(x, y, width, rowHeight);
      color.strokeStyle = '#4c484644'; color.lineWidth = 2; color.strokeRect(x, y, width, rowHeight);
      color.strokeStyle = '#ffffff32'; color.lineWidth = 1; color.strokeRect(x + 2, y + 2, width - 4, rowHeight - 4);
      height.strokeStyle = '#353535'; height.lineWidth = 2.5; height.strokeRect(x, y, width, rowHeight);
      rough.strokeStyle = '#eeeeee'; rough.lineWidth = 3; rough.strokeRect(x, y, width, rowHeight);
    }
  }
  // Fine water streaks and mineral deposits, kept subtle so the palace looks maintained.
  for (let i = 0; i < 70; i++) {
    const x = random() * size, y = random() * size, w = 1 + random() * 5, length = 10 + random() * 75;
    const gradient = color.createLinearGradient(0, y, 0, y + length);
    gradient.addColorStop(0, kind === 'copper' ? '#132f2930' : '#51463b12'); gradient.addColorStop(1, '#51463b00');
    color.fillStyle = gradient; color.fillRect(x, y, w, length);
  }
  if (kind === 'copper') for (let x = 0; x < size; x += 128) {
    color.fillStyle = '#203b3444'; color.fillRect(x, 0, 3, size);
    color.fillStyle = '#d9e8cf55'; color.fillRect(x + 3, 0, 2, size);
    height.fillStyle = '#eeeeee'; height.fillRect(x, 0, 4, size);
  }
  return canvases.map((canvas, i) => {
    const map = new THREE.CanvasTexture(canvas); map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    map.anisotropy = 8; textures.add(map); return map;
  });
}

export function createCasaRosadaMaterials(mat, textures) {
  const plaster = surface('plaster', 247, textures), masonry = surface('masonry', 651, textures);
  const paving = surface('paving', 875, textures), metal = surface('copper', 431, textures);
  function material(maps, color, tileSize, options = {}) {
    const m = mat(new THREE.MeshStandardMaterial({ map: maps[0], bumpMap: maps[1], roughnessMap: maps[2],
      color, bumpScale: .045, roughness: 1, ...options }));
    m.userData.tileSize = tileSize; return m;
  }
  const glassCanvas = document.createElement('canvas'); glassCanvas.width = glassCanvas.height = 256;
  const c = glassCanvas.getContext('2d'), gradient = c.createLinearGradient(0, 0, 170, 256);
  gradient.addColorStop(0, '#b2c4c6'); gradient.addColorStop(.46, '#6c8d9b');
  gradient.addColorStop(.48, '#435968'); gradient.addColorStop(1, '#1d2a35');
  c.fillStyle = gradient; c.fillRect(0, 0, 256, 256);
  for (const x of [8, 197]) {
    c.fillStyle = '#e5dcc64a'; c.fillRect(x, 0, 50, 256);
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#28353f28' : '#fff4d52b'; c.fillRect(x + i * 8, 0, 4, 256); }
  }
  c.fillStyle = '#dce8ee26'; c.beginPath(); c.moveTo(48, 0); c.lineTo(72, 0); c.lineTo(207, 256); c.lineTo(183, 256); c.fill();
  const glassMap = new THREE.CanvasTexture(glassCanvas); glassMap.colorSpace = THREE.SRGBColorSpace; textures.add(glassMap);
  const glass = [0x9cb2bd, 0x7e98a5, 0xc4bba1].map((color, index) => mat(new THREE.MeshStandardMaterial({
    map: glassMap, color, metalness: .32, roughness: .25, envMapIntensity: .7,
    emissive: index === 2 ? 0x926239 : 0x1c3952, emissiveIntensity: index === 2 ? .46 : .11,
  })));
  return {
    pink: material(masonry, 0xe5a292, 4, { bumpScale: .018 }), deeperPink: material(masonry, 0xc77b6d, 4, { bumpScale: .018 }),
    trim: material(plaster, 0xf4cebb, 3, { bumpScale: .018 }),
    stone: material(masonry, 0xd6c8ad, 4), pavers: material(paving, 0xd0c6b2, 4, { bumpScale: .065, side: THREE.DoubleSide }),
    copper: material(metal, 0x698e7e, 4, { metalness: .48, bumpScale: .025, envMapIntensity: .55 }),
    city: [0xbcb3a0, 0xc6c6b8, 0xc6ac92, 0x8e9d9b].map(color => material(masonry, color, 4)),
    frame: material(plaster, 0xe5dfcd, 3, { bumpScale: .012 }),
    glass, windows: glass[0],
  };
}

// Each instance carries its own dimensions: a 100 m wall and a small cornice
// share one material/draw call without stretching the mortar or plaster grain.
export function metricBoxMaterial(source) {
  const material = source.clone();
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec3 surfaceScale;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      vec2 metricUvScale = abs(normal.y) > .5 ? surfaceScale.xz : (abs(normal.x) > .5 ? surfaceScale.zy : surfaceScale.xy);
      #ifdef USE_MAP
        vMapUv *= metricUvScale;
      #endif
      #ifdef USE_BUMPMAP
        vBumpMapUv *= metricUvScale;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv *= metricUvScale;
      #endif
    `);
  };
  material.customProgramCacheKey = () => 'casa-rosada-metric-box-v1';
  return material;
}
