import * as THREE from "three";
import { chapter16EffectBudget, chapter16PresentationState } from "./chapter16PresentationState.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { detailChapter16Materials, detailChapter16Decks, detailChapter16Memory, detailChapter16Machines, buildChapter16Rack, detailChapter16Fragments, buildChapter16Pylon, columnSteelCylinder } from "./chapter16Detail.js";

import { createChapter16Universe } from "./chapter16Universe.js";
import { createChapter16Signage } from "./chapter16Signage.js";
import { createChapter16EnergyCore } from "./chapter16EnergyCore.js";
import { buildChapter16Workstations } from "./chapter16Workstations.js";
import { buildChapter16ResonancePad } from "./chapter16ResonancePads.js";

const TAU = Math.PI * 2;
const glowMaterial = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, toneMapped: false });
const metal = (color, roughness = .38, metalness = .72) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const mesh = (parent, geometry, material, x = 0, y = 0, z = 0) => {
  const object = new THREE.Mesh(geometry, material); object.position.set(x, y, z); parent.add(object); return object;
};
const box = (parent, mat, w, h, d, x = 0, y = 0, z = 0) => mesh(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const ring = (parent, mat, radius, thickness, x = 0, y = 0, z = 0, horizontal = false) => {
  const object = mesh(parent, new THREE.TorusGeometry(radius, thickness, 6, 64), mat, x, y, z);
  if (horizontal) object.rotation.x = Math.PI / 2;
  return object;
};

function surface(width, height, paint) {
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4; return texture;
}
function inscription(title, subtitle) {
  return surface(512, 128, (c, w, h) => {
    c.fillStyle = "#0a1520"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#5b999f"; c.lineWidth = 2; c.strokeRect(3, 3, w - 6, h - 6);
    c.fillStyle = "#93dfde"; c.fillRect(17, 23, 4, 76);
    c.font = "600 31px monospace"; c.fillText(title, 35, 58);
    c.fillStyle = "#91a5b8"; c.font = "17px monospace"; c.fillText(subtitle, 35, 95);
    for (let i = 0; i < 16; i++) c.fillRect(430 + i * 3, 87, 1, 14 - i % 4 * 3);
  });
}
function plaque(parent, title, subtitle, x, y, z, width = 1.9) {
  const mat = new THREE.MeshBasicMaterial({ map: inscription(title, subtitle), toneMapped: false });
  return mesh(parent, new THREE.PlaneGeometry(width, width / 4), mat, x, y, z);
}

// Merge decorative pieces per material inside each floating memory, retaining a single animated parent.
function consolidate(group) {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert(), batches = new Map(), sources = [];
  group.traverse(object => {
    if (!object.isMesh || Array.isArray(object.material)) return;
    // Holographic layers have their own depth ordering and merged LED attributes.
    for (let ancestor = object; ancestor && ancestor !== group; ancestor = ancestor.parent) {
      if (ancestor.userData.chapter16KeepGroup) return;
    }
    const geometry = object.geometry.clone().applyMatrix4(inverse.clone().multiply(object.matrixWorld));
    const normalized = geometry.index ? geometry.toNonIndexed() : geometry;
    if (normalized !== geometry) geometry.dispose();
    if (!batches.has(object.material)) batches.set(object.material, []);
    batches.get(object.material).push(normalized); sources.push(object);
  });
  const oldGeometries = new Set(sources.map(object => object.geometry));
  sources.forEach(object => object.removeFromParent()); oldGeometries.forEach(geometry => geometry.dispose());
  for (const [material, geometries] of batches) {
    const combined = mergeGeometries(geometries); geometries.forEach(geometry => geometry.dispose());
    const object = mesh(group, combined, material); object.castShadow = true; object.receiveShadow = true;
  }
}

export function createChapter16Palette() {
  const floor = metal(0xffffff, .65, .75);
  const dark = metal(0x273447, .36), silver = metal(0x8799ad, .28), brass = metal(0x9d7851, .3);
  const cyan = glowMaterial(0x70dedf), violet = glowMaterial(0xb988ed), amber = glowMaterial(0xedc499);
  const palette = { floor, dark, silver, brass, cyan, violet, amber };
  detailChapter16Materials(palette);
  palette.signage = createChapter16Signage(palette);
  return palette;
}
export function chapter16DeckGeometry(width, depth) {
  const geometry = new THREE.BoxGeometry(width, .55, depth);
  const positions = geometry.attributes.position, normals = geometry.attributes.normal, uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (Math.abs(normals.getX(i)) > .5 ? positions.getZ(i) : positions.getX(i)) / 4,
      (Math.abs(normals.getY(i)) > .5 ? positions.getZ(i) : positions.getY(i)) / 4);
  }
  return geometry;
}

