import * as THREE from 'three';

// One low-cost translucent shell and an equatorial light band.
export class KartShieldVisual {
  constructor(scene) {
    this.root = new THREE.Group();
    this.root.name = 'NeonBurguer / escudo de proteccion';
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0x69ecff, transparent: true, opacity: .075, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
    );
    shell.scale.set(1, .68, 1.12);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.12, .018, 5, 48),
      new THREE.MeshBasicMaterial({ color: 0x8cf8ff, transparent: true, opacity: .37, depthWrite: false, toneMapped: false })
    );
    ring.rotation.x = Math.PI / 2;
    this.root.add(shell, ring);
    this.shell = shell;
    this.ring = ring;
    this.root.visible = false;
    scene.add(this.root);
    this.pulse = 0;
  }
  reset() { this.pulse = 0; this.root.visible = false; }
  impact() { this.pulse = .65; }
  update(dt, position, time, visible) {
    this.pulse = Math.max(0, this.pulse - dt);
    this.root.visible = visible;
    if (!visible) return;
    this.root.position.set(position.x, position.y + 1.05, position.z);
    this.root.rotation.y = time * .24;
    const wave = .5 + .5 * Math.sin(time * 4.5);
    this.shell.material.opacity = .045 + wave * .03 + this.pulse * .35;
    this.ring.material.opacity = .3 + wave * .14 + this.pulse * .7;
    const size = 1 + this.pulse * .18;
    this.root.scale.setScalar(size);
  }
  dispose() {
    this.root.traverse(object => {
      object.geometry?.dispose();
      object.material?.dispose();
    });
    this.root.removeFromParent();
  }
}
