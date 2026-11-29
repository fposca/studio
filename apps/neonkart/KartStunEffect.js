import * as THREE from "three";

// Three little birds, with independent flapping wings, orbit the real driver's
// head. This is also visible in the live front camera when the cockpit is active.
export class KartStunEffect {
  constructor(scene) {
    this.root = new THREE.Group(); this.root.name = "NeonKart / dizzy birds"; scene.add(this.root);
    this.geometries = new Set(); this.materials = new Set();
    const geo = value => { this.geometries.add(value); return value; };
    const mat = value => { this.materials.add(value); return value; };
    const gold = mat(new THREE.MeshStandardMaterial({ color: 0xffdc67, emissive: 0xffbb31, emissiveIntensity: .45, roughness: .55 }));
    const cream = mat(new THREE.MeshBasicMaterial({ color: 0xfff0b2, toneMapped: false }));
    const orange = mat(new THREE.MeshBasicMaterial({ color: 0xffa750, toneMapped: false }));
    const eye = mat(new THREE.MeshBasicMaterial({ color: 0x1b2342 }));
    const bodyGeometry = geo(new THREE.SphereGeometry(1, 12, 8)), beakGeometry = geo(new THREE.ConeGeometry(.04, .1, 8));
    const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.quadraticCurveTo(.12, .14, .28, -.04); wingShape.quadraticCurveTo(.15, -.14, 0, -.035);
    const wingGeometry = geo(new THREE.ExtrudeGeometry(wingShape, { depth: .02, bevelEnabled: true, bevelSize: .007, bevelThickness: .007, bevelSegments: 1, steps: 1, curveSegments: 6 }));
    this.birds = [];
    const mesh = (parent, geometry, material, x, y, z, sx = 1, sy = sx, sz = sx) => {
      const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
    };
    for (let i = 0; i < 3; i++) {
      const bird = new THREE.Group(); this.root.add(bird);
      mesh(bird, bodyGeometry, gold, 0, 0, 0, .105, .105, .155);
      mesh(bird, bodyGeometry, cream, 0, -.025, .055, .076, .073, .1);
      mesh(bird, bodyGeometry, gold, 0, .1, .1, .09);
      for (const side of [-1, 1]) mesh(bird, bodyGeometry, eye, side * .066, .12, .15, .014);
      const beak = mesh(bird, beakGeometry, orange, 0, .08, .213); beak.rotation.x = Math.PI / 2;
      const wings = [-1, 1].map(side => {
        const pivot = new THREE.Group(); pivot.position.set(side * .07, .02, -.025); bird.add(pivot);
        const feather = mesh(pivot, wingGeometry, gold, 0, 0, 0); feather.rotation.x = Math.PI / 2; feather.scale.x = side;
        feather.material.side = THREE.DoubleSide;
        return pivot;
      });
      const tail = mesh(bird, wingGeometry, cream, -.02, .015, -.14, .45); tail.rotation.set(-.55, Math.PI / 2, 0);
      this.birds.push({ bird, wings });
    }
    const ringMat = mat(new THREE.MeshBasicMaterial({ color: 0xffd06e, transparent: true, opacity: .3, depthWrite: false, toneMapped: false }));
    this.ring = new THREE.Mesh(geo(new THREE.TorusGeometry(.66, .008, 5, 48)), ringMat);
    this.ring.rotation.x = Math.PI / 2; this.root.add(this.ring);
    this.root.visible = false;
  }

  update(position, time, remaining) {
    this.root.visible = remaining > 0;
    if (!this.root.visible) return;
    this.root.position.copy(position); this.root.position.y += 2.62;
    const fade = Math.min(1, remaining / .25); this.root.scale.setScalar(.85 + fade * .15);
    this.ring.material.opacity = .3 * fade;
    this.birds.forEach(({ bird, wings }, index) => {
      const angle = time * 3.8 + index * Math.PI * 2 / 3;
      bird.position.set(Math.cos(angle) * .66, .07 * Math.sin(angle * 2 + index), Math.sin(angle) * .66);
      bird.rotation.set(.12 * Math.cos(angle), -angle, .13 * Math.sin(angle));
      wings.forEach((wing, side) => { wing.rotation.z = (side ? 1 : -1) * (.18 + Math.sin(time * 23 + index) * .62); });
    });
  }

  reset() { this.root.visible = false; }
  dispose() { this.geometries.forEach(g => g.dispose()); this.materials.forEach(m => m.dispose()); this.root.removeFromParent(); }
}
