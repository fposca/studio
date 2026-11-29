import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Small, deterministic surface maps shared by the entire cockpit. No network assets.
export function cockpitTextures(maxAnisotropy = 4) {
  const canvases = Array.from({ length: 3 }, () => {
    const c = document.createElement("canvas"); c.width = c.height = 256; return c;
  });
  const contexts = canvases.map(c => c.getContext("2d"));
  const pixels = contexts.map(c => c.createImageData(256, 256));
  let seed = 9713;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const horizontal = (Math.floor(x / 8) + Math.floor(y / 8)) % 4 < 2;
    const across = (horizontal ? y : x) % 8, along = (horizontal ? x : y) % 8;
    const curve = Math.sin((across + .5) / 8 * Math.PI);
    const fiber = (across % 2 ? 3 : -3) + (seed >>> 29);
    const edge = along === 0 ? -7 : 0;
    const values = [32 + curve * (horizontal ? 28 : 17) + fiber + edge, 85 + curve * 77 + fiber + edge, 160 + curve * 32 + fiber];
    for (let i = 0; i < 3; i++) {
      const value = Math.round(values[i]);
      pixels[i].data.set([value, value, value, 255], (y * 256 + x) * 4);
    }
  }
  const maps = canvases.map((canvas, i) => {
    contexts[i].putImageData(pixels[i], 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(2.5, 2.5);
    texture.anisotropy = Math.min(8, maxAnisotropy);
    if (i === 0) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  });
  const labels = document.createElement("canvas"); labels.width = 1024; labels.height = 512;
  const c = labels.getContext("2d");
  const titles = ["AIR / L", "AIR / R", "DRIVE", "BOOST", "TEMP", "COOL", "NEONKART", "NB-01", "PERFORMANCE", "CARBON COMPOSITE", "READY", "AUTO"];
  titles.forEach((text, i) => {
    const x = (i % 4) * 256, y = Math.floor(i / 4) * 128;
    c.fillStyle = "#abb6b6"; c.font = `600 ${text.length > 11 ? 20 : 30}px sans-serif`;
    c.textAlign = "center"; c.fillText(text, x + 128, y + 73);
    c.fillStyle = "#587573"; c.fillRect(x + 92, y + 88, 72, 2);
  });
  const labelMap = new THREE.CanvasTexture(labels); labelMap.colorSpace = THREE.SRGBColorSpace;
  labelMap.anisotropy = Math.min(8, maxAnisotropy);
  return { carbon: maps[0], relief: maps[1], roughness: maps[2], labels: labelMap };
}

// Added before static batching: bolts, stitches and louvers do not each cost a draw call.
export function addCockpitDetails(root, materials) {
  const { carbon, metal, dark, leather, thread, fastener, cyan, amber, labels } = materials;
  const mesh = (geometry, material, x, y, z) => {
    const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); root.add(m); return m;
  };
  const box = (w, h, d, x, y, z, material) => mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z);
  const round = (w, h, d, x, y, z, material, r = .008) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), material, x, y, z);
  const label = (id, w, h, x, y, z, top = false) => {
    const geo = new THREE.PlaneGeometry(w, h), uv = geo.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (id % 4 + uv.getX(i)) / 4, (3 - Math.floor(id / 4) + uv.getY(i)) / 4);
    const m = mesh(geo, labels, x, y, z); if (top) m.rotation.x = -Math.PI / 2; return m;
  };
  const screw = (x, y, z, top = false, size = .008) => {
    const cap = mesh(new THREE.CylinderGeometry(size, size, .004, 12), fastener, x, y, z);
    const slot = mesh(new THREE.CircleGeometry(size * .48, 6), dark, x, y, z);
    if (top) { slot.position.y += .0021; slot.rotation.x = -Math.PI / 2; }
    else { cap.rotation.x = Math.PI / 2; slot.position.z += .0021; }
  };

  // Inlaid carbon tray, satin perimeter, double-stitched padded brow.
  round(1.02, .013, .23, 0, 1.239, -1.005, metal);
  round(.994, .009, .206, 0, 1.247, -1.005, carbon);
  label(9, .34, .12, 0, 1.252, -1.012, true);
  for (const x of [-.47, .47]) for (const z of [-1.09, -.92]) screw(x, 1.254, z, true, .006);
  for (let i = 0; i < 118; i++) for (const z of [-.895, -.908]) {
    box(.007, .0014, .0015, -.82 + i * .014, 1.236, z, thread);
  }
  // Thin silver edge catches light; the housing itself stays black.
  round(.928, .035, .16, 0, 1.605, -1.19, leather);
  for (const side of [-1, 1]) {
    round(.025, .32, .026, side * .442, 1.42, -1.109, metal, .005);
    for (const y of [1.3, 1.545]) screw(side * .426, y, -1.081, false, .006);
    round(.018, .028, .51, side * .826, 1.217, -1.15, metal, .004);
    // A recessed vent with deep black throat, individual angled vanes and an adjuster.
    round(.23, .122, .027, side * .66, 1.2, -.862, metal);
    round(.207, .103, .009, side * .66, 1.2, -.844, dark, .006);
    for (let i = 0; i < 5; i++) {
      const vane = box(.188, .007, .019, side * .66, 1.24 - i * .02, -.833, metal); vane.rotation.x = -.32;
    }
    round(.025, .047, .012, side * .66, 1.205, -.815, fastener, .004);
    label(side < 0 ? 0 : 1, .13, .04, side * .66, 1.285, -.852);
    // Two knurled rotary controls with illuminated annuli, recessed caps and index marks.
    for (let i = 0; i < 2; i++) {
      const x = side * (.51 + i * .29), y = 1.13;
      const socket = mesh(new THREE.CylinderGeometry(.033, .037, .019, 32), dark, x, y, -.85); socket.rotation.x = Math.PI / 2;
      mesh(new THREE.RingGeometry(.028, .0305, 32), i ? cyan : amber, x, y, -.838);
      const dial = mesh(new THREE.CylinderGeometry(.024, .026, .025, 32), metal, x, y, -.83); dial.rotation.x = Math.PI / 2;
      const cap = mesh(new THREE.CircleGeometry(.02, 32), carbon, x, y, -.816);
      cap.rotation.z = side * .35;
      for (let n = 0; n < 20; n++) {
        const a = n / 20 * Math.PI * 2;
        const tooth = box(.002, .004, .016, x + Math.sin(a) * .025, y + Math.cos(a) * .025, -.829, fastener); tooth.rotation.z = -a;
      }
      box(.0025, .01, .001, x, y + .012, -.815, thread);
      label(side < 0 ? 2 + i : 4 + i, .09, .032, x, 1.082, -.838);
    }
    // Upholstery on the tub edge, seams and countersunk fasteners.
    for (let i = 0; i < 72; i++) {
      box(.0016, .001, .008, side * .755, .968, -1.14 + i * .021, thread);
    }
    for (const z of [-.93, -.52, -.11, .3]) screw(side * .787, .955, z, true);
    label(8, .16, .055, side * .7, .891, -.37, true);
    // Small beveled access panel and retaining bolts on the front fairing.
    round(.28, .012, .43, side * .42, .991, -1.61, carbon);
    for (const z of [-1.78, -1.44]) screw(side * .42, 1.0, z, true, .006);
  }
  round(.28, .054, .009, -.3, 1.12, -.88, dark, .004);
  label(6, .21, .06, -.3, 1.122, -.874);
  label(7, .11, .047, .34, 1.122, -.874);
}
