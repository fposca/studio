import * as THREE from 'three';
import { combatBuilder, combatSurface } from './kartCombatGeometry.js';

const smooth = (a, b, t) => THREE.MathUtils.smoothstep(t, a, b);

export class KartFootView {
  constructor(weapon) {
    this.root = new THREE.Group(); this.root.name = 'Neonboy / detailed first-person equipment';
    this.resources = new Set(); const keep = r => { this.resources.add(r); return r; };
    const fabric = combatSurface('fabric', keep), rubber = combatSurface('grip', keep);
    this.bodyMaterial = keep(new THREE.MeshStandardMaterial({ color: 0x172632, roughness: .72, metalness: .14, bumpMap: fabric, bumpScale: .0012, emissive: 0x14202c, emissiveIntensity: .18 }));
    const leather = keep(new THREE.MeshStandardMaterial({ color: 0x384b57, emissive: 0x172934, emissiveIntensity: .16, roughness: .58, metalness: .1, bumpMap: rubber, bumpScale: .0013 }));
    const sole = keep(new THREE.MeshStandardMaterial({ color: 0x10171b, roughness: .92, bumpMap: rubber, bumpScale: .002 }));
    const edge = keep(new THREE.MeshStandardMaterial({ color: 0x809197, roughness: .46, metalness: .45 }));
    const stitch = keep(new THREE.MeshStandardMaterial({ color: 0x849295, roughness: .92 }));
    this.accent = keep(new THREE.MeshStandardMaterial({ color: 0x70f2ee, emissive: 0x70f2ee, emissiveIntensity: .4, roughness: .4, metalness: .3 }));
    this.rig = new THREE.Group(); this.rig.name = 'Weapon and articulated glove'; this.root.add(this.rig);
    this.weapon = weapon; weapon.position.set(.24, -.24, -.52); weapon.scale.setScalar(.85); this.rig.add(weapon);
    const b = combatBuilder(keep);
    const wrist = new THREE.Vector3(.25, -.422, -.426), elbow = new THREE.Vector3(.35, -.76, -.1);
    const direction = wrist.clone().sub(elbow);
    const sleeve = new THREE.CylinderGeometry(.07, .104, direction.length(), 16, 3);
    sleeve.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize()));
    b.part(sleeve, this.bodyMaterial, elbow.clone().add(wrist).multiplyScalar(.5).toArray());
    b.box([.125, .058, .115], sole, [.252, -.427, -.426], [.69, 0, 0], .015);
    b.box([.102, .016, .016], this.accent, [.255, -.407, -.383], [.69, 0, 0]);
    b.box([.116, .128, .086], leather, [.25, -.352, -.456], [-.18, 0, -.06], .025);
    for (let i = 0; i < 4; i++) {
      b.box([.075, .025, .064], leather, [.222, -.308 - i * .028, -.489], [0, -.12, -.04], .011);
      b.box([.044, .013, .027], sole, [.219, -.307 - i * .028, -.525], undefined, .005);
      b.box([.036, .0025, .004], stitch, [.217, -.294 - i * .028, -.525], undefined, .001);
    }
    b.box([.029, .029, .095], leather, [.294, -.284, -.491], [.03, .1, 0], .012);
    b.box([.031, .07, .06], leather, [.299, -.328, -.435], [-.44, -.35, -.2], .014);
    b.box([.046, .066, .018], sole, [.272, -.344, -.408], undefined, .009);
    for (let i = 0; i < 3; i++) b.box([.033, .005, .005], this.accent, [.273, -.328 - i * .016, -.396], undefined, .001);
    for (let i = 0; i < 8; i++) b.box([.003, .009, .003], stitch, [.318 + i * .002, -.49 - i * .025, -.334 + i * .025], [.7, 0, 0], .001);
    this.rig.add(b.finish('Glove / segmented fingers, reinforced knuckles and cuff'));
    const k = combatBuilder(keep);
    const outline = new THREE.Shape();
    outline.moveTo(-.077, .092); outline.quadraticCurveTo(-.105, .092, -.105, .045);
    outline.lineTo(-.106, -.13); outline.quadraticCurveTo(-.133, -.27, -.09, -.329);
    outline.quadraticCurveTo(0, -.378, .09, -.329); outline.quadraticCurveTo(.133, -.27, .106, -.13);
    outline.lineTo(.105, .045); outline.quadraticCurveTo(.105, .092, .077, .092); outline.closePath();
    const shoe = (material, y, depth, bevel, scale = 1) => k.part(new THREE.ExtrudeGeometry(outline, {
      depth, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: bevel, bevelThickness: bevel, curveSegments: 6,
    }), material, [0, y, 0], [Math.PI / 2, 0, 0], [scale, scale, scale]);
    shoe(sole, -.128, .035, .01);
    shoe(edge, -.108, .012, .006, .98);
    shoe(leather, -.012, .075, .021, .9);
    k.part(new THREE.SphereGeometry(1, 16, 8), leather, [0, -.016, -.267], [0, 0, 0], [.097, .033, .083]);
    for (let i = 0; i < 7; i++) k.box([.012, .003, .003], stitch, [-.064 + i * .021, .015, -.22], undefined, .001);
    k.box([.177, .28, .18], this.bodyMaterial, [0, .157, .015], [-.13, 0, 0], .04);
    k.box([.191, .055, .19], sole, [0, .264, .03], [-.13, 0, 0], .014);
    k.part(new THREE.CylinderGeometry(.1, .078, .3, 16), this.bodyMaterial, [0, .421, .06], [-.13, 0, 0]);
    k.box([.141, .035, .017], this.accent, [0, .271, -.072], [-.13, 0, 0]);
    k.box([.137, .19, .027], leather, [0, .147, -.086], [-.24, 0, 0], .017);
    // Laces have separate eyelets; the outsole has individual angled tread blocks.
    for (let i = 0; i < 5; i++) {
      const y = .066 + i * .034, z = -.118 + i * .007;
      for (const side of [-1, 1]) {
        k.ring(.009, .003, edge, [side * .064, y, z]);
        k.box([.125, .006, .007], stitch, [0, y, z - .009], [0, 0, side * .17], .002);
      }
    }
    for (const side of [-1, 1]) {
      k.box([.018, .095, .19], sole, [side * .111, -.01, -.04], [.05, 0, 0], .014);
      k.box([.022, .014, .138], this.accent, [side * .123, -.045, -.034], undefined, .003);
      k.box([.02, .115, .077], edge, [side * .091, .132, .016], [-.13, 0, 0], .012);
      for (let i = 0; i < 9; i++) k.box([.006, .005, .009], stitch, [side * .109, -.073, -.285 + i * .038], undefined, .001);
      for (let i = 0; i < 6; i++) k.box([.106, .026, .034], sole, [side * .06, -.187, -.31 + i * .068], [0, side * .27, 0], .004);
    }
    this.boot = k.finish('Combat boot / rubber tread, laces, stitching and ankle armour'); this.boot.visible = false; this.root.add(this.boot);
    const trailMaterial = keep(new THREE.MeshBasicMaterial({ color: 0x70f2ee, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    this.trails = [];
    for (let i = 0; i < 2; i++) {
      const geometry = keep(new THREE.RingGeometry(.24 + i * .045, .249 + i * .045, 32, 1, .22, Math.PI * .52));
      const trail = new THREE.Mesh(geometry, i ? keep(trailMaterial.clone()) : trailMaterial); trail.visible = false; this.root.add(trail); this.trails.push(trail);
    }
    this.clock = 0;
  }
  setProfile(bodyColor, accent) {
    this.bodyMaterial.color.setHex(bodyColor); this.accent.color.setHex(accent); this.accent.emissive.setHex(accent);
    this.trails.forEach(trail => trail.material.color.setHex(accent));
  }
  update(dt, { attack, recoil, walkClock, speed, aspect = 1.6 }) {
    this.clock += dt;
    const moving = Math.min(1, speed / 5), bob = Math.sin(walkClock * 2.8);
    const p = attack?.kind === 'kick' ? attack.elapsed / attack.duration : -1;
    const marker = attack?.marker ?? .48;
    // Pull the knee in first, reach full extension at the gameplay hit marker, then recover.
    const pull = p < 0 ? 0 : smooth(0, .2, p) * (1 - smooth(.2, marker, p));
    const extension = p < 0 ? 0 : smooth(.19, marker, p) * (1 - smooth(marker + .07, 1, p));
    const kickMotion = p < 0 ? 0 : Math.sin(Math.PI * p);
    const heavy = this.weapon.userData.personalWeapon;
    this.rig.scale.setScalar(heavy ? .8 : 1);
    this.rig.position.set(-(1 - Math.min(1, aspect / .95)) * .18 + Math.sin(walkClock * 1.4) * .006 * moving, bob * .006 * moving - kickMotion * .075 + Math.sin(this.clock * 1.7) * .0018, recoil * .048);
    if (heavy) { this.rig.position.x += .05; this.rig.position.y -= .04; this.rig.position.z -= .18; }
    this.rig.rotation.set(recoil * .1 - kickMotion * .13, recoil * -.025, -kickMotion * .09 + bob * .007 * moving);
    this.weapon.position.z = -.52;
    this.boot.visible = p >= 0;
    this.boot.position.set(.22 - extension * .15, -.93 + pull * .2 + extension * .48, -.38 + pull * .04 - extension * .72);
    this.boot.rotation.set(2.45 - pull * .32 - extension * .4, -.14 + extension * .12, -.28 + extension * .13);
    for (let i = 0; i < this.trails.length; i++) {
      const trail = this.trails[i]; trail.visible = p >= .28 && p < .68;
      trail.position.set(.07, -.35, -.91 - i * .04); trail.rotation.set(.14, -.2, -.15 - i * .15);
      trail.material.opacity = extension * .1 * (1 - smooth(marker - .06, marker + .09, p));
    }
  }
  dispose() { this.root.removeFromParent(); this.resources.forEach(r => r.dispose()); this.resources.clear(); }
}
