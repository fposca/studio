import * as THREE from 'three';

const SETTINGS = {
  floor: { size: 1024, color: [166, 163, 151], rough: 157, relief: .009, roughness: .88, metalness: 0 },
  stone: { size: 1024, color: [29, 39, 43], rough: 113, relief: .0018, roughness: .8, metalness: 0 },
  wood: { size: 512, color: [91, 57, 35], rough: 173, relief: .003, roughness: .9, metalness: 0 },
  fabric: { size: 512, color: [22, 72, 76], rough: 184, relief: .0022, roughness: .9, metalness: 0 },
  steel: { size: 512, color: [139, 154, 158], rough: 132, relief: .0006, roughness: .8, metalness: .86 },
};

function seeded(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

// Periodic noise keeps each material seamless at meter-based UV boundaries.
function noiseGrid(count, random) {
  const values = Float32Array.from({ length: count * count }, random);
  return (u, v) => {
    const x = ((u % 1) + 1) % 1 * count, y = ((v % 1) + 1) % 1 * count;
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = values[iy * count + ix], b = values[iy * count + (ix + 1) % count];
    const c = values[((iy + 1) % count) * count + ix], d = values[((iy + 1) % count) * count + (ix + 1) % count];
    return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
  };
}

function canvas(size) {
  const result = document.createElement('canvas');
  result.width = result.height = size;
  return result;
}

function fillPolygon(context, points, color) {
  context.fillStyle = color; context.beginPath();
  points.forEach(([x, y], i) => i ? context.lineTo(x, y) : context.moveTo(x, y));
  context.closePath(); context.fill();
}

function aggregate(maps, random, size, dark) {
  const palette = dark ? ['#667878', '#83918c', '#34484c', '#a99c78', '#1b272d'] :
    ['#d5ccba', '#c3bda9', '#8d958f', '#797b73', '#a6a599', '#ded9c9'];
  // Chips are embedded in the stone: color and polish vary, without pebble-like bumps.
  for (let i = 0; i < (dark ? 3400 : 6400); i++) {
    const x = random() * size, y = random() * size, radius = .55 + random() ** 2 * (dark ? 3.4 : 5.6);
    const points = Array.from({ length: 5 }, (_, j) => {
      const angle = j / 5 * Math.PI * 2, r = radius * (.5 + random() * .5);
      return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
    });
    maps[0].globalAlpha = dark ? .16 + random() * .23 : .3 + random() * .4;
    fillPolygon(maps[0], points, palette[Math.floor(random() * palette.length)]);
    fillPolygon(maps[1], points, '#b8b8b8');
    fillPolygon(maps[2], points, dark ? '#666666' : '#979797');
  }
  maps[0].globalAlpha = 1;
}

function floorJoints(maps, random, size) {
  const step = size / 4;
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const x = col * step, y = row * step, variation = random();
    maps[0].fillStyle = variation > .5 ? 'rgba(235,226,202,.055)' : 'rgba(40,51,53,.04)';
    maps[0].fillRect(x + 2, y + 2, step - 4, step - 4);
    maps[0].strokeStyle = '#626c69'; maps[0].lineWidth = 2.5; maps[0].strokeRect(x, y, step, step);
    maps[0].strokeStyle = '#ddd6be80'; maps[0].lineWidth = 1; maps[0].strokeRect(x + 2, y + 2, step - 4, step - 4);
    maps[1].strokeStyle = '#434343'; maps[1].lineWidth = 3; maps[1].strokeRect(x, y, step, step);
    maps[1].strokeStyle = '#cccccc'; maps[1].lineWidth = 1; maps[1].strokeRect(x + 2, y + 2, step - 4, step - 4);
    maps[2].strokeStyle = '#eeeeee'; maps[2].lineWidth = 3; maps[2].strokeRect(x, y, step, step);
  }
}

function mineralVeins(maps, random, size) {
  for (let line = 0; line < 5; line++) {
    const y = random() * size, frequency = 1 + Math.floor(random() * 3), phase = random() * Math.PI * 2;
    for (const offset of [-size, 0, size]) {
      maps[0].beginPath();
      for (let x = 0; x <= size; x += 4) {
        const t = x / size * Math.PI * 2;
        const py = y + offset + Math.sin(t * frequency + phase) * 31 + Math.sin(t * 7 + phase) * 4 + Math.sin(t * 19) * 1.8;
        if (x === 0) maps[0].moveTo(x, py); else maps[0].lineTo(x, py);
      }
      maps[0].strokeStyle = line % 2 ? '#d9bc8050' : '#b7ceca44';
      maps[0].lineWidth = .8 + random() * .9; maps[0].stroke();
    }
  }
}

export function createNeonBurguerSurface(kind, renderer, resources) {
  const spec = SETTINGS[kind];
  if (!spec) return null;
  const size = spec.size, images = [canvas(size), canvas(size), canvas(size)];
  const contexts = images.map(image => image.getContext('2d'));
  const pixels = contexts.map(context => context.createImageData(size, size));
  const random = seeded(2087 + kind.length * 193), coarse = noiseGrid(8, random), fine = noiseGrid(48, random);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, cloud = coarse(u, v) - .5, detail = fine(u, v) - .5, grain = random() - .5;
    let variation = cloud * 13 + detail * 5 + grain * 5, relief = 182 + grain * 7, polish = spec.rough + cloud * 24 + grain * 12;
    if (kind === 'wood') {
      const warp = coarse(u, v) * .035 + Math.sin(v * Math.PI * 2) * .012;
      const grainLine = Math.sin((u + warp) * Math.PI * 168);
      variation = cloud * 30 + grainLine * 9 + detail * 8 + grain * 6;
      relief = 177 + grainLine * 13 + grain * 8; polish += grainLine * 15;
    } else if (kind === 'fabric') {
      const weave = Math.sin(u * Math.PI * 256) * Math.sin(v * Math.PI * 256);
      variation = cloud * 9 + grain * 7 + weave * 3;
      relief = 165 + grain * 32 + weave * 16; polish += grain * 14;
    } else if (kind === 'steel') {
      const brush = Math.sin(y * 2.31) * 5 + Math.sin(y * .81) * 3;
      variation = brush + cloud * 5 + grain * 3; relief = 180 + brush * 2; polish += brush * 3;
    }
    const index = (y * size + x) * 4;
    for (let channel = 0; channel < 3; channel++) {
      pixels[0].data[index + channel] = spec.color[channel] + variation;
      pixels[1].data[index + channel] = relief;
      pixels[2].data[index + channel] = polish;
    }
    for (const image of pixels) image.data[index + 3] = 255;
  }
  contexts.forEach((context, i) => context.putImageData(pixels[i], 0, 0));
  if (kind === 'floor' || kind === 'stone') aggregate(contexts, random, size, kind === 'stone');
  if (kind === 'floor') floorJoints(contexts, random, size);
  if (kind === 'stone') mineralVeins(contexts, random, size);
  const textures = images.map((image, i) => {
    const texture = new THREE.CanvasTexture(image);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (i === 0) texture.colorSpace = THREE.SRGBColorSpace;
    resources.add(texture); return texture;
  });
  const material = new THREE.MeshStandardMaterial({
    map: textures[0], bumpMap: textures[1], roughnessMap: textures[2],
    bumpScale: spec.relief, roughness: spec.roughness, metalness: spec.metalness,
  });
  resources.add(material); return material;
}
