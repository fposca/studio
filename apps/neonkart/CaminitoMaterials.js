import * as THREE from 'three';

// Shared textures: the same worn metal stays tintable across the whole barrio.
export function createCaminitoMaterials({ load, mat, canvas }) {
  let seed = 719;
  const rand = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  const chapa = load(new URL('./assets/caminito-chapa-v2.webp', import.meta.url));
  const pavers = load(new URL('./assets/caminito-adoquines-v2.webp', import.meta.url));
  const grain = canvas(256, 256, (c, w, h) => {
    const pixels = c.createImageData(w, h);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = 179 + rand() * 59;
      pixels.data.set([v, v, v, 255], i);
    }
    c.putImageData(pixels, 0, 0);
  }, false);
  const tinRelief = canvas(256, 512, (c, w, h) => {
    for (let y = 0; y < h; y++) {
      const v = Math.round(128 + 100 * Math.cos(y / h * Math.PI * 64));
      c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, y, w, 1);
    }
  }, false);
  const plaster = canvas(512, 512, (c, w, h) => {
    c.fillStyle = '#d2cabc'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 22000; i++) {
      c.fillStyle = rand() > .5 ? '#fff8df28' : '#61564d18';
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 3);
    }
    for (let y = 0; y < h; y += 32) for (let x = -64; x < w; x += 128) {
      c.strokeStyle = '#65584f40'; c.lineWidth = 2;
      c.strokeRect(x + (y % 64 ? 64 : 0), y, 128, 32);
    }
  });
  const tileMap = canvas(512, 512, (c, w, h) => {
    c.fillStyle = '#605c53'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const v = Math.round(148 + rand() * 22);
      c.fillStyle = `rgb(${v + 9},${v + 6},${v})`; c.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      c.fillStyle = '#efe2c345'; c.fillRect(x * 64 + 3, y * 64 + 3, 58, 2);
      c.fillStyle = '#4d4d4230'; c.fillRect(x * 64 + 58, y * 64 + 4, 3, 56);
    }
    for (let i = 0; i < 20000; i++) {
      c.fillStyle = i % 2 ? '#ffffff12' : '#29261916'; c.fillRect(rand() * w, rand() * h, 1.5, 1.5);
    }
  });
  const glassMap = canvas(128, 256, (c, w, h) => {
    const gradient = c.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#56767e'); gradient.addColorStop(.43, '#344d56');
    gradient.addColorStop(.46, '#8c9c9a'); gradient.addColorStop(.51, '#3c5660'); gradient.addColorStop(1, '#182d34');
    c.fillStyle = gradient; c.fillRect(0, 0, w, h);
    for (const x of [0, w - 29]) {
      c.fillStyle = '#d3cbb289'; c.fillRect(x, 0, 29, h);
      for (let j = 0; j < 4; j++) { c.fillStyle = '#7c796638'; c.fillRect(x + j * 8, 0, 3, h); }
    }
    c.fillStyle = '#13232c70'; c.fillRect(0, h * .87, w, h * .13);
  });
  const palette = ['#147eae', '#e5af29', '#cd4135', '#45a6a3', '#38865d', '#7754a1', '#d6be4c', '#295d9e', '#d86530', '#66ac99'];
  const walls = palette.map(color => mat(new THREE.MeshStandardMaterial({
    color, map: chapa, bumpMap: tinRelief, bumpScale: .085, roughnessMap: grain, roughness: .88, metalness: .16,
  })));
  const standard = (color, roughness = .75, metalness = 0, extra = {}) => mat(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }));
  return {
    pavers, walls,
    dark: standard(0x17272e, .85),
    frame: standard(0xe8dac0, .74, .03, { map: grain, bumpMap: grain, bumpScale: .014 }),
    iron: standard(0x243331, .48, .66),
    wood: standard(0x735440, .86, 0, { map: grain, bumpMap: grain, bumpScale: .025 }),
    yellow: standard(0xe7b72e, .52, .3, { roughnessMap: grain }),
    blue: standard(0x17589c, .54, .3, { roughnessMap: grain }),
    white: standard(0xe7e1cc, .8),
    roof: standard(0x454b49, .72, .44, { map: chapa, bumpMap: tinRelief, bumpScale: .05 }),
    stone: standard(0xb4aaa0, .96, 0, { map: plaster, bumpMap: plaster, bumpScale: .045 }),
    brick: standard(0xbe6954, .92, 0, { map: plaster, bumpMap: plaster, bumpScale: .06 }),
    glass: standard(0xffffff, .25, .28, { map: glassMap, envMapIntensity: .8 }),
    green: standard(0x46633a, .94),
    leaf: standard(0x739d4c, .86),
    terracotta: standard(0x9e513b, .91),
    flower: standard(0xce4b7c, .9),
    road: standard(0xc0bcb1, .77, .03, { map: pavers, bumpMap: pavers, bumpScale: .12, roughnessMap: grain, side: THREE.DoubleSide }),
    pavement: standard(0xe0d1b5, .9, 0, { map: tileMap, bumpMap: tileMap, bumpScale: .025, side: THREE.DoubleSide }),
    lampGlass: mat(new THREE.MeshBasicMaterial({ color: 0xffe2a2, toneMapped: false })),
    led: mat(new THREE.MeshBasicMaterial({ color: 0x8de8f1, toneMapped: false })),
  };
}
