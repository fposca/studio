import * as THREE from 'three';
import { streetEnemyFlight } from '../neonkart/kartStreetEnemies.js';
import { KartGreenSplatter } from '../neonkart/KartGreenSplatter.js';
import { groundActorBody } from './NeonBloomActorGrounding.js';

// NeonKart's airborne tumble and dripping glass, using Bloom's pooled green blood.
export class NeonBloomRunovers {
  constructor(container, blood) {
    this.blood = blood;
    this.glass = new KartGreenSplatter(container);
    this.glass.canvas.style.visibility = 'hidden';
  }
  launch(enemy, dx, dz, speed) {
    const power = THREE.MathUtils.clamp(speed * .55, 4.5, 10);
    const strength = THREE.MathUtils.clamp(speed / 17, .35, 1);
    const center = enemy.visualHeight * .48;
    // Rotate around the torso, keeping the grounded shadow out of the tumble.
    const pivot = new THREE.Group();
    pivot.position.y = center;
    enemy.root.add(pivot); pivot.add(enemy.orientation);
    enemy.orientation.position.y -= center;
    if (enemy.contactShadow) enemy.contactShadow.visible = false;
    enemy.flight = { age: 0, origin: enemy.root.position.clone(), vx: dx * power,
      vz: dz * power, pivot, center, nextTrail: .12, landed: false };
    const p = enemy.root.position;
    this.blood.runover(p.x, p.y + center, p.z, dx, dz, strength);
    // Probability and cooldown are shared with NeonKart; the camera controls visibility.
    this.glass.splash(strength);
  }
  updateEnemy(enemy, dt) {
    const flight = enemy.flight;
    flight.age += dt;
    const pose = streetEnemyFlight(flight.age), p = enemy.root.position;
    p.set(flight.origin.x + flight.vx * pose.travel, flight.origin.y + pose.y,
      flight.origin.z + flight.vz * pose.travel);
    flight.pivot.rotation.set(pose.pitch, pose.yaw, pose.roll);
    if (flight.age >= flight.nextTrail && flight.age < 1.2) {
      flight.nextTrail = flight.age + .12;
      this.blood.hit(p.x, p.y + flight.center, p.z, 0, 0, .4);
    }
    if (pose.y < .001 && flight.age > .1) {
      if (!flight.landed) {
        // Ground the actual animated body rather than letting the rotated feet sink.
        groundActorBody(enemy, this.blood.groundHeight(p.x, p.z));
        flight.landingY = p.y;
        flight.landed = true; enemy.mixer.timeScale = 0;
        this.blood.stain(p.x, p.z, .6);
      }
      p.y = flight.landingY;
    }
    if (pose.gone) {
      enemy.root.removeFromParent(); enemy.mixer.stopAllAction(); enemy.removed = true;
    }
  }
  setView(visible) { this.glass.canvas.style.visibility = visible ? 'visible' : 'hidden'; }
  update(dt) { this.glass.update(dt); }
  reset() { this.glass.reset(); this.setView(false); }
  dispose() { this.glass.dispose(); }
}
