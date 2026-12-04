import * as THREE from 'three';

export function exteriorBrickMaps() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
  const height = document.createElement('canvas'); height.width = height.height = 512;
  const c = canvas.getContext('2d'), h = height.getContext('2d');
  let seed = 1943; const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  c.fillStyle = '#71665d'; c.fillRect(0, 0, 512, 512);
  h.fillStyle = '#323232'; h.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) for (let col = -1; col < 4; col++) {
    const x = col * 128 + row % 2 * 64, y = row * 64, tint = Math.floor(rnd() * 23);
    c.fillStyle = `rgb(${112 + tint},${61 + tint * .65},${44 + tint * .5})`;
    c.fillRect(x + 3, y + 3, 122, 58);
    c.strokeStyle = '#c6a27b60'; c.lineWidth = 2; c.strokeRect(x + 5, y + 5, 118, 54);
    h.fillStyle = '#bdbdbd'; h.fillRect(x + 3, y + 3, 122, 58);
    h.fillStyle = '#dedede'; h.fillRect(x + 5, y + 5, 118, 3);
  }
  for (let i = 0; i < 35000; i++) {
    c.fillStyle = rnd() > .5 ? '#23181029' : '#e6bba727';
    c.fillRect(rnd() * 512, rnd() * 512, .5 + rnd() * 2, .5 + rnd() * 2);
  }
  const maps = [canvas, height].map((image, i) => {
    const t = new THREE.CanvasTexture(image); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (!i) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
  return { map: maps[0], bumpMap: maps[1], bumpScale: .035 };
}

// An opaque lit interior with glass reflections keeps the facade cheap to render.
export function exteriorWindowMap() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d'), gradient = c.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#293f48'); gradient.addColorStop(.6, '#bf8b58'); gradient.addColorStop(1, '#253b3f');
  c.fillStyle = gradient; c.fillRect(0, 0, 512, 512);
  c.fillStyle = '#fff1bc'; c.fillRect(0, 60, 512, 6);
  for (const x of [95, 280, 440]) {
    c.fillStyle = '#111e28'; c.fillRect(x, 0, 5, 120);
    c.beginPath(); c.ellipse(x + 3, 126, 35, 12, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#eac786'; c.fillRect(x - 26, 134, 58, 3);
    c.fillStyle = '#26383c'; c.fillRect(x - 65, 350, 130, 16); c.fillRect(x - 3, 365, 8, 100);
    c.fillStyle = '#45615a'; c.fillRect(x - 75, 372, 26, 64); c.fillRect(x + 52, 372, 26, 64);
  }
  const reflection = c.createLinearGradient(0, 0, 512, 512);
  reflection.addColorStop(0, '#a2dbe467'); reflection.addColorStop(.45, '#bbe7eb09'); reflection.addColorStop(1, '#1a35475a');
  c.fillStyle = reflection; c.fillRect(0, 0, 512, 512);
  c.fillStyle = '#bce5ee14';
  for (const x of [-200, 50, 400]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 110, 0); c.lineTo(x + 370, 512); c.lineTo(x + 260, 512); c.fill(); }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}

export function exteriorSurfaceGeometry(w, h, d, density = .5) {
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(n.getY(i)) > .5) uv.setXY(i, p.getX(i) * density, p.getZ(i) * density);
    else if (Math.abs(n.getX(i)) > .5) uv.setXY(i, p.getZ(i) * density, p.getY(i) * density);
    else uv.setXY(i, p.getX(i) * density, p.getY(i) * density);
  }
  return g;
}