export function buildChapter16Memory(island, kind, palette) {
  const { dark, silver, brass, cyan, violet, amber } = palette;
  box(island, dark, 3.2, .24, 2.2);
  box(island, silver, 3.28, .04, 2.28, 0, -.12);
  box(island, dark, 2.5, .22, 1.7, 0, -.23);
  box(island, cyan, 2.9, .018, .025, 0, .135, 1.03);
  const ink = metal(0x111622, .4, .4);
  if (kind === "vinyl") {
    const disc = mesh(island, new THREE.CylinderGeometry(.83, .83, .07, 64), ink, 0, 1.23, 0);
    disc.rotation.x = Math.PI / 2;
    for (let i = 0; i < 9; i++) ring(island, i % 3 ? dark : silver, .39 + i * .047, .004, 0, 1.23, .042);
    mesh(island, new THREE.CircleGeometry(.27, 32), brass, 0, 1.23, .045);
    mesh(island, new THREE.CircleGeometry(.065, 16), ink, 0, 1.23, .05);
    box(island, silver, .15, .9, .12, 0, .57, -.12);
    palette.signage.add(island, "DISQUERIA", "01 / MEMORIA ANALOGICA", 0, .48, 1.15, 2.6);
  } else if (kind === "console") {
    box(island, dark, 2.6, .36, 1.25, 0, .37);
    box(island, brass, .1, .4, 1.3, -1.31, .4); box(island, brass, .1, .4, 1.3, 1.31, .4);
    for (let i = 0; i < 10; i++) {
      const x = -1.1 + i * .24;
      box(island, silver, .018, .013, .38, x, .56, .25);
      box(island, i % 3 ? silver : amber, .12, .06, .06, x, .59, .11 + i % 4 * .09);
      for (let j = 0; j < 3; j++) mesh(island, new THREE.CylinderGeometry(.035, .035, .06, 8), j === 0 ? violet : silver, x, .59, -.12 - j * .14);
    }
    box(island, ink, 2.4, .48, .18, 0, .86, -.5);
    for (let i = 0; i < 14; i++) box(island, i % 4 ? cyan : amber, .06, .08 + i % 5 * .05, .012, -1.02 + i * .157, .84, -.4);
    palette.signage.add(island, "NEON / STUDIO", "02 / LA CINTA ORIGINAL", 0, .44, .68, 2.5);
  } else if (kind === "column") {
    for (const x of [-.72, .72]) {
      mesh(island, new THREE.CylinderGeometry(.32, .38, .16, 16), brass, x, .23);
      mesh(island, columnSteelCylinder(.22, .27, 2.3, 16), palette.columnSteel, x, 1.41);
      for (let i = 0; i < 8; i++) box(island, silver, .035, 2.1, .035, x + Math.cos(i / 8 * TAU) * .235, 1.4, Math.sin(i / 8 * TAU) * .235);
      mesh(island, new THREE.CylinderGeometry(.35, .3, .17, 16), brass, x, 2.59);
      ring(island, violet, .27, .018, x, 2.35, 0, true);
    }
    box(island, dark, 2.25, .24, .65, 0, 2.8);
    palette.signage.add(island, "PARTENON MALDITO", "03 / PIEDRA Y FRECUENCIA", 0, .48, 1.15, 2.6);
  } else if (kind === "panel") {
    buildChapter16Rack(island, palette);
    palette.signage.add(island, "NAVE PERDIDA", "04 / SISTEMAS DE A BORDO", 0, .3, .85, 2.5);
  } else if (kind === "lava") {
    mesh(island, new THREE.CylinderGeometry(1.12, .88, .34, 24), dark, 0, .38);
    ring(island, brass, 1.06, .05, 0, .57, 0, true);
    const fluid = mesh(island, new THREE.CircleGeometry(1, 32), palette.lava, 0, .565); fluid.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 7; i++) {
      const rock = new THREE.IcosahedronGeometry(.23 + i % 3 * .035, 1);
      const vertices = rock.attributes.position;
      for (let v = 0; v < vertices.count; v++) {
        const x = vertices.getX(v), y = vertices.getY(v), z = vertices.getZ(v);
        const warp = 1 + Math.sin(x * 19 + y * 13 + z * 31) * .18;
        vertices.setXYZ(v, x * warp, y * warp, z * warp);
      }
      rock.computeVertexNormals();
      const object = mesh(island, rock, palette.rock, Math.sin(i * 2.4) * .7, .63, Math.cos(i * 2.4) * .7);
      object.scale.set(1, 1.3 + i % 3 * .25, .85); object.rotation.y = i * .7;
    }
    palette.signage.add(island, "INFRAMUNDO", "05 / ECO RESIDUAL", 0, .48, 1.15, 2.6);
  } else {
    box(island, silver, .16, 1.3, .16, -.92, .75); box(island, silver, .16, 1.3, .16, .92, .75);
    box(island, dark, 2.75, 1.25, .19, 0, 1.67);
    palette.signage.add(island, "BUENOS AIRES", "06 / RED URBANA 2049", 0, 1.68, .105, 2.5);
    for (const x of [-1.34, 1.34]) box(island, cyan, .035, 1.15, .02, x, 1.67, .11);
  }
  detailChapter16Memory(island, kind, palette);
  consolidate(island);
}

