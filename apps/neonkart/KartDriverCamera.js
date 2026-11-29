import * as THREE from "three";

// Live front camera on the actual kart and city, cached at 20 fps in a small
// target. The main view retains its full resolution and update rate.
export class KartDriverCamera {
  constructor(canvas) {
    this.canvas = canvas;
    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, .08, 55);
    this.target = new THREE.WebGLRenderTarget(320, 180, { depthBuffer: true });
    this.target.texture.name = "NeonBoy / live front camera";
    this.overlay = new THREE.Scene();
    this.overlayCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.material = new THREE.MeshBasicMaterial({ map: this.target.texture, depthTest: false, depthWrite: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material); this.overlay.add(this.quad);
    this.aim = new THREE.Vector3(); this.lightPosition = new THREE.Vector3();
    this.savedViewport = new THREE.Vector4(); this.savedScissor = new THREE.Vector4();
    this.elapsed = Infinity; this.frames = 0; this.fps = 20; this.maxSize = 384;
    this.observer = new ResizeObserver(() => this.resize());
  }

  setElement(element) {
    this.observer.disconnect(); this.element = element; this.rect = null;
    if (element) { this.observer.observe(element); this.resize(); }
  }

  resize() {
    if (!this.element) return;
    const bounds = this.element.getBoundingClientRect(), canvas = this.canvas.getBoundingClientRect();
    // Stay inside the frame's border. Coordinates are CSS pixels (Three applies DPR).
    const width = Math.round(bounds.width - 4), height = Math.round(bounds.height - 4);
    this.rect = { x: Math.round(bounds.left - canvas.left + 2), y: Math.round(canvas.bottom - bounds.bottom + 2), width, height };
    if (width <= 0 || height <= 0) { this.rect = null; return; }
    this.camera.aspect = width / height; this.camera.updateProjectionMatrix();
    const resolution = Math.min(1.5, this.maxSize / width);
    this.target.setSize(Math.round(width * resolution), Math.round(height * resolution)); this.elapsed = Infinity;
  }

  updateCamera(position, heading, stunned = false) {
    // A camera mounted ahead of the kart looks back at the face and steering wheel.
    const distance = stunned ? 3.65 : 3.35;
    this.camera.position.set(position.x - Math.sin(heading) * distance, position.y + (stunned ? 2.45 : 2.15), position.z - Math.cos(heading) * distance);
    this.aim.set(position.x, position.y + (stunned ? 1.9 : 1.55), position.z);
    this.camera.lookAt(this.aim);
  }

  render(dt, renderer, scene, player, cockpit, underglow, fillLight, heading, otherActors = [], stunned = false, blinkOff = false) {
    if (!this.rect) return;
    this.elapsed += dt;
    const oldTarget = renderer.getRenderTarget(), autoClear = renderer.autoClear;
    const scissorTest = renderer.getScissorTest(), shadowUpdate = renderer.shadowMap.autoUpdate;
    renderer.getViewport(this.savedViewport); renderer.getScissor(this.savedScissor);
    const playerVisible = player.visible, cockpitVisible = cockpit.visible, glowVisible = underglow.visible;
    this.lightPosition.copy(fillLight.position);
    const actorVisibility = otherActors.map(actor => actor.visible);
    try {
      if (this.elapsed >= 1 / this.fps) {
        this.updateCamera(player.position, heading, stunned);
        // Interior hides the outer driver in the main camera only.
        player.visible = !blinkOff; cockpit.visible = false; underglow.visible = false;
        otherActors.forEach(actor => { actor.visible = false; });
        fillLight.position.copy(this.camera.position); fillLight.position.y += 1.2;
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(this.target); renderer.setScissorTest(false); renderer.autoClear = true;
        renderer.render(scene, this.camera);
        this.elapsed = 0; this.frames++;
      }
      renderer.setRenderTarget(oldTarget);
      const r = this.rect;
      renderer.setViewport(r.x, r.y, r.width, r.height);
      renderer.setScissor(r.x, r.y, r.width, r.height); renderer.setScissorTest(true);
      renderer.autoClear = false; renderer.clearDepth(); renderer.render(this.overlay, this.overlayCamera);
    } finally {
      player.visible = playerVisible; cockpit.visible = cockpitVisible; underglow.visible = glowVisible;
      otherActors.forEach((actor, index) => { actor.visible = actorVisibility[index]; });
      fillLight.position.copy(this.lightPosition);
      renderer.shadowMap.autoUpdate = shadowUpdate; renderer.autoClear = autoClear;
      renderer.setRenderTarget(oldTarget); renderer.setViewport(this.savedViewport);
      renderer.setScissor(this.savedScissor); renderer.setScissorTest(scissorTest);
    }
  }

  dispose() {
    this.observer.disconnect(); this.element = null;
    this.target.dispose(); this.quad.geometry.dispose(); this.material.dispose();
  }
}
