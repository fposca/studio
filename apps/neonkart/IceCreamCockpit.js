import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { drivingReadout } from "./KartCockpit.js";
import { cabinPanelUv } from "./iceCreamSurfaceMaps.js";
import { iceCreamCabinDetails } from "./iceCreamCabinDetails.js";
import { iceCreamCabinMaterials } from "./iceCreamCabinMaterials.js";

export const ICE_CREAM_SEAT = Object.freeze({ x: -.48, y: 1.85, z: .42 });

// Vehicle-mounted interior, not a screen overlay. The road stays visible when turning the head.
export class IceCreamCockpit {
  constructor(scene, renderer) {
    this.root = new THREE.Group(); this.root.name = "Neon Cream / van interior"; this.root.visible = false;
    this.seat = ICE_CREAM_SEAT; scene.add(this.root);
    Object.assign(this, iceCreamCabinMaterials(renderer));
    const m = this.materials;
    const mesh = (geometry, material, x = 0, y = 0, z = 0, parent = this.buildParent || this.root) => {
      const part = new THREE.Mesh(geometry, material); part.position.set(x, y, z); parent.add(part); return part;
    };
    const box = (w, h, d, x, y, z, mat, parent = this.buildParent || this.root) => mesh(cabinPanelUv(new THREE.BoxGeometry(w, h, d), mat.userData.cabinDensity || 2), mat, x, y, z, parent);
    const round = (w, h, d, x, y, z, mat, radius = .025, parent = this.buildParent || this.root) =>
      mesh(cabinPanelUv(new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > .5 ? 2 : 1, Math.min(radius, w / 3, h / 3, d / 3)), mat.userData.cabinDensity || 2), mat, x, y, z, parent);
    const rod = (from, to, radius, mat, parent = this.buildParent || this.root) => {
      const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), delta = b.clone().sub(a);
      const part = mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), radius < .006 ? 5 : 10), mat, 0, 0, 0, parent);
      part.position.copy(a).add(b).multiplyScalar(.5); part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()); return part;
    };
    const ring = (radius, tube, x, y, z, mat, parent = this.buildParent || this.root) => {
      const geometry = new THREE.TorusGeometry(radius, tube, tube > .025 ? 12 : 6, radius > .2 ? 80 : 48), uv = geometry.attributes.uv;
      const density = mat.userData.cabinDensity || 2;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * radius * density, uv.getY(i) * Math.PI * 2 * tube * density);
      return mesh(geometry, mat, x, y, z, parent);
    };
    const disk = (radius, depth, x, y, z, mat, parent = this.buildParent || this.root) => {
      const part = mesh(new THREE.CylinderGeometry(radius, radius, depth, 32), mat, x, y, z, parent); part.rotation.x = Math.PI / 2; return part;
    };
    const decal = (id, w, h, x, y, z, parent = this.buildParent || this.root) => {
      const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (id % 4 + uv.getX(i)) / 4, 1 - (Math.floor(id / 4) + 1 - uv.getY(i)) / 4);
      return mesh(geo, m.atlas, x, y, z, parent);
    };
    const screw = (x, y, z) => {
      disk(.009, .005, x, y, z, m.chrome);
      box(.011, .0018, .001, x, y, z + .003, m.rubber);
    };
    const vent = (x, y, z, width = .3) => {
      round(width + .045, .155, .038, x, y, z, m.chrome, .018);
      round(width + .023, .134, .04, x, y, z + .012, m.rubber, .015);
      for (let i = 0; i < 6; i++) box(width, .008, .035, x, y - .05 + i * .02, z + .028, m.pad);
      round(.04, .019, .015, x + .025, y, z + .051, m.chrome, .004);
    };

    // Keep the dash ahead of the wheel, with enough legroom for a van driving position.
    this.dashboard = new THREE.Group(); this.dashboard.position.z = -.32; this.root.add(this.dashboard);
    this.buildParent = this.dashboard;
    // Enclosed cab: enamel bodywork, rubber window seals, headliner and real door trim.
    round(3.62, .27, .77, 0, 1.31, -1.3, m.cream, .065);
    round(3.57, .08, .83, 0, 1.49, -1.32, m.pad, .027);
    round(3.55, .035, .025, 0, 1.37, -.902, m.chrome, .008);
    round(3.56, .12, .05, 0, 1.24, -.909, m.pink, .014);
    round(3.55, .36, .23, 0, 1.0, -1.24, m.pad);
    this.buildParent = this.root;
    box(3.6, .08, 3.2, 0, .54, -.4, m.floor);
    box(3.55, .64, .12, 0, .88, -1.72, m.rubber);
    for (let side of [-1, 1]) {
      const x = side * 1.73;
      box(.14, .19, 2.55, side * 1.8, .65, -.1, m.rubber);
      rod([x, 1.47, -1.62], [side * 1.57, 3.05, -1.35], .072, m.cream);
      rod([side * 1.655, 1.49, -1.606], [side * 1.50, 3.035, -1.33], .019, m.rubber);
      rod([side * 1.8, 1.48, -1.48], [side * 1.8, 1.48, 1.05], .034, m.chrome);
      round(.12, .73, 2.36, side * 1.8, 1.07, -.05, m.cream, .035);
      round(.036, .38, 1.48, side * 1.723, 1.12, .02, m.upholstery, .012);
      round(.17, .07, 1.1, side * 1.64, 1.31, .02, m.pad, .018);
      rod([side * 1.61, 1.31, -.49], [side * 1.61, 1.31, .54], .006, m.thread);
      round(.025, .055, .22, side * 1.628, 1.40, -.36, m.chrome, .008);
      round(.02, .04, .08, side * 1.617, 1.4, -.32, m.rubber, .005);
      round(.09, 1.52, .12, side * 1.79, 2.25, 1.06, m.cream);
      round(.04, .035, 2.1, side * 1.73, 2.98, -.05, m.rubber, .008);
      // A recessed lower door pocket and speaker perforations visible when looking sideways.
      round(.06, .19, .76, side * 1.716, .84, .1, m.rubber, .015);
      for (let i = 0; i < 10; i++) box(.008, .085, .008, side * 1.68, .99, -.67 + i * .019, m.rubber);
      // Side mirror housings; reflective material shares the cabin environment.
      rod([side * 1.79, 1.70, -1.28], [side * 1.94, 1.94, -1.15], .027, m.rubber);
      round(.26, .42, .105, side * 1.96, 2.08, -1.17, m.rubber, .04);
      round(.224, .376, .025, side * 1.96, 2.08, -1.104, m.chrome, .012);
      round(.205, .355, .008, side * 1.96, 2.08, -1.086, m.glass, .003);
    }
    round(3.35, .17, 2.58, 0, 3.13, -.08, m.cream, .06);
    round(3.16, .034, 2.28, 0, 3.027, -.03, m.cloth, .01);
    rod([-1.51, 3.02, -1.34], [1.51, 3.02, -1.34], .023, m.rubber);
    for (const x of [-.75, .8]) {
      const visor = round(.79, .19, .055, x, 2.96, -1.24, m.upholstery, .018); visor.rotation.x = -.14;
      rod([x - .3, 3.02, -1.27], [x + .3, 3.02, -1.27], .011, m.chrome);
    }
    // Passenger seat: piped upholstery and stitched sections, not the original open kart tub.
    round(.74, .17, .77, 1.02, .79, .29, m.pad, .06);
    round(.65, .12, .67, 1.02, .9, .29, m.upholstery, .045);
    round(.74, .96, .18, 1.02, 1.29, .73, m.pad, .055);
    round(.65, .78, .06, 1.02, 1.31, .62, m.upholstery, .025);
    for (let i = 0; i < 7; i++) round(.004, .66, .004, .77 + i * .085, 1.31, .584, m.thread, .001);
    round(.39, .25, .16, 1.02, 1.92, .75, m.upholstery, .055);
    for (const x of [.91, 1.13]) rod([x, 1.65, .75], [x, 1.86, .75], .012, m.chrome);

    // Lower windshield seals, two parked wipers and demister slots frame a clear view.
    rod([-1.69, 1.54, -1.67], [1.69, 1.54, -1.67], .022, m.rubber);
    for (const x of [-.9, .8]) {
      rod([x - .27, 1.55, -1.73], [x + .14, 1.61, -1.73], .011, m.rubber);
      rod([x -.16, 1.62, -1.735], [x + .45, 1.66, -1.735], .014, m.rubber);
      for (let i = 0; i < 13; i++) box(.027, .005, .1, x - .28 + i * .043, 1.533, -1.53, m.rubber);
    }

    this.buildParent = this.dashboard;
    // Bolted instrument nacelle, two physical analog needles and a live digital speed readout.
    round(1.17, .4, .28, -.48, 1.64, -1.31, m.pad, .052);
    round(1.10, .34, .035, -.48, 1.65, -1.153, m.brushed, .012);
    round(1.068, .312, .025, -.48, 1.65, -1.129, m.rubber, .01);
    this.needles = [];
    for (let index = 0; index < 2; index++) {
      const x = index ? -.13 : -.83, y = 1.67;
      ring(.141, .006, x, y, -1.106, m.chrome);
      const geo = new THREE.PlaneGeometry(.276, .276), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (index + uv.getX(i)) / 4, uv.getY(i) / 2);
      mesh(geo, m.atlas, x, y, -1.101);
      const needle = new THREE.Group(); needle.position.set(x, y, -1.089); this.dashboard.add(needle);
      const shape = new THREE.Shape(); shape.moveTo(-.005, -.026); shape.lineTo(.004, -.026); shape.lineTo(.002, .11); shape.lineTo(0, .121); shape.lineTo(-.002, .11); shape.closePath();
      mesh(new THREE.ShapeGeometry(shape), m.rose, 0, 0, 0, needle); disk(.014, .006, 0, 0, .004, m.chrome, needle);
      this.needles.push(needle);
    }
    for (const x of [-.994, .034]) for (const y of [1.51, 1.79]) screw(x, y, -1.103);
    vent(-1.39, 1.34, -.891, .28); vent(1.43, 1.34, -.891, .32);
    // Full center console: freezer telemetry, rotary HVAC, rocker switches and an embossed badge.
    round(.62, .50, .125, .48, 1.31, -.915, m.leather, .03);
    round(.55, .19, .025, .48, 1.47, -.838, m.chrome, .012);
    decal(2, .4, .16, .48, 1.28, -.841);
    for (const x of [.3, .48, .66]) {
      ring(.048, .005, x, 1.185, -.837, m.chrome);
      disk(.04, .035, x, 1.185, -.815, m.rubber);
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        rod([x + Math.cos(a) * .04, 1.185 + Math.sin(a) * .04, -.83], [x + Math.cos(a) * .04, 1.185 + Math.sin(a) * .04, -.8], .0014, m.chrome);
      }
      box(.004, .018, .004, x, 1.208, -.793, m.mint);
    }
    round(.58, .11, .055, .48, 1.004, -.874, m.cream, .012);
    for (const x of [.3, .48, .66]) {
      round(.115, .065, .025, x, 1.007, -.835, m.rubber, .006);
      box(.052, .005, .002, x, 1.022, -.82, m.mint);
    }
    round(.64, .21, .025, 1.18, 1.07, -.909, m.rubber, .012);
    round(.617, .19, .029, 1.18, 1.07, -.889, m.cream, .012);
    round(.14, .024, .018, 1.18, 1.123, -.865, m.chrome, .006);
    round(.73, .19, .03, 1.17, 1.59, -1.225, m.pink, .01); decal(0, .70, .34, 1.17, 1.59, -1.206);
    decal(5, .45, .22, -.48, 1.29, -.855);
    // Tray and a waffle cone with sculpted soft serve are modeled objects, not billboard art.
    round(.36, .018, .3, .83, 1.548, -1.1, m.rubber, .005);
    this.addCone(mesh, rod, ring, .83, 1.56, -1.1, .43);
    round(.065, .07, .065, -.01, 1.17, -.76, m.chrome, .015);
    rod([-.01, 1.17, -.76], [.04, 1.44, -.65], .015, m.chrome);
    const shifter = mesh(new THREE.SphereGeometry(.043, 24, 16), m.leather, .04, 1.44, -.65); shifter.scale.y = .85;
    this.buildParent = this.root;
    // Rear-view mirror and a tiny swinging cone charm, offset from the racing line.
    rod([.42, 3.015, -1.31], [.42, 2.83, -1.16], .015, m.rubber);
    round(.43, .16, .06, .42, 2.80, -1.145, m.rubber, .022);
    round(.397, .128, .01, .42, 2.80, -1.108, m.glass, .003);
    this.charm = new THREE.Group(); this.charm.position.set(.63, 2.74, -1.12); this.root.add(this.charm);
    rod([0, 0, 0], [0, -.16, 0], .0025, m.thread, this.charm);
    this.addCone(mesh, rod, ring, 0, -.24, 0, .17, this.charm);

    // Bespoke round van wheel: padded rim, stitched seam, polished spokes and cone horn emblem.
    rod([-.48, 1.07, -1.19], [-.48, 1.48, -.9], .041, m.rubber);
    this.wheelMount = new THREE.Group(); this.wheelMount.position.set(-.48, 1.48, -.9); this.wheelMount.scale.setScalar(.92); this.wheelMount.rotation.x = -.16;
    this.root.add(this.wheelMount); this.wheel = new THREE.Group(); this.wheelMount.add(this.wheel);
    ring(.326, .041, 0, 0, 0, m.leather, this.wheel);
    ring(.316, .0018, 0, 0, .0415, m.thread, this.wheel);
    for (let i = 0; i < 104; i++) {
      const a = i / 104 * Math.PI * 2;
      const stitch = box(.008, .002, .002, Math.cos(a) * .316, Math.sin(a) * .316, .042, m.thread, this.wheel); stitch.rotation.z = a + .65;
    }
    for (const a of [-Math.PI / 2, .12, Math.PI - .12]) {
      const spoke = round(.25, .055, .022, Math.cos(a) * .155, Math.sin(a) * .155, -.008, m.chrome, .007, this.wheel); spoke.rotation.z = a;
      const inlay = round(.17, .025, .009, Math.cos(a) * .18, Math.sin(a) * .18, .009, m.pink, .003, this.wheel); inlay.rotation.z = a;
    }
    disk(.113, .04, 0, 0, .016, m.cream, this.wheel); disk(.093, .014, 0, 0, .045, m.pink, this.wheel);
    ring(.096, .003, 0, 0, .054, m.chrome, this.wheel);
    const coneBadge = new THREE.Shape(); coneBadge.moveTo(-.024, .004); coneBadge.lineTo(.024, .004); coneBadge.lineTo(0, -.045); coneBadge.closePath();
    mesh(new THREE.ShapeGeometry(coneBadge), m.thread, 0, 0, .054, this.wheel);
    for (const [x, y, r] of [[-.014, .015, .02], [.013, .016, .02], [0, .032, .016]]) mesh(new THREE.CircleGeometry(r, 20), m.thread, x, y, .054, this.wheel);
    box(.015, .065, .066, 0, .326, 0, m.pink, this.wheel);

    iceCreamCabinDetails(this, { mesh, box, round, rod, ring, disk, decal, screw, materials: m });

    // Both live displays share one small dynamic texture and one material.
    this.canvas = document.createElement("canvas"); this.canvas.width = 1024; this.canvas.height = 512;
    this.ctx = this.canvas.getContext("2d"); this.screenMap = new THREE.CanvasTexture(this.canvas);
    this.screenMap.colorSpace = THREE.SRGBColorSpace; this.screenMap.generateMipmaps = false; this.screenMap.minFilter = THREE.LinearFilter;
    this.screenMaterial = new THREE.MeshBasicMaterial({ map: this.screenMap, toneMapped: false });
    this.screens = [];
    for (const [index, w, h, x, y, z] of [[0, .31, .155, -.48, 1.735, -1.096], [1, .506, .15, .48, 1.47, -.821]]) {
      const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (index + uv.getX(i)) / 2, 1 - (1 - uv.getY(i)) * (index ? 152 : 256) / 512);
      this.screens.push(mesh(g, this.screenMaterial, x, y, z, this.dashboard));
    }
    this.screen = this.screens[0];
    this.batchStatic(this.dashboard, new Set(this.screens)); this.batchStatic(this.root); this.batchStatic(this.wheel); this.batchStatic(this.charm);
    this.readout = drivingReadout(0); this.drawDisplay(3, 1, false, false, 0);
    this.time = 0;
  }

  addCone(mesh, rod, ring, x, y, z, scale, parent = this.buildParent || this.root) {
    const m = this.materials, cone = new THREE.Group(); cone.position.set(x, y, z); cone.scale.setScalar(scale); parent.add(cone);
    mesh(new THREE.ConeGeometry(.11, .34, 24), m.waffle, 0, .17, 0, cone).rotation.z = Math.PI;
    for (let row = 0; row < 7; row++) {
      const h = .09 + row * .035, r = h / .34 * .11;
      ring(r, .0025, 0, h, 0, m.cream, cone).rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 14; i++) {
      const a = i * Math.PI * 2 / 14;
      rod([Math.cos(a) * .018, .05, Math.sin(a) * .018], [Math.cos(a + .65) * .108, .33, Math.sin(a + .65) * .108], .003, m.cream, cone);
    }
    const path = [];
    for (let i = 0; i <= 90; i++) {
      const t = i / 90, a = t * Math.PI * 7, radius = .091 * (1 - t);
      path.push(new THREE.Vector3(Math.cos(a) * radius, .35 + t * .21, Math.sin(a) * radius));
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 90, .027, 8, false), m.thread, 0, 0, 0, cone);
    this.batchStatic(cone);
  }

  batchStatic(parent, exclude = new Set()) {
    const groups = new Map();
    for (const part of [...parent.children]) {
      if (!part.isMesh || exclude.has(part)) continue;
      part.updateMatrix(); const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone(); g.applyMatrix4(part.matrix);
      if (!groups.has(part.material)) groups.set(part.material, []);
      groups.get(part.material).push(g); part.geometry.dispose(); parent.remove(part);
    }
    for (const [material, list] of groups) {
      const merged = mergeGeometries(list); list.forEach(g => g.dispose());
      parent.add(new THREE.Mesh(merged, material));
    }
  }

  drawDisplay(health, lap, brake, throttle, boost, maxHealth = 3) {
    const c = this.ctx, data = this.readout;
    c.fillStyle = "#101d22"; c.fillRect(0, 0, 1024, 512);
    c.textAlign = "center"; c.fillStyle = "#b3d9cd"; c.font = "600 22px sans-serif";
    c.fillText("NEON CREAM / 07", 256, 33); c.fillStyle = "#f8f1e7"; c.font = "700 114px monospace";
    c.fillText(String(data.speed).padStart(3, "0"), 227, 143);
    c.fillStyle = "#b6d8d1"; c.font = "600 25px sans-serif"; c.fillText(data.gear, 410, 121);
    c.font = "600 19px sans-serif"; c.fillText("KM/H", 227, 169);
    c.fillStyle = brake ? "#ffbc9e" : boost > 0 ? "#f9abd6" : "#a9e5ce";
    c.font = "700 21px sans-serif"; c.fillText(brake ? "FRENO" : boost > 0 ? "TURBO" : throttle ? "EN RUTA" : "LISTO", 256, 208);
    c.textAlign = "left"; c.fillStyle = "#8fa8ab"; c.font = "500 18px sans-serif"; c.fillText(`VUELTA ${Math.min(lap, 3)} / 3`, 38, 242);
    for (let i = 0; i < maxHealth; i++) { c.fillStyle = i < health ? "#f5a7cd" : "#34414b"; c.fillRect(345 + i * 26, 228, 19, 9); }
    c.fillStyle = "#f5b0cf"; c.font = "600 18px sans-serif"; c.fillText("CADENA DE FRÍO", 539, 28);
    c.fillStyle = "#c3f6e6"; c.font = "500 72px monospace"; c.fillText("-18°", 539, 103);
    c.fillStyle = "#a5ccc6"; c.font = "600 14px sans-serif"; c.fillText("CONSERVACIÓN", 767, 66);
    c.fillStyle = "#a4ebca"; c.beginPath(); c.arc(773, 89, 4, 0, Math.PI * 2); c.fill();
    c.font = "500 14px sans-serif"; c.fillText("SISTEMA ACTIVO", 786, 94);
    c.fillStyle = "#324f56"; c.fillRect(539, 123, 449, 2);
    c.fillStyle = "#b591a5"; c.font = "500 11px sans-serif"; c.fillText("NEON CREAM  /  UNIDAD FRIGORÍFICA", 539, 141);
    this.screenMap.needsUpdate = true;
  }

  update(dt, position, heading, { speed, steering, throttle, brake, health, lap, boost = 0, maxHealth = 3 }) {
    this.root.position.copy(position); this.root.position.y -= .36; this.root.rotation.y = heading;
    this.time += dt;
    this.wheel.rotation.z = THREE.MathUtils.damp(this.wheel.rotation.z, -steering * 1.7, 14, dt);
    this.charm.rotation.z = THREE.MathUtils.damp(this.charm.rotation.z, steering * .14 + Math.sin(this.time * 3) * Math.min(Math.abs(speed) / 600, .04), 5, dt);
    this.readout = drivingReadout(speed, throttle);
    this.needles[0].rotation.z = THREE.MathUtils.damp(this.needles[0].rotation.z, (135 - Math.min(this.readout.speed / 160, 1) * 270) * Math.PI / 180, 12, dt);
    this.needles[1].rotation.z = THREE.MathUtils.damp(this.needles[1].rotation.z, (135 - this.readout.revs * 270) * Math.PI / 180, 12, dt);
    const key = [this.readout.speed, this.readout.gear, health, maxHealth, lap, brake, throttle, boost > 0].join("/");
    this.displayElapsed = (this.displayElapsed || 0) + dt;
    if (this.root.visible && key !== this.displayKey && (!this.displayKey || this.displayElapsed >= (this.displayInterval || .05))) {
      this.displayElapsed = 0; this.displayKey = key; this.drawDisplay(health, lap, brake, throttle, boost, maxHealth);
    }
  }

  reset() {
    this.wheel.rotation.z = this.charm.rotation.z = this.time = 0; this.displayKey = null; this.root.visible = false;
    for (const needle of this.needles) needle.rotation.z = Math.PI * .75;
  }
  dispose() {
    const geometries = new Set(); this.root.traverse(part => { if (part.geometry) geometries.add(part.geometry); });
    geometries.forEach(g => g.dispose()); Object.values(this.materials).forEach(m => m.dispose());
    Object.values(this.textures).forEach(t => t.dispose()); this.environment.dispose(); this.screenMaterial.dispose(); this.screenMap.dispose();
    this.root.removeFromParent();
  }
}
