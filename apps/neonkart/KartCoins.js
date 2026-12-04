import * as THREE from "three";
import { sampleTrack, TRACK_LENGTH } from "./track.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { coinHitTime, coinStations, coinJumpRows, coinJumpLane } from "./kartCoinRules.js";

export function coinFaceTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const gold = ctx.createRadialGradient(44, 30, 5, 64, 64, 61);
  gold.addColorStop(0, "#fff7ba"); gold.addColorStop(.43, "#f9d76b");
  gold.addColorStop(.8, "#bd7925"); gold.addColorStop(1, "#603710");
  ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(64, 64, 60, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#fff4af"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(64, 64, 51, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#8e581b"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(64, 64, 43, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#57340d"; ctx.font = "bold 68px sans-serif"; ctx.textAlign = "center";
  ctx.textBaseline = "middle"; ctx.fillText("N", 64, 69);
  ctx.fillStyle = "#fff2a5"; ctx.font = "bold 62px sans-serif"; ctx.fillText("N", 62, 66);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function jumpMarkerTexture() {
  const canvas = document.createElement("canvas"); canvas.width = 256; canvas.height = 128;
  const c = canvas.getContext("2d");
  c.fillStyle = "#091a2ad8"; c.fillRect(4, 4, 248, 120);
  c.strokeStyle = "#e7b86c"; c.lineWidth = 5; c.strokeRect(7, 7, 242, 114);
  c.fillStyle = "#8ff9eb"; c.beginPath();
  c.moveTo(30, 70); c.lineTo(65, 26); c.lineTo(100, 70); c.lineTo(82, 70);
  c.lineTo(65, 51); c.lineTo(48, 70); c.closePath(); c.fill();
  c.fillStyle = "#fff0bd"; c.textAlign = "center"; c.font = "900 43px sans-serif";
  c.fillText("SALTA", 172, 73);
  c.fillStyle = "#8ee9df"; c.font = "bold 14px sans-serif"; c.fillText("MONEDAS AEREAS", 172, 101);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class KartCoins {
  constructor(scene, circuit = "city") {
    this.root = new THREE.Group(); this.root.name = "NeonKart / monedas";
    scene.add(this.root);
    this.coins = coinStations(circuit, TRACK_LENGTH).map((station, index) => {
      const point = sampleTrack(station.progress, station.lane).position;
      return { ...station, id: index, x: point.x, z: point.z, collected: false };
    });
    this.count = 0; this.elapsed = 0;
    const total = this.coins.length;
    this.bodyGeometry = new THREE.CylinderGeometry(.67, .67, .13, 20);
    this.bodyGeometry.rotateX(Math.PI / 2);
    const frontFace = new THREE.PlaneGeometry(1.23, 1.23);
    frontFace.translate(0, 0, .072);
    const backFace = new THREE.PlaneGeometry(1.23, 1.23);
    backFace.rotateY(Math.PI); backFace.translate(0, 0, -.072);
    this.faceGeometry = mergeGeometries([frontFace, backFace]);
    frontFace.dispose(); backFace.dispose();
    this.ringGeometry = new THREE.RingGeometry(.76, .86, 20);
    this.ringGeometry.rotateX(-Math.PI / 2);
    this.faceTexture = coinFaceTexture();
    this.bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xe4a438, metalness: .62, roughness: .24, emissive: 0x543000, emissiveIntensity: .12, side: THREE.DoubleSide });
    this.faceMaterial = new THREE.MeshBasicMaterial({ map: this.faceTexture, transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false });
    this.ringMaterial = new THREE.MeshBasicMaterial({ color: 0xffcc60, transparent: true, opacity: .64, side: THREE.DoubleSide, depthWrite: false });
    this.body = new THREE.InstancedMesh(this.bodyGeometry, this.bodyMaterial, total);
    this.face = new THREE.InstancedMesh(this.faceGeometry, this.faceMaterial, total);
    this.rings = new THREE.InstancedMesh(this.ringGeometry, this.ringMaterial, total);
    for (const mesh of [this.body, this.face, this.rings]) { mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(mesh); }
    this.markerTexture = jumpMarkerTexture();
    this.markerGeometry = new THREE.PlaneGeometry(4.2, 2.1);
    this.markerGeometry.rotateX(-Math.PI / 2);
    this.markerMaterial = new THREE.MeshBasicMaterial({ map: this.markerTexture, transparent: true, depthWrite: false, toneMapped: false });
    const jumpRows = circuit === 'casaRosada' ? [] : coinJumpRows(circuit);
    this.markers = new THREE.InstancedMesh(this.markerGeometry, this.markerMaterial, jumpRows.length);
    this.markers.frustumCulled = false; this.root.add(this.markers);
    this.transform = new THREE.Object3D();
    jumpRows.forEach((progress, index) => {
      const path = sampleTrack(progress - 1 / TRACK_LENGTH, coinJumpLane(circuit, index));
      this.transform.position.set(path.position.x, .055, path.position.z);
      this.transform.rotation.set(0, path.heading, 0);
      this.transform.scale.setScalar(1); this.transform.updateMatrix();
      this.markers.setMatrixAt(index, this.transform.matrix);
    });
    this.markers.instanceMatrix.needsUpdate = true;
    this.update(0);
  }

  reset() {
    this.count = 0; this.elapsed = 0;
    for (const coin of this.coins) coin.collected = false;
    this.update(0);
  }

  collect(previous, current, onCollect, radiusMultiplier = 1) {
    const hits = [];
    for (const coin of this.coins) {
      const time = coinHitTime(previous, current, coin, radiusMultiplier);
      if (time !== null) hits.push({ coin, time });
    }
    hits.sort((a, b) => a.time - b.time);
    for (const { coin } of hits) {
      coin.collected = true; this.count++;
      onCollect(coin);
    }
    if (hits.length) this.update(0);
    return hits.length;
  }

  update(dt) {
    this.elapsed += dt;
    const object = this.transform;
    this.coins.forEach((coin, index) => {
      const visible = coin.collected ? .00001 : 1;
      object.position.set(coin.x, coin.y + Math.sin(this.elapsed * 2.8 + index * .7) * .12, coin.z);
      object.rotation.set(0, this.elapsed * 2.2 + index * .8, 0);
      object.scale.setScalar(visible * (coin.kind === "ground" ? 1 : 1.1)); object.updateMatrix();
      this.body.setMatrixAt(index, object.matrix);
      this.face.setMatrixAt(index, object.matrix);
      object.position.y = coin.kind === "ground" ? .035 : coin.y - .47; object.rotation.set(0, 0, 0);
      object.scale.setScalar(visible); object.updateMatrix();
      this.rings.setMatrixAt(index, object.matrix);
    });
    for (const mesh of [this.body, this.face, this.rings]) mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.root.removeFromParent();
    for (const geometry of [this.bodyGeometry, this.faceGeometry, this.ringGeometry]) geometry.dispose();
    for (const material of [this.bodyMaterial, this.faceMaterial, this.ringMaterial]) material.dispose();
    this.faceTexture.dispose();
    this.markerGeometry.dispose(); this.markerMaterial.dispose(); this.markerTexture.dispose();
  }
}
