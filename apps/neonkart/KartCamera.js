import * as THREE from "three";

const clamp = THREE.MathUtils.clamp;
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// Camera orbit is separate from vehicle yaw: looking around never steers the kart.
export class KartCamera {
  constructor(camera, canvas, onChange = () => {}) {
    this.camera = camera; this.canvas = canvas; this.onChange = onChange;
    this.lookTarget = new THREE.Vector3(); this.followTarget = new THREE.Vector3(); this.target = new THREE.Vector3(); this.desired = new THREE.Vector3();
    this.ray = new THREE.Ray(); this.hit = new THREE.Vector3();
    this.reset(0);
    this.down = event => {
      if (!this.enabled || event.button !== 0 || this.pointer != null) return;
      this.pointer = event.pointerId; this.x = event.clientX; this.y = event.clientY;
      canvas.setPointerCapture(event.pointerId); canvas.classList.add("nk-orbiting");
    };
    this.move = event => {
      if (event.pointerId !== this.pointer) return;
      const dx = event.clientX - this.x, dy = event.clientY - this.y;
      this.x = event.clientX; this.y = event.clientY;
      if (!dx && !dy) return;
      this.yaw -= dx * .006; this.pitch = this.mode === "cockpit" ? this.pitch - dy * .004 : clamp(this.pitch + dy * .004, .14, 1.05);
      if (this.mode === "cockpit") {
        this.yaw = clamp(this.yaw, -1.25, 1.25); this.pitch = clamp(this.pitch, -.3, .3);
      } else this.mode = "orbit";
      this.onChange();
    };
    this.up = event => {
      if (event.pointerId !== this.pointer) return;
      this.pointer = null; canvas.classList.remove("nk-orbiting");
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    this.wheel = event => {
      if (!this.enabled) return;
      event.preventDefault(); if (this.mode === "cockpit") return; this.distance = clamp(this.distance + event.deltaY * .008, 5.5, 17);
    };
    canvas.addEventListener("pointerdown", this.down);
    canvas.addEventListener("pointermove", this.move);
    canvas.addEventListener("pointerup", this.up);
    canvas.addEventListener("pointercancel", this.up);
    canvas.addEventListener("lostpointercapture", this.up);
    canvas.addEventListener("wheel", this.wheel, { passive: false });
  }

  reset(heading) {
    this.mode = "chase"; this.yaw = 0; this.pitch = .37; this.distance = 9.5;
    this.motionTime = 0; this.dizzy = 0; this.shake = 0; this.impactSide = 0; this.pitchLoad = 0; this.rollLoad = 0;
    this.lookAhead = this.chaseLookAhead ?? 3.2; this.followHeading = heading; this.viewYaw = 0; this.viewPitch = this.pitch; this.viewDistance = this.distance; this.initialized = false;
  }
  recenter() {
    const fromCockpit = this.mode === "cockpit";
    this.mode = "chase"; this.yaw = 0; this.pitch = .37; this.distance = 9.5;
    if (fromCockpit) { this.initialized = false; this.viewYaw = 0; this.viewPitch = this.pitch; }
    this.onChange();
  }
  toggleFront() {
    if (this.mode === "front") return this.recenter();
    const fromCockpit = this.mode === "cockpit";
    this.mode = "front"; this.yaw = Math.PI; this.pitch = .26;
    if (fromCockpit) { this.initialized = false; this.viewYaw = this.yaw; this.viewPitch = this.pitch; }
    this.onChange();
  }
  setCockpit() {
    this.mode = "cockpit"; this.yaw = 0; this.pitch = 0;
    this.viewYaw = 0; this.viewPitch = 0; this.initialized = false;
    this.onChange();
  }
  cycleView() {
    if (this.mode === "cockpit") this.recenter();
    else this.setCockpit();
  }
  centerLook() {
    if (this.mode !== "cockpit") return this.recenter();
    this.yaw = 0; this.pitch = 0; this.onChange();
  }
  impact(intensity = 1, side = 0) {
    this.shake = Math.max(this.shake, clamp(intensity, .08, 1));
    this.impactSide = clamp(side, -1, 1);
  }
  applyMotion(dt, { speed = 0, acceleration = 0, steering = 0, grounded = true, stunned = false } = {}) {
    this.motionTime += dt;
    this.shake *= Math.exp(-dt * 7.5);
    if (this.shake < .0001) this.shake = 0;
    const interior = this.mode === "cockpit", t = this.motionTime;
    this.dizzy = THREE.MathUtils.damp(this.dizzy, stunned ? 1 : 0, 5, dt);
    this.pitchLoad = THREE.MathUtils.damp(this.pitchLoad, clamp(acceleration, -40, 26) * .0007, 7, dt);
    this.rollLoad = THREE.MathUtils.damp(this.rollLoad, steering * clamp(Math.abs(speed) / 31, 0, 1) * .023, 7, dt);
    const road = interior && grounded ? Math.min(Math.abs(speed) / 31, 1) * .0018 : 0;
    const impulse = this.shake * (interior ? 1 : .8);
    this.camera.translateX(impulse * (.045 * Math.sin(t * 61) + this.impactSide * .028));
    this.camera.translateY(impulse * .047 * Math.sin(t * 79) + road * Math.sin(t * 53));
    this.camera.rotateX((interior ? this.pitchLoad : this.pitchLoad * .22) + impulse * .014 * Math.sin(t * 46));
    this.camera.rotateX(Math.cos(t * 4.3) * .006 * this.dizzy);
    this.camera.rotateZ(Math.sin(t * 5) * .016 * this.dizzy);
    this.camera.rotateZ((interior ? this.rollLoad : this.rollLoad * .35) + impulse * .026 * Math.sin(t * 57));
  }
  resize(width, height) {
    this.chaseLookAhead = height < 500 && width > height ? 7 : 3.2;
    this.camera.aspect = Math.max(1, width) / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }
  update(dt, position, heading, obstacles = [], motion = {}) {
    const fov = (this.mode === "cockpit" ? 70 + Math.min(Math.abs(motion.speed || 0), 44) * .12 : 64) + (motion.boost ? 4 : 0);
    const nextFov = THREE.MathUtils.damp(this.camera.fov, fov, 5, dt);
    if (Math.abs(this.camera.fov - nextFov) > .001) { this.camera.fov = nextFov; this.camera.updateProjectionMatrix(); }
    if (this.mode === "cockpit") {
      this.followHeading = heading;
      this.viewYaw = THREE.MathUtils.damp(this.viewYaw, this.yaw, 12, dt);
      this.viewPitch = THREE.MathUtils.damp(this.viewPitch, this.pitch, 12, dt);
      // Eye inside the seat; no chase lag, which would sweep the driver into walls.
      const seat = motion.seat || { x: 0, y: 1.5, z: .3 };
      this.camera.position.set(position.x + Math.cos(heading) * seat.x + Math.sin(heading) * seat.z,
        position.y + seat.y, position.z - Math.sin(heading) * seat.x + Math.cos(heading) * seat.z);
      this.camera.rotation.set(this.viewPitch - .065, heading + this.viewYaw, 0, "YXZ");
      this.target.copy(this.camera.position);
      this.applyMotion(dt, motion); this.initialized = true;
      return;
    }
    this.followHeading += angleDelta(this.followHeading, heading) * (1 - Math.exp(-dt * 7));
    if (!this.initialized) this.followHeading = heading;
    this.target.set(position.x, position.y + 1.15, position.z);
    this.viewYaw += angleDelta(this.viewYaw, this.yaw) * (1 - Math.exp(-dt * 11));
    this.viewPitch = THREE.MathUtils.damp(this.viewPitch, this.pitch, 11, dt);
    this.viewDistance = THREE.MathUtils.damp(this.viewDistance, this.distance, 9, dt);
    if (!this.initialized) this.followTarget.copy(this.target);
    else this.followTarget.lerp(this.target, 1 - Math.exp(-dt * 14));
    const yaw = this.followHeading + this.viewYaw;
    const horizontal = Math.cos(this.viewPitch) * this.viewDistance;
    this.desired.set(Math.sin(yaw) * horizontal, Math.sin(this.viewPitch) * this.viewDistance, Math.cos(yaw) * horizontal).add(this.followTarget);
    // Use solid city/gantry bounds; retract before walls instead of entering them.
    this.ray.origin.copy(this.target);
    this.ray.direction.copy(this.desired).sub(this.target).normalize();
    let available = this.desired.distanceTo(this.target);
    for (const box of obstacles) {
      if (box.containsPoint(this.target)) continue;
      if (this.ray.intersectBox(box, this.hit)) available = Math.min(available, Math.max(.25, this.hit.distanceTo(this.target) - .4));
    }
    this.desired.copy(this.ray.direction).multiplyScalar(available).add(this.target);
    // Spherical interpolation takes the camera around the driver, never through it.
    this.camera.position.copy(this.desired);
    this.camera.position.y = Math.max(.65, this.camera.position.y);
    const ahead = this.mode === "chase" ? (this.chaseLookAhead ?? 3.2) : 0;
    this.lookAhead = this.initialized ? THREE.MathUtils.damp(this.lookAhead, ahead, 8, dt) : ahead;
    this.lookTarget.copy(this.target);
    this.lookTarget.x -= Math.sin(this.followHeading) * this.lookAhead;
    this.lookTarget.z -= Math.cos(this.followHeading) * this.lookAhead;
    this.camera.lookAt(this.lookTarget);
    this.applyMotion(dt, motion);
    this.initialized = true;
  }
  dispose() {
    this.canvas.removeEventListener("pointerdown", this.down);
    this.canvas.removeEventListener("pointermove", this.move);
    this.canvas.removeEventListener("pointerup", this.up);
    this.canvas.removeEventListener("pointercancel", this.up);
    this.canvas.removeEventListener("lostpointercapture", this.up);
    this.canvas.removeEventListener("wheel", this.wheel);
  }
}