function haloTexture() {
  return surface(128, 128, (c) => {
    const gradient = c.createRadialGradient(64, 64, 1, 64, 64, 64);
    gradient.addColorStop(0, "#ffffffcc"); gradient.addColorStop(.14, "#ffffff66"); gradient.addColorStop(.4, "#ffffff17"); gradient.addColorStop(1, "#ffffff00");
    c.fillStyle = gradient; c.fillRect(0, 0, 128, 128);
  });
}
export function createChapter16Visuals(scene, root, { palette, core, coreGroup, coreRing, chamber, tape, fragments }) {
  const mobile = matchMedia("(pointer:coarse)").matches;
  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const { floor, dark, silver, brass, cyan, violet, amber } = palette;
  scene.background.setHex(0x080e1c); scene.fog.color.setHex(0x111b30); scene.fog.density = .012;
  scene.environmentIntensity = .52;
  const ambient = scene.children.find(object => object.isHemisphereLight);
  if (ambient) { ambient.color.setHex(0xb1cce0); ambient.groundColor.setHex(0x1e162b); ambient.intensity = .6; }
  const key = new THREE.DirectionalLight(0x96bdd3, 1.55); key.position.set(-9, 17, 8); root.add(key);
  key.target.position.set(0, 0, -12); root.add(key.target);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 30, bottom: -28, near: .5, far: 85 });
  key.shadow.bias = -.0003; key.shadow.normalBias = .025;
  const warm = new THREE.DirectionalLight(0xe9bb93, .68); warm.position.set(8, 9, -27); root.add(warm);
  const detailRoot = new THREE.Group(); detailRoot.name = "chapter16-machined-decks"; root.add(detailRoot);
  const placements = [];
  function led(w, h, d, x, y, z) { placements.push({ w, h, d, x, y, z }); }
  // These details follow the existing deck footprint; the mission route stays intact.
  detailChapter16Decks(detailRoot, palette);
  detailChapter16Machines(detailRoot, palette);
  for (const [width, depth, z] of [[4.2, 15.5, 14.1], [12.8, 22, -4.7]]) {
    for (const side of [-1, 1]) {
      box(detailRoot, silver, .12, .09, depth, side * (width / 2 - .1), -.01, z);
      box(detailRoot, dark, .22, .35, depth, side * (width / 2 - .15), -.23, z);
      led(.025, .026, depth, side * (width / 2 - .21), .025, z);
      for (let p = z - depth / 2 + .7; p < z + depth / 2; p += 1.65) {
        box(detailRoot, brass, .32, .025, .12, side * (width / 2 - .43), .015, p);
        box(detailRoot, dark, .2, .028, .58, side * (width / 2 - .75), .015, p);
        led(.035, .025, .38, side * (width / 2 - .75), .035, p);
      }
    }
  }
  for (const radius of [10.4, 11.35, 12.05]) ring(detailRoot, radius === 11.35 ? brass : silver, radius, .035, 0, .013, -25, true);
  for (let i = 0; i < 32; i++) {
    const angle = i / 32 * TAU;
    const tick = box(detailRoot, silver, .13, .025, .64, Math.sin(angle) * 11.55, .02, -25 + Math.cos(angle) * 11.55); tick.rotation.y = angle;
  }
  plaque(detailRoot, "RESONANCE / 016", "SOURCE MEMORY - NEONBOY", 0, .09, 19, 2.8).rotation.x = -Math.PI / 2;
  // Structural ribs sit beyond the traversable deck, giving the void a silhouette and depth.
  for (const z of [11, -1, -13, -28]) for (const side of [-1, 1]) {
    const x = side * (z < -15 ? 14 : 11);
    buildChapter16Pylon(detailRoot, palette, x, z, side);
  }
  // A distant transmission aperture frames the heart without touching the arena collision space.
  ring(detailRoot, dark, 9.2, .23, 0, 5.1, -39.5);
  ring(detailRoot, silver, 8.92, .04, 0, 5.1, -39.45);
  ring(detailRoot, violet, 9.42, .022, 0, 5.1, -39.45);
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24;
    const object = box(detailRoot, brass, .12, .48, .16, Math.sin(a) * 9.2, 5.1 + Math.cos(a) * 9.2, -39.2);
    object.rotation.z = -a;
  }
  const fractured = new THREE.Group(); fractured.name = "chapter16-fractured-memory"; fractured.position.set(-15.8, 4.2, -19); root.add(fractured);
  palette.signage.add(fractured, "REALIDAD FRACTURADA", "07 / ECO DE LA MATRIZ", 0, -1.5, .1, 2.8);
  const mirrorMaterial = new THREE.MeshStandardMaterial({color:0x346a72,metalness:.8,roughness:.2,emissive:0x20594b,emissiveIntensity:.25,side:THREE.DoubleSide});
  const mirrorGeometry = new THREE.OctahedronGeometry(.65,0);
  for(let i=0;i<3;i++){const piece=mesh(fractured,mirrorGeometry,mirrorMaterial,(i-1)*.7,i%2*.6,0);piece.scale.set(.75,1.5,.18);piece.rotation.z=(i-1)*.3;}
  consolidate(detailRoot);
  const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cyan, placements.length);
  const transform = new THREE.Object3D();
  placements.forEach((p, i) => { transform.position.set(p.x, p.y, p.z); transform.scale.set(p.w, p.h, p.d); transform.updateMatrix(); leds.setMatrixAt(i, transform.matrix); });
  leds.name = "chapter16-led-circuits"; root.add(leds);

  const workstations = buildChapter16Workstations(root, palette, chamber);
  // The cassette's bottom is exactly on the new rubber cradle at y = 1.14.
  tape.position.y = 1.2; tape.rotation.x = -Math.PI / 2;
  plaque(tape, "NEONBOY", "MASTER / 1999", 0, .11, .067, .45);
  for (const x of [-.24, .24]) for (const y of [-.13, .13]) mesh(tape, new THREE.CircleGeometry(.013, 8), silver, x, y, .065);
  consolidate(workstations.archive); consolidate(workstations.device);
  const energyCore = createChapter16EnergyCore(core, coreGroup, palette, mobile);
  coreRing.material = brass; coreRing.geometry.dispose(); coreRing.geometry = new THREE.TorusGeometry(3.7, .1, 8, 96);
  const orbitA = ring(coreGroup, silver, 3.25, .035); orbitA.rotation.x = .8; orbitA.rotation.y = -.45;
  const orbitB = ring(coreGroup, cyan, 2.84, .018); orbitB.rotation.y = 1.05;
  const orbitC = ring(coreGroup, violet, 4.05, .022); orbitC.rotation.x = -.5;
  const heartHousing = new THREE.Group(); coreGroup.add(heartHousing);
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12;
    const clasp = box(heartHousing, dark, .23, .65, .34, Math.sin(a) * 3.68, Math.cos(a) * 3.68, 0); clasp.rotation.z = -a;
    mesh(heartHousing, new THREE.SphereGeometry(.07, 8, 6), amber, Math.sin(a) * 3.68, Math.cos(a) * 3.68, .19);
  }
  consolidate(heartHousing);
  const haloMap = haloTexture();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, color: 0x8758d5, transparent: true, opacity: .36, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  glow.scale.set(12, 12, 1); glow.position.z = -.3; coreGroup.add(glow);
  detailChapter16Fragments(fragments, palette);
  const universe = createChapter16Universe(root);

  const frequency = new THREE.Group(); frequency.name = "chapter16-hidden-connections"; root.add(frequency); frequency.visible = false;
  const traceMaterial = new THREE.LineBasicMaterial({ color: 0xa4ffe0, transparent: true, opacity: .65, toneMapped: false });
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1, startZ = 14 - i * 4;
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(side * 8, 1, startZ), new THREE.Vector3(side * 4, 3, startZ - 4), new THREE.Vector3(side * 2, 5, -22), new THREE.Vector3(0, 4.1, -36)]);
    const trace = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)), traceMaterial); frequency.add(trace);
  }
  for (let z = 18; z > 7; z -= 2) {
    const arrow = new THREE.Shape(); arrow.moveTo(-.3, -.18); arrow.lineTo(0, .18); arrow.lineTo(.3, -.18); arrow.lineTo(.3, -.32); arrow.lineTo(0, .02); arrow.lineTo(-.3, -.32); arrow.closePath();
    const object = mesh(frequency, new THREE.ShapeGeometry(arrow), cyan, 0, .06, z); object.rotation.x = -Math.PI / 2;
  }
  const particleCount = 180, positions = new Float32Array(particleCount * 3), seeds = [];
  for (let i = 0; i < particleCount; i++) {
    const x = Math.sin(i * 127.1) * 19, y = .4 + (i * .713 % 8), z = 21 - (i * 13.71 % 65);
    seeds.push(x, y, z); positions.set([x, y, z], i * 3);
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const particles = new THREE.Points(geometry, new THREE.PointsMaterial({ map: haloMap, color: 0xa8c6df, size: .075, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  particles.name = "chapter16-ambient-motes"; root.add(particles);
  root.traverse(object => { if (object.isMesh && object.material.isMeshStandardMaterial) { object.receiveShadow = true; if (!object.isInstancedMesh) object.castShadow = true; } });
  let clock = 0, frames = 0, orbitClock = 0, budget = chapter16EffectBudget(mobile ? "medium" : "high");
  return {
    mobile, get particleCount(){return budget.ambient;},
    applyQuality(tier){
      budget=chapter16EffectBudget(tier);geometry.setDrawRange(0,budget.ambient);energyCore.applyQuality(tier);
      key.castShadow=budget.shadowSize>0;
      if(budget.shadowSize && key.shadow.mapSize.x!==budget.shadowSize){key.shadow.map?.dispose();key.shadow.map=null;key.shadow.mapSize.set(budget.shadowSize,budget.shadowSize);}
    },
    get universeStatus() { return universe.status; },
    get surfaceStatus() { return palette.surfaces.status; },
    update(dt, progress, presentation=chapter16PresentationState(progress)) {
      if (!reduced) clock += dt;
      energyCore.update(clock, progress, dt, presentation);
      if(!reduced) orbitClock+=dt*presentation.orbitSpeed;
      warm.color.setHex(presentation.red > .1 ? 0xee8390 : 0xe9bb93);
      warm.intensity=progress.defeated?.48:.68+presentation.red*.3;
      fractured.rotation.y=Math.sin(clock*.13)*.15;
      fractured.scale.setScalar(Math.max(.001,1-presentation.closure));
      workstations.update(clock, progress);
      palette.signage.update(clock);
      palette.lava.uniforms.time.value = clock;
      palette.rackDisplay.uniforms.time.value = clock;
      universe.update(clock, progress.visionActive, presentation, dt);
      frequency.visible = progress.visionActive;
      traceMaterial.opacity = .48 + Math.sin(clock * 1.7) * .12;
      orbitA.rotation.z = orbitClock * .7; orbitB.rotation.x = orbitClock * -.9; orbitC.rotation.z = orbitClock * .5 + presentation.resonance * .22;
      glow.material.opacity = (progress.defeated ? .12 * (1-presentation.closure) : .2 + presentation.red*.05) + Math.sin(clock * 1.4) * .015;
      glow.material.color.setHex(presentation.cyan > .3 ? 0x68bbae : presentation.red > .2 ? 0xb04f64 : 0x8758d5);
      if (!reduced && frames++ % (mobile ? 3 : 2) === 0) {
        for (let i = 0; i < budget.ambient; i++) { positions[i * 3] = seeds[i * 3] + Math.sin(clock * .13 + i) * .25; positions[i * 3 + 1] = .4 + (seeds[i * 3 + 1] + clock * .09) % 8; }
        geometry.attributes.position.needsUpdate = true;
      }
    },
    dispose() { palette.surfaces.dispose(); key.shadow.dispose(); leds.dispose(); universe.dispose(); },
  };
}

export function detailChapter16Pad(group, id, palette) {
  const art = buildChapter16ResonancePad(group, id, palette);
  consolidate(art.body);
  return art;
}