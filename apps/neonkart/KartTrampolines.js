import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { sampleTrack } from "./track.js";
import { TRAMPOLINE_AIR_SECONDS, TRAMPOLINE_SPOTS, padHitTime } from "./kartCoinRules.js";

function panelTexture() {
  const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 320;
  const c = canvas.getContext("2d");
  const fill = c.createLinearGradient(0, 0, 512, 320);
  fill.addColorStop(0, "#153451"); fill.addColorStop(.5, "#0c172a"); fill.addColorStop(1, "#2f1840");
  c.fillStyle = fill; c.fillRect(0, 0, 512, 320);
  c.strokeStyle = "#73f8f2"; c.lineWidth = 13; c.strokeRect(15, 15, 482, 290);
  c.strokeStyle = "#f05aca"; c.lineWidth = 5; c.strokeRect(33, 33, 446, 254);
  c.fillStyle = "#77fff0"; c.shadowColor = "#41fff5"; c.shadowBlur = 20;
  for (let i = 0; i < 3; i++) {
    const y = 52 + i * 56;
    c.beginPath(); c.moveTo(185, y + 37); c.lineTo(256, y); c.lineTo(327, y + 37);
    c.lineTo(327, y + 53); c.lineTo(256, y + 17); c.lineTo(185, y + 53); c.closePath(); c.fill();
  }
  c.shadowBlur = 0; c.textAlign = "center";
  c.font = "900 32px sans-serif"; c.fillStyle = "#fff2c4"; c.fillText("IMPULSO / 2 S", 256, 271);
  c.font = "bold 12px sans-serif"; c.fillStyle = "#83dce2"; c.fillText("NEONKART  //  SALTO DE MONEDAS", 256, 298);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class KartTrampolines {
  constructor(scene, circuit = "city") {
    this.root = new THREE.Group(); this.root.name = "NeonKart / trampolines";
    scene.add(this.root);
    this.clock = 0;
    this.pads = (TRAMPOLINE_SPOTS[circuit] || []).map((spot, index) => {
      const path = sampleTrack(spot.progress, spot.lane);
      return { ...spot, index, x: path.position.x, z: path.position.z, heading: path.heading, cooldown: 0 };
    });
    this.geometries = []; this.materials = []; this.texture = null;
    if (!this.pads.length) return;
    this.texture = panelTexture();
    const bodyGeo = new RoundedBoxGeometry(5.3, .23, 3.35, 2, .12);
    const topGeo = new THREE.PlaneGeometry(4.9, 3.05);
    topGeo.rotateX(-Math.PI / 2);
    const railGeo = new THREE.BoxGeometry(.13, .14, 3.2);
    const ringGeo = new THREE.RingGeometry(2.55, 2.62, 32);
    ringGeo.rotateX(-Math.PI / 2);
    this.geometries.push(bodyGeo, topGeo, railGeo, ringGeo);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x182438, metalness: .76, roughness: .29 });
    const topMat = new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false });
    const railMat = new THREE.MeshBasicMaterial({ color: 0x8bfff0, toneMapped: false });
    this.glowMaterial = new THREE.MeshBasicMaterial({ color: 0xf25ad5, transparent: true, opacity: .6, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    this.materials.push(bodyMat, topMat, railMat, this.glowMaterial);
    for (const pad of this.pads) {
      const group = new THREE.Group(); group.position.set(pad.x, .1, pad.z); group.rotation.y = pad.heading;
      const body = new THREE.Mesh(bodyGeo, bodyMat); body.receiveShadow = true; group.add(body);
      const top = new THREE.Mesh(topGeo, topMat); top.position.y = .125; group.add(top);
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(railGeo, railMat); rail.position.set(side * 2.45, .19, 0); group.add(rail);
      }
      const ring = new THREE.Mesh(ringGeo, this.glowMaterial); ring.position.y = -.055; group.add(ring);
      this.root.add(group);
    }
  }

  update(dt) {
    this.clock += dt;
    for (const pad of this.pads) pad.cooldown = Math.max(0, pad.cooldown - dt);
    if (this.glowMaterial) this.glowMaterial.opacity = .48 + Math.sin(this.clock * 5) * .17;
  }

  trigger(previous, current, grounded) {
    if (!grounded) return null;
    let best = null, first = Infinity;
    for (const pad of this.pads) {
      if (pad.cooldown > 0) continue;
      const at = padHitTime(previous, current, pad);
      if (at !== null && at < first) { best = pad; first = at; }
    }
    if (best) best.cooldown = TRAMPOLINE_AIR_SECONDS + .7;
    return best;
  }

  reset() {
    this.clock = 0;
    for (const pad of this.pads) pad.cooldown = 0;
  }

  dispose() {
    this.root.removeFromParent();
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.materials) material.dispose();
    this.texture?.dispose();
  }
}
