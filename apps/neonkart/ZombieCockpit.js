import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { drivingReadout } from './KartCockpit.js';
import { cabinPanelUv } from './iceCreamSurfaceMaps.js';
import { zombieCabinMaterials } from './zombieCabinMaterials.js';

export const ZOMBIE_SEAT = Object.freeze({ x: -.52, y: 1.53, z: .46 });

// A closed vintage hearse, mounted to the chassis and independent of the open kart cabin.
export class ZombieCockpit {
  constructor(scene, renderer) {
    this.root = new THREE.Group(); this.root.name = 'Zombie / Último Viaje / interior'; this.root.visible = false;
    this.seat = ZOMBIE_SEAT; this.scene = scene; scene.add(this.root);
    Object.assign(this, zombieCabinMaterials(renderer));
    const m = this.materials;
    const mesh = (geometry, material, x = 0, y = 0, z = 0, parent = this.root) => {
      const part = new THREE.Mesh(geometry, material); part.position.set(x, y, z); parent.add(part); return part;
    };
    const box = (w, h, d, x, y, z, mat, parent = this.root) => mesh(cabinPanelUv(new THREE.BoxGeometry(w, h, d), mat.userData.cabinDensity || 2), mat, x, y, z, parent);
    const round = (w, h, d, x, y, z, mat, r = .02, parent = this.root) =>
      mesh(cabinPanelUv(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3)), mat.userData.cabinDensity || 2), mat, x, y, z, parent);
    const rod = (a, b, radius, mat, parent = this.root) => {
      const from = new THREE.Vector3(...a), delta = new THREE.Vector3(...b).sub(from);
      const part = mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), radius < .007 ? 6 : 12), mat, 0, 0, 0, parent);
      part.position.copy(from).addScaledVector(delta, .5); part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()); return part;
    };
    const ring = (r, tube, x, y, z, mat, parent = this.root) => mesh(new THREE.TorusGeometry(r, tube, tube > .02 ? 12 : 6, 64), mat, x, y, z, parent);
    const disk = (r, depth, x, y, z, mat, parent = this.root) => {
      const part = mesh(new THREE.CylinderGeometry(r, r, depth, 48), mat, x, y, z, parent); part.rotation.x = Math.PI / 2; return part;
    };
    const decal = (id, w, h, x, y, z, parent = this.root) => {
      const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (id % 4 + uv.getX(i)) / 4, 1 - (Math.floor(id / 4) + 1 - uv.getY(i)) / 4);
      return mesh(geo, m.atlas, x, y, z, parent);
    };
    const screw = (x, y, z) => {
      disk(.008, .004, x, y, z, m.brass); box(.009, .0017, .001, x, y, z + .0025, m.rubber);
    };

    // Broad padded dash, recessed walnut fascia and thin patinated metal edging.
    round(3.17, .31, .70, 0, 1.16, -1.43, m.paint, .07);
    round(3.13, .115, .74, 0, 1.363, -1.46, m.pad, .04);
    round(3.08, .28, .065, 0, 1.17, -1.045, m.rubber, .035);
    round(3.02, .247, .045, 0, 1.17, -1.00, m.wood, .022);
    rod([-1.48, 1.31, -.975], [1.48, 1.31, -.975], .007, m.brass);
    rod([-1.48, 1.027, -.975], [1.48, 1.027, -.975], .007, m.brass);
    round(3.02, .20, .20, 0, .91, -1.22, m.pad, .04);
    box(3.05, .09, 3.2, 0, .42, -.12, m.floor);
    box(3.04, .6, .12, 0, .77, -1.73, m.rubber);
    round(.38, .27, 1.7, .13, .60, -.1, m.floor, .06);

    // Body pillars, window gaskets, real doors and period crank handles.
    for (const side of [-1, 1]) {
      rod([side * 1.53, 1.39, -1.73], [side * 1.38, 2.64, -1.39], .068, m.paint);
      rod([side * 1.46, 1.42, -1.71], [side * 1.31, 2.61, -1.38], .016, m.rubber);
      rod([side * 1.52, 1.47, -1.60], [side * 1.52, 1.47, 1.32], .02, m.chrome);
      round(.15, .86, 2.9, side * 1.59, .96, -.08, m.paint, .045);
      round(.04, .62, 2.47, side * 1.502, 1.00, .02, m.pad, .018);
      round(.025, .32, 1.62, side * 1.476, 1.01, .12, m.leather, .01);
      for (let i = 0; i < 15; i++) {
        const z = -.61 + i * .104;
        round(.032, .30, .079, side * 1.461, 1.01, z, m.leather, .014);
        rod([side * 1.439, .875, z - .039], [side * 1.439, 1.14, z - .039], .0018, m.thread);
      }
      round(.04, .11, 2.35, side * 1.469, 1.315, .04, m.wood, .016);
      round(.19, .08, .71, side * 1.39, 1.205, .05, m.pad, .02);
      rod([side * 1.29, 1.235, -.25], [side * 1.29, 1.235, .33], .0035, m.thread);
      const crank = disk(.029, .03, side * 1.421, 1.205, -.62, m.chrome); crank.rotation.set(0, 0, Math.PI / 2);
      rod([side * 1.395, 1.205, -.62], [side * 1.395, 1.10, -.51], .011, m.chrome);
      const handle = mesh(new THREE.SphereGeometry(.027, 16, 12), m.ivory, side * 1.373, 1.10, -.51); handle.scale.set(.6, 1, 1);
      rod([side * 1.42, 1.37, -.32], [side * 1.42, 1.37, -.10], .014, m.chrome);
      round(.08, 1.14, .10, side * 1.53, 2.01, .96, m.paint);
      round(.075, .1, 2.55, side * 1.44, 2.65, -.02, m.pad);
      // Gathered fabric at the rear edge of each side window, away from the road.
      const curtain = new THREE.PlaneGeometry(.47, 1.04, 32, 18), p = curtain.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = (p.getX(i) + .235) / .47, v = (p.getY(i) + .52) / 1.04;
        p.setZ(i, Math.sin(u * Math.PI * 14) * (.014 + .021 * Math.abs(v - .45)));
        p.setX(i, p.getX(i) * (.65 + .35 * Math.abs(v - .45) * 2));
        if (v < .03) p.setY(i, p.getY(i) + Math.sin(u * 19) * .018);
      }
      curtain.computeVertexNormals();
      const drape = mesh(curtain, m.curtain, side * 1.45, 2.05, 1.03); drape.rotation.y = side * Math.PI / 2;
      rod([side * 1.43, 2.60, .73], [side * 1.43, 2.60, 1.3], .009, m.brass);
      rod([side * 1.407, 1.97, .88], [side * 1.407, 1.97, 1.18], .011, m.brass);
      rod([side * 1.4, 1.97, 1.09], [side * 1.4, 1.83, 1.13], .004, m.brass);
      mesh(new THREE.ConeGeometry(.017, .075, 10), m.brass, side * 1.4, 1.81, 1.13);
    }

    // Upholstered roof with transverse seams, visor, mirror and lower windshield wipers.
    round(3.0, .13, 3.0, 0, 2.73, -.05, m.paint, .06);
    round(2.79, .025, 2.75, 0, 2.65, -.02, m.cloth, .01);
    for (const z of [-.8, -.3, .2, .7, 1.2]) rod([-1.37, 2.626, z], [1.37, 2.626, z], .004, m.thread);
    rod([-1.35, 2.62, -1.43], [1.35, 2.62, -1.43], .023, m.rubber);
    rod([-1.48, 1.43, -1.76], [1.48, 1.43, -1.76], .022, m.rubber);
    for (const x of [-.72, .73]) {
      const visor = round(.68, .19, .055, x, 2.55, -1.31, m.pad, .018); visor.rotation.x = -.16;
      rod([x - .26, 2.63, -1.34], [x + .26, 2.63, -1.34], .011, m.brass);
      rod([x - .28, 1.45, -1.79], [x + .12, 1.48, -1.79], .010, m.chrome);
      rod([x - .04, 1.49, -1.79], [x + .48, 1.51, -1.79], .013, m.rubber);
      for (let i = 0; i < 16; i++) box(.018, .005, .075, x - .24 + i * .033, 1.423, -1.59, m.rubber);
    }
    rod([.22, 2.64, -1.3], [.22, 2.43, -1.14], .015, m.chrome);
    round(.48, .17, .045, .22, 2.41, -1.125, m.chrome, .025);
    round(.444, .135, .012, .22, 2.41, -1.095, m.glass, .016);
    // Borrow the existing driver-camera target; the mirror needs no extra scene render.
    this.mirrorMaterial = new THREE.MeshBasicMaterial({ color: 0xbfcab6, toneMapped: false });
    const mirrorGeometry = new THREE.PlaneGeometry(.433, .124), mirrorUv = mirrorGeometry.attributes.uv;
    for (let i = 0; i < mirrorUv.count; i++) mirrorUv.setXY(i, 1 - mirrorUv.getX(i), .29 + mirrorUv.getY(i) * .42);
    this.mirror = mesh(mirrorGeometry, this.mirrorMaterial, .22, 2.41, -1.087);
    this.mirror.visible = false;
    this.charm = new THREE.Group(); this.charm.position.set(.42, 2.36, -1.11); this.root.add(this.charm);
    rod([0, 0, 0], [0, -.19, 0], .0022, m.brass, this.charm);
    round(.085, .125, .009, 0, -.24, 0, m.ivory, .01, this.charm);
    decal(9, .11, .11, 0, -.24, .006, this.charm);

    // Pleated leather bench and a wood/glass partition behind the two front seats.
    for (const x of [-.65, .78]) {
      round(1.0, .21, .87, x, .67, .68, m.pad, .07);
      round(.92, .12, .77, x, .81, .63, m.leather, .045);
      round(1.02, .99, .22, x, 1.23, 1.10, m.pad, .05);
      for (let i = 0; i < 9; i++) {
        const px = x - .4 + i * .1;
        round(.088, .79, .065, px, 1.25, .957, m.leather, .021);
        rod([px - .044, .9, .917], [px - .044, 1.6, .917], .0018, m.thread);
      }
      rod([x - .44, 1.68, .95], [x + .44, 1.68, .95], .005, m.thread);
    }
    round(3.0, 1.7, .10, 0, 1.52, 1.48, m.wood, .025);
    round(2.45, .60, .02, 0, 2.05, 1.411, m.rubber, .018);
    round(2.36, .51, .012, 0, 2.05, 1.395, m.glass, .01);
    for (const x of [-.79, 0, .79]) rod([x, 1.78, 1.382], [x, 2.32, 1.382], .009, m.brass);

    // Four deep-set analog clocks, with independent animated speed/rev needles.
    round(1.24, .47, .20, -.52, 1.455, -1.16, m.pad, .08);
    round(1.18, .405, .038, -.52, 1.45, -1.04, m.chrome, .045);
    round(1.145, .37, .025, -.52, 1.45, -1.015, m.wood, .04);
    this.needles = [];
    for (const [index, x, y, r] of [[0, -.78, 1.47, .149], [1, -.37, 1.47, .149], [2, .24, 1.185, .074], [3, .45, 1.185, .074]]) {
      const z = index < 2 ? -.98 : -.96;
      disk(r + .016, .036, x, y, z - .008, m.rubber);
      ring(r + .005, .007, x, y, z + .014, m.brass);
      ring(r - .006, .003, x, y, z + .018, m.chrome);
      decal(index, r * 2, r * 2, x, y, z + .012);
      const needle = new THREE.Group(); needle.position.set(x, y, z + .023); this.root.add(needle);
      const shape = new THREE.Shape(); shape.moveTo(-.003, -r * .17); shape.lineTo(.003, -r * .17); shape.lineTo(.0013, r * .77); shape.lineTo(0, r * .88); shape.lineTo(-.0013, r * .77); shape.closePath();
      mesh(new THREE.ShapeGeometry(shape), m.needle, 0, 0, 0, needle);
      disk(r * .065, .004, 0, 0, .003, m.brass, needle);
      needle.rotation.z = index === 2 ? -.72 : index === 3 ? -.08 : Math.PI * .75;
      if (index < 2) this.needles.push(needle);
      this.batchStatic(needle);
    }
    for (const x of [-1.05, .01]) for (const y of [1.31, 1.59]) screw(x, y, -.99);
    // Center radio, slatted speaker and tactile pull knobs. No generic kart screen.
    round(.59, .35, .065, .48, 1.50, -1.27, m.chrome, .035);
    round(.56, .32, .025, .48, 1.50, -1.221, m.wood, .028);
    round(.355, .14, .015, .48, 1.565, -1.20, m.rubber, .012);
    decal(4, .35, .35, .48, 1.475, -1.189);
    for (let i = 0; i < 9; i++) box(.023, .067, .005, .34 + i * .034, 1.405, -1.2, m.rubber);
    for (const x of [.255, .705]) { disk(.036, .025, x, 1.51, -1.18, m.brass); disk(.026, .018, x, 1.51, -1.158, m.ivory); }
    for (const x of [-1.3, -.03, .8]) {
      disk(.024, .018, x, 1.17, -.947, m.brass); disk(.019, .03, x, 1.17, -.92, m.ivory);
    }
    round(.64, .206, .034, 1.13, 1.17, -.965, m.pad, .025);
    round(.60, .17, .025, 1.13, 1.17, -.94, m.wood, .019);
    round(.102, .016, .014, 1.13, 1.23, -.92, m.chrome, .004);
    decal(5, .59, .40, 1.13, 1.48, -1.30);
    decal(6, .54, .22, .40, 1.02, -.94);
    // Gated floor shifter and a worn ribbed pedal set.
    round(.23, .065, .30, .18, .75, -.44, m.rubber, .025);
    for (let i = 0; i < 5; i++) ring(.07 - i * .008, .006, .18, .78 + i * .016, -.44, m.pad).rotation.x = Math.PI / 2;
    rod([.18, .84, -.44], [.27, 1.11, -.32], .013, m.chrome);
    const shifter = mesh(new THREE.SphereGeometry(.043, 24, 16), m.ivory, .27, 1.12, -.32); shifter.scale.y = 1.15;
    for (const x of [-.91, -.65, -.38]) {
      rod([x, .5, -1.44], [x, .7, -1.15], .017, m.chrome);
      const pedal = round(.11, .14, .035, x, .68, -1.12, m.rubber, .01); pedal.rotation.x = -.4;
      for (let i = 0; i < 4; i++) rod([x - .04, .64 + i * .024, -1.095], [x + .04, .64 + i * .024, -1.095], .003, m.chrome);
    }

    // Thin ivory wheel, concentric horn ring and engraved skull medallion.
    rod([-.52, .98, -1.19], [-.52, 1.235, -.60], .038, m.paint);
    this.wheelMount = new THREE.Group(); this.wheelMount.position.set(-.52, 1.235, -.60); this.wheelMount.rotation.x = -.14; this.root.add(this.wheelMount);
    this.wheel = new THREE.Group(); this.wheelMount.add(this.wheel);
    ring(.316, .026, 0, 0, 0, m.ivory, this.wheel);
    ring(.316, .002, 0, 0, .026, m.brass, this.wheel);
    ring(.235, .008, 0, 0, .025, m.chrome, this.wheel);
    for (const a of [-Math.PI / 2, .12, Math.PI - .12]) {
      for (const offset of [-.012, .012]) rod([Math.cos(a) * .06 - Math.sin(a) * offset, Math.sin(a) * .06 + Math.cos(a) * offset, 0], [Math.cos(a) * .293 - Math.sin(a) * offset, Math.sin(a) * .293 + Math.cos(a) * offset, -.004], .008, m.chrome, this.wheel);
    }
    disk(.09, .04, 0, 0, .018, m.brass, this.wheel); disk(.075, .014, 0, 0, .044, m.paint, this.wheel);
    ring(.077, .003, 0, 0, .052, m.chrome, this.wheel); decal(7, .157, .157, 0, 0, .053, this.wheel);
    // Hairline age marks on the rim are geometry, keeping the ivory from looking factory-new.
    for (const a of [.5, 1.1, 2.65, 3.8, 5.5]) rod([Math.cos(a) * .300, Math.sin(a) * .300, .022], [Math.cos(a + .012) * .331, Math.sin(a + .012) * .331, .019], .0009, m.brass, this.wheel);
    rod([-.57, 1.20, -.78], [-.87, 1.23, -.73], .008, m.chrome);
    round(.06, .026, .035, -.89, 1.23, -.73, m.ivory, .006);
    // Live odometer: a small mechanical-style readout under the physical clocks.
    this.canvas = document.createElement('canvas'); this.canvas.width = 512; this.canvas.height = 64;
    this.ctx = this.canvas.getContext('2d'); this.screenMap = new THREE.CanvasTexture(this.canvas);
    this.screenMap.colorSpace = THREE.SRGBColorSpace; this.screenMap.generateMipmaps = false; this.screenMap.minFilter = THREE.LinearFilter;
    this.screenMaterial = new THREE.MeshBasicMaterial({ map: this.screenMap, toneMapped: false });
    this.screen = mesh(new THREE.PlaneGeometry(.42, .0525), this.screenMaterial, -.57, 1.29, -.978);
    const lamp = new THREE.PointLight(0xd0dabb, 1.3, 3.6, 2); lamp.position.set(-.25, 2.22, .22); this.root.add(lamp);
    this.batchStatic(this.root, new Set([this.screen, this.mirror])); this.batchStatic(this.wheel); this.batchStatic(this.charm);
    this.readout = drivingReadout(0); this.time = 0; this.drawDisplay(3, 1, false, 0, 3);
  }

  batchStatic(parent, exclude = new Set()) {
    const groups = new Map();
    for (const part of [...parent.children]) {
      if (!part.isMesh || exclude.has(part)) continue;
      part.updateMatrix(); const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone(); geometry.applyMatrix4(part.matrix);
      if (!groups.has(part.material)) groups.set(part.material, []);
      groups.get(part.material).push(geometry); part.geometry.dispose(); parent.remove(part);
    }
    for (const [material, list] of groups) {
      const merged = mergeGeometries(list); list.forEach(g => g.dispose()); parent.add(new THREE.Mesh(merged, material));
    }
  }

  setMirrorTexture(texture, enabled) {
    this.mirror.visible = Boolean(enabled && texture);
    if (texture && this.mirrorMaterial.map !== texture) {
      this.mirrorMaterial.map = texture; this.mirrorMaterial.needsUpdate = true;
    }
  }

  drawDisplay(health, lap, brake, boost, maxHealth) {
    const c = this.ctx;
    c.fillStyle = '#14271e'; c.fillRect(0, 0, 512, 64);
    c.fillStyle = '#c5c8a0'; c.font = '28px monospace'; c.textAlign = 'left';
    c.fillText(`${String(this.readout.speed).padStart(3, '0')} KM/H`, 12, 43);
    c.font = '24px monospace'; c.fillText(`${this.readout.gear}  V${Math.min(lap, 3)}`, 225, 41);
    for (let i = 0; i < maxHealth; i++) { c.fillStyle = i < health ? '#b6c48f' : '#354836'; c.fillRect(360 + i * 26, 26, 17, 12); }
    if (brake || boost > 0) { c.fillStyle = brake ? '#d69965' : '#c2eab1'; c.fillRect(2, 0, 508, 3); }
    this.screenMap.needsUpdate = true;
  }

  update(dt, position, heading, { speed, steering, throttle, brake, health, lap, boost = 0, maxHealth = 3 }) {
    this.root.position.copy(position); this.root.position.y -= .36; this.root.rotation.y = heading; this.time += dt;
    const reflection = this.scene.environment || this.environment.texture;
    if (this.materials.glass.envMap !== reflection) { this.materials.glass.envMap = reflection; this.materials.glass.needsUpdate = true; }
    this.wheel.rotation.z = THREE.MathUtils.damp(this.wheel.rotation.z, -steering * 1.7, 14, dt);
    this.charm.rotation.z = THREE.MathUtils.damp(this.charm.rotation.z, steering * .19 + Math.sin(this.time * 3.4) * Math.min(Math.abs(speed) / 900, .025), 5, dt);
    this.readout = drivingReadout(speed, throttle);
    for (let i = 0; i < 2; i++) {
      const value = i ? this.readout.revs : Math.min(this.readout.speed / 160, 1);
      this.needles[i].rotation.z = THREE.MathUtils.damp(this.needles[i].rotation.z, (135 - value * 270) * Math.PI / 180, 12, dt);
    }
    const key = [this.readout.speed, this.readout.gear, health, maxHealth, lap, brake, boost > 0].join('/');
    this.displayElapsed = (this.displayElapsed || 0) + dt;
    if (this.root.visible && key !== this.displayKey && (!this.displayKey || this.displayElapsed >= (this.displayInterval || .05))) {
      this.displayElapsed = 0; this.displayKey = key; this.drawDisplay(health, lap, brake, boost, maxHealth);
    }
  }

  reset() {
    this.wheel.rotation.z = this.charm.rotation.z = this.time = 0; this.displayKey = null; this.root.visible = false;
    for (const needle of this.needles) needle.rotation.z = Math.PI * .75;
  }

  dispose() {
    const geometries = new Set(); this.root.traverse(part => { if (part.geometry) geometries.add(part.geometry); });
    geometries.forEach(g => g.dispose()); Object.values(this.materials).forEach(m => m.dispose());
    Object.values(this.textures).forEach(t => t.dispose()); this.environment.dispose(); this.screenMaterial.dispose(); this.screenMap.dispose(); this.mirrorMaterial.dispose();
    this.root.removeFromParent();
  }
}
