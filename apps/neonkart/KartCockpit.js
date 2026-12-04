import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { buildSteeringWheel, wheelTextures } from "./steeringWheel.js";
import { cockpitTextures, addCockpitDetails } from "./cockpitFinishes.js";
import { WheelLeds } from "./WheelLeds.js";

const clamp = THREE.MathUtils.clamp;

export function drivingReadout(speed, throttle = false) {
  const velocity = Math.abs(speed);
  const gear = speed < -.35 ? "R" : velocity < .35 ? "N" : String(Math.min(3, 1 + Math.floor(velocity / 11)));
  return { speed: Math.round(velocity * 3.6), gear,
    revs: clamp(.16 + (velocity % 11) / 15 + (throttle ? .18 : 0), .12, 1) };
}

// Actual cockpit geometry fixed to the chassis, so looking around moves the head,
// not the dashboard. The outer driver model is hidden only in this view.
export class KartCockpit {
  constructor(scene, renderer) {
    this.root = new THREE.Group(); this.root.name = "NeonKart / cockpit"; this.root.visible = false;
    scene.add(this.root);
    this.finishMaps = cockpitTextures(renderer.capabilities.getMaxAnisotropy());
    this.wheelMaps = wheelTextures();
    this.materials = {
      carbon: new THREE.MeshPhysicalMaterial({ color: 0x929494, map: this.finishMaps.carbon,
        bumpMap: this.finishMaps.relief, bumpScale: .001, roughnessMap: this.finishMaps.roughness,
        roughness: .64, metalness: .32, clearcoat: .42, clearcoatRoughness: .3 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x202224, map: this.wheelMaps.metal, roughness: .35, metalness: .78 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x070809, roughness: .6, metalness: .2 }),
      leather: new THREE.MeshPhysicalMaterial({ color: 0x1a1b1c, bumpMap: this.wheelMaps.leather, bumpScale: .0018,
        roughness: .63, metalness: .02, clearcoat: .13, clearcoatRoughness: .65 }),
      alloy: new THREE.MeshPhysicalMaterial({ color: 0x393b3e, map: this.wheelMaps.metal, roughness: .31, metalness: .9, clearcoat: .25 }),
      fastener: new THREE.MeshStandardMaterial({ color: 0x7a8083, map: this.wheelMaps.metal, roughness: .36, metalness: .9 }),
      thread: new THREE.MeshStandardMaterial({ color: 0x59615f, roughness: .92 }),
      cyan: new THREE.MeshBasicMaterial({ color: 0x5dcabe, toneMapped: false }),
      amber: new THREE.MeshBasicMaterial({ color: 0xc99853, toneMapped: false }),
      labels: new THREE.MeshBasicMaterial({ map: this.finishMaps.labels, transparent: true, alphaTest: .03, depthWrite: false, toneMapped: false }),
    };
    // Local reflection probe affects only this cockpit, not the reused city.
    const environment = document.createElement("canvas"); environment.width = 256; environment.height = 128;
    const ec = environment.getContext("2d"), gradient = ec.createLinearGradient(0, 0, 0, 128);
    gradient.addColorStop(0, "#929596"); gradient.addColorStop(.45, "#181a1b");
    gradient.addColorStop(.5, "#686e70"); gradient.addColorStop(.63, "#141617"); gradient.addColorStop(1, "#030404");
    ec.fillStyle = gradient; ec.fillRect(0, 0, 256, 128);
    for (const x of [32, 144, 210]) {
      const light = ec.createLinearGradient(x - 12, 0, x + 12, 0);
      light.addColorStop(0, "#555a5d"); light.addColorStop(.5, "#eff0e8"); light.addColorStop(1, "#555a5d");
      ec.fillStyle = light; ec.fillRect(x - 12, 22, 24, 28);
    }
    const envTexture = new THREE.CanvasTexture(environment); envTexture.colorSpace = THREE.SRGBColorSpace;
    envTexture.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(renderer); this.environment = pmrem.fromEquirectangular(envTexture);
    pmrem.dispose(); envTexture.dispose();
    for (const material of Object.values(this.materials)) if (material.isMeshStandardMaterial) {
      material.envMap = this.environment.texture; material.envMapIntensity = .72;
    }
    const box = (w, h, d, x, y, z, material, parent = this.root) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z); parent.add(mesh); return mesh;
    };
    const panel = (w, h, d, x, y, z, material, radius = .035) => {
      const shape = new THREE.Shape(), a = w / 2, b = h / 2, r = Math.min(radius, h * .22);
      shape.moveTo(-a + r, -b); shape.lineTo(a - r, -b); shape.quadraticCurveTo(a, -b, a, -b + r);
      shape.lineTo(a, b - r); shape.quadraticCurveTo(a, b, a - r, b); shape.lineTo(-a + r, b);
      shape.quadraticCurveTo(-a, b, -a, b - r); shape.lineTo(-a, -b + r); shape.quadraticCurveTo(-a, -b, -a + r, -b);
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, steps: 1, curveSegments: 4 });
      geometry.translate(0, 0, -d / 2);
      const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); this.root.add(mesh); return mesh;
    };
    const { carbon, metal, dark, leather, cyan } = this.materials;
    // Layered carbon fairing, anodized edging and bolted instrument binnacle.
    panel(1.66, .19, .54, 0, 1.12, -1.16, carbon);
    // Continuous tub and front fairing keep the driver seated inside a vehicle.
    panel(1.48, .14, 1.65, 0, .5, -.3, dark);
    panel(1.5, .22, .7, 0, .87, -1.57, carbon);
    for (const side of [-1, 1]) {
      panel(.2, .42, 1.7, side * .72, .68, -.38, carbon);
      panel(.19, .08, 1.6, side * .72, .92, -.38, leather);
      box(.008, .005, 1.25, side * .725, .967, -.35, cyan);
      box(.012, .005, .42, side * .6, .99, -1.6, cyan);
    }
    panel(1.7, .035, .56, 0, 1.21, -1.16, leather);
    panel(.89, .38, .15, 0, 1.42, -1.2, dark);
    panel(.85, .34, .02, 0, 1.42, -1.112, metal);
    panel(.81, .3, .018, 0, 1.42, -1.094, dark);
    for (const side of [-1, 1]) {
      const cheek = panel(.37, .19, .58, side * .65, 1.17, -1.17, carbon);
      cheek.rotation.z = -side * .09;
      box(.22, .004, .009, side * .65, 1.275, -.875, cyan);
      const rail = box(.075, .17, 1.25, side * .78, .74, -.39, metal);
      rail.rotation.x = -.1;
      box(.17, .13, 1.05, side * .7, .82, -.52, carbon);
    }
    addCockpitDetails(this.root, this.materials);
    for (const x of [-.414, .414]) for (const y of [1.275, 1.565]) {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .008, 6), metal);
      screw.rotation.x = Math.PI / 2; screw.position.set(x, y, -1.095); this.root.add(screw);
    }
    // Low-profile leather/alloy wheel; the road remains the dominant part of the view.
    const column = new THREE.Mesh(new THREE.CylinderGeometry(.033, .045, .48, 16), dark);
    column.rotation.x = Math.PI / 2; column.position.set(0, .98, -1.03); this.root.add(column);
    this.wheelMount = new THREE.Group(); this.wheelMount.position.set(0, .99, -.84); this.wheelMount.rotation.x = -.2;
    this.wheelMount.scale.setScalar(.9); this.root.add(this.wheelMount);
    this.wheel = buildSteeringWheel(this.materials); this.wheelMount.add(this.wheel);
    this.wheelLeds = new WheelLeds(this.wheel, this.materials.dark);

    this.canvas = document.createElement("canvas"); this.canvas.width = 1024; this.canvas.height = 384;
    this.ctx = this.canvas.getContext("2d"); this.screenMap = new THREE.CanvasTexture(this.canvas);
    this.screenMap.colorSpace = THREE.SRGBColorSpace;
    this.screenMap.generateMipmaps = false; this.screenMap.minFilter = THREE.LinearFilter;
    this.screenMaterial = new THREE.MeshBasicMaterial({ map: this.screenMap, toneMapped: false });
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(.785, .294), this.screenMaterial);
    this.screen.position.set(0, 1.42, -1.068); this.root.add(this.screen);
    // Batch static trim and stitches by material instead of dozens of draw calls.
    for (const parent of [this.root, this.wheel]) {
      const groups = new Map();
      for (const mesh of [...parent.children]) {
        if (!mesh.isMesh || mesh === this.screen) continue;
        mesh.updateMatrix();
        const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        geometry.applyMatrix4(mesh.matrix);
        if (!groups.has(mesh.material)) groups.set(mesh.material, []);
        groups.get(mesh.material).push(geometry); mesh.geometry.dispose(); parent.remove(mesh);
      }
      for (const [material, geometries] of groups) {
        const merged = mergeGeometries(geometries); geometries.forEach(g => g.dispose());
        parent.add(new THREE.Mesh(merged, material));
      }
    }
    this.readout = drivingReadout(0); this.drawDisplay(this.readout, 3, 1, false, false);
  }

  drawDisplay(data, health, lap, braking, throttle, boost = 0, maxHealth = 3) {
    const c = this.ctx, w = this.canvas.width, h = this.canvas.height;
    c.fillStyle = "#030606"; c.fillRect(0, 0, w, h);
    const glow = c.createLinearGradient(0, 0, w, h); glow.addColorStop(0, "#10201f"); glow.addColorStop(1, "#05090a");
    c.fillStyle = glow; c.fillRect(6, 6, w - 12, h - 12);
    c.strokeStyle = "#3b6a76"; c.lineWidth = 2; c.strokeRect(12, 12, w - 24, h - 24);
    c.textAlign = "left"; c.fillStyle = "#81c7cc"; c.font = "bold 26px sans-serif";
    c.fillText("NEONKART   /   DRIVE 01", 35, 53);
    c.textAlign = "right"; c.fillText(`LAP 0${Math.min(lap, 3)} / 03`, 985, 53);
    for (let i = 0; i < 24; i++) {
      c.fillStyle = i / 24 < data.revs ? (i > 20 ? "#ff719b" : i > 16 ? "#ffca83" : "#73eee5") : "#24414b";
      c.fillRect(36 + i * 40, 77, 31, 15);
    }
    c.textAlign = "right"; c.fillStyle = "#efffff"; c.font = "bold 214px monospace";
    c.fillText(String(data.speed).padStart(3, "0"), 536, 287);
    c.textAlign = "left"; c.fillStyle = "#7fd9da"; c.font = "bold 28px sans-serif"; c.fillText("KM/H", 559, 274);
    c.fillStyle = "#0a1416"; c.fillRect(747, 119, 226, 183);
    c.strokeStyle = "#4f8187"; c.strokeRect(747, 119, 226, 183);
    c.textAlign = "center"; c.fillStyle = data.gear === "R" ? "#ffb57c" : "#a2fbef";
    c.font = "bold 112px monospace"; c.fillText(data.gear, 860, 253);
    c.font = "bold 21px sans-serif"; c.fillStyle = "#8cbdc7"; c.fillText("GEAR / AUTO", 860, 149);
    c.fillStyle = "#223d48"; c.fillRect(35, 315, 952, 2);
    c.textAlign = "left"; c.font = "bold 23px sans-serif";
    c.fillStyle = braking ? "#ffbd88" : throttle ? "#84f3da" : "#9cbecb";
    c.fillText(braking ? "BRAKE" : throttle ? "THROTTLE" : "READY", 36, 354);
    c.fillStyle = "#8bbbc4"; c.fillText("ENERGY", 419, 354);
    for (let i = 0; i < maxHealth; i++) { c.fillStyle = i < health ? "#f677b2" : "#2f414e"; c.fillRect(540 + i * 29, 335, 21, 17); }
    c.textAlign = "right"; c.fillStyle = "#8bbbc4"; c.fillText(boost > 0 ? `TURBO ${boost.toFixed(1)}s` : "NEONBOY", 984, 354);
    // A restrained glass edge highlight, without obscuring the digital readout.
    c.strokeStyle = "rgba(232,255,249,.1)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(20, 112); c.lineTo(20, 20); c.lineTo(425, 20); c.stroke();
    this.screenMap.needsUpdate = true;
  }

  update(dt, position, heading, { speed, steering, throttle, brake, health, lap, boost = 0, maxHealth = 3 }) {
    this.root.position.copy(position); this.root.position.y -= .36; this.root.rotation.y = heading;
    this.wheel.rotation.z = THREE.MathUtils.damp(this.wheel.rotation.z, -steering * 1.7, 14, dt);
    this.readout = drivingReadout(speed, throttle);
    this.wheelLeds.update(dt, { ...this.readout, boost, brake });
    const key = [this.readout.speed, this.readout.gear, Math.round(this.readout.revs * 24), health, maxHealth, lap, brake, throttle, Math.ceil(boost * 10)].join("/");
    this.displayElapsed = (this.displayElapsed || 0) + dt;
    if (this.root.visible && key !== this.displayKey && (!this.displayKey || this.displayElapsed >= (this.displayInterval || .05))) {
      this.displayElapsed = 0; this.displayKey = key; this.drawDisplay(this.readout, health, lap, brake, throttle, boost, maxHealth);
    }
  }

  reset() { this.wheel.rotation.z = 0; this.wheelLeds.reset(); this.displayKey = null; this.root.visible = false; }
  dispose() {
    const geometries = new Set(); this.root.traverse(node => { if (node.geometry) geometries.add(node.geometry); });
    geometries.forEach(g => g.dispose()); Object.values(this.materials).forEach(m => m.dispose());
    Object.values(this.wheelMaps).forEach(texture => texture.dispose());
    this.environment.dispose(); this.screenMaterial.dispose(); this.screenMap.dispose();
    Object.values(this.finishMaps).forEach(texture => texture.dispose()); this.wheelLeds.dispose(); this.root.removeFromParent();
  }
}
