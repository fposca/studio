import * as THREE from "three";

// One draw call for every LED. Kept in its own group so static trim batching cannot
// detach the animated instances. All timing uses the simulation clock (pause safe).
export class WheelLeds {
  constructor(wheel, housingMaterial) {
    this.root = new THREE.Group(); this.root.name = "Steering / live shift lights"; wheel.add(this.root);
    this.material = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const count = 18;
    this.lights = new THREE.InstancedMesh(new THREE.BoxGeometry(.019, .012, .009), this.material, count);
    this.lights.name = "RPM / boost LED lenses";
    this.root.add(this.lights);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const a = Math.PI * (.24 + .52 * i / (count - 1));
      dummy.position.set(Math.cos(a) * .288, Math.sin(a) * .288, .028);
      dummy.rotation.z = a - Math.PI / 2; dummy.updateMatrix();
      this.lights.setMatrixAt(i, dummy.matrix);
      const socket = new THREE.Mesh(new THREE.BoxGeometry(.025, .019, .013), housingMaterial);
      socket.position.copy(dummy.position); socket.position.z -= .006; socket.rotation.copy(dummy.rotation); wheel.add(socket);
    }
    this.lights.instanceMatrix.needsUpdate = true;
    this.color = new THREE.Color(); this.off = new THREE.Color(0x10191a);
    this.cyan = new THREE.Color(0x64f4dd); this.amber = new THREE.Color(0xffb44f); this.pink = new THREE.Color(0xff4eaa);
    this.reset();
  }

  reset() {
    this.time = 0; this.level = .14;
    for (let i = 0; i < this.lights.count; i++) this.lights.setColorAt(i, this.off);
    this.lights.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.lights.instanceColor.needsUpdate = true;
  }

  update(dt, { revs, speed, boost = 0, brake = false }) {
    if (dt <= 0) return;
    this.time += dt;
    this.level = THREE.MathUtils.damp(this.level, revs, 8, dt);
    for (let i = 0; i < this.lights.count; i++) {
      // Fill symmetrically from the outside toward the 12 o'clock marker.
      const distance = Math.min(i, this.lights.count - i - 1) / (this.lights.count / 2);
      const lit = THREE.MathUtils.clamp((this.level - distance) * 9, 0, 1);
      let intensity = lit * .82;
      this.color.copy(distance > .77 ? this.pink : distance > .55 ? this.amber : this.cyan);
      if (boost > 0) {
        const wave = .5 + .5 * Math.sin(i * .58 - this.time * 7);
        this.color.copy(this.cyan).lerp(this.pink, wave); intensity = .42 + wave * .58;
      } else if (brake && speed > 1) {
        this.color.copy(this.amber); intensity = .32 + lit * .42;
      } else if (speed < 1) {
        intensity = lit * (.3 + .08 * Math.sin(this.time * 2));
      }
      this.color.lerp(this.off, 1 - intensity); this.lights.setColorAt(i, this.color);
    }
    this.lights.instanceColor.needsUpdate = true;
  }

  dispose() { this.lights.dispose(); this.material.dispose(); }
}
