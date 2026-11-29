import * as THREE from 'three';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { flyingHazardHit } from './infernalHazardRules.js';

const STATIONS = Object.freeze([
  { progress: .17, side: 1, offset: 0 },
  { progress: .37, side: -1, offset: 4.4 },
  { progress: .61, side: 1, offset: 2.6 },
  { progress: .84, side: -1, offset: 6.2 },
]);

export class SevenLakesHazards {
  constructor(scene, effects, { onPlayer, onRival, onSound }) {
    this.root = new THREE.Group(); this.root.name = 'Siete Lagos / desprendimientos de roca'; scene.add(this.root);
    this.onPlayer = onPlayer; this.onRival = onRival; this.onSound = onSound;
    this.geometries = []; this.materials = [];
    const geo = g => (this.geometries.push(g), g), mat = m => (this.materials.push(m), m);
    const stone = mat(new THREE.MeshStandardMaterial({ color: 0x777b76, roughness: .93, flatShading: true }));
    const stripe = mat(new THREE.MeshBasicMaterial({ color: 0xffc962, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }));
    const rockGeometry = geo(new THREE.IcosahedronGeometry(1.5, 1));
    const ringGeometry = geo(new THREE.RingGeometry(2.6, 3.05, 32));
    this.rocks = STATIONS.map((station, index) => {
      const group = new THREE.Group(); this.root.add(group);
      const body = new THREE.Mesh(rockGeometry, stone); body.scale.set(1.05, .79, .94); body.castShadow = true; group.add(body);
      const marker = new THREE.Mesh(ringGeometry, stripe); marker.rotation.x = -Math.PI / 2; marker.position.y = .07;
      const path = sampleTrack(station.progress, -station.side * 4); marker.position.x = path.position.x; marker.position.z = path.position.z;
      this.root.add(marker);
      return { ...station, index, group, body, marker, previous: new THREE.Vector3(), current: new THREE.Vector3(), phase: '', hits: new Set() };
    });
    this.reset();
  }
  reset() {
    this.time = 0;
    for (const rock of this.rocks) { rock.phase = ''; rock.group.visible = false; rock.marker.visible = false; rock.hits.clear(); }
  }
  update(dt, actors) {
    if (dt <= 0) return;
    this.time += dt;
    for (const rock of this.rocks) {
      const cycle = (this.time + rock.offset) % 9.4;
      const phase = cycle < 1.3 ? 'warning' : cycle < 4.35 ? 'rolling' : 'off';
      if (phase !== rock.phase) {
        if (phase === 'warning') { rock.hits.clear(); this.onSound('lakesRockWarning', rock.marker.position); }
        if (phase === 'rolling') this.onSound('lakesRockRoll', sampleTrack(rock.progress).position);
        rock.phase = phase;
      }
      rock.marker.visible = phase === 'warning';
      rock.marker.material.opacity = .45 + .35 * Math.sin(this.time * 13);
      rock.group.visible = phase === 'rolling';
      if (phase !== 'rolling') continue;
      const laneAt = age => rock.side * (TRACK_WIDTH / 2 + 7 - (TRACK_WIDTH + 14) * Math.max(0, Math.min(1, (age - 1.3) / 3.05)));
      const prevCycle = (this.time - dt + rock.offset) % 9.4;
      const oldLane = laneAt(prevCycle > cycle ? 1.3 : Math.max(1.3, prevCycle));
      const nextLane = laneAt(cycle);
      const before = sampleTrack(rock.progress, oldLane).position;
      const after = sampleTrack(rock.progress, nextLane).position;
      rock.previous.set(before.x, 1.28, before.z); rock.current.set(after.x, 1.28, after.z);
      rock.group.position.copy(rock.current);
      rock.body.rotation.x += dt * 4.2; rock.body.rotation.z += dt * 2.6;
      for (const actor of actors) {
        if (rock.hits.has(actor.id) || (actor.from.y > 1.6 && actor.to.y > 1.6)) continue;
        if (!flyingHazardHit(rock.previous, rock.current, actor, 2.45)) continue;
        rock.hits.add(actor.id);
        const hit = actor.id === 'player' ? this.onPlayer('rock', rock.current.clone()) : this.onRival(actor.id, 'rock', rock.current.clone());
        if (hit) this.onSound('lakesRockHit', rock.current);
      }
    }
  }
  dispose() {
    this.root.removeFromParent();
    this.geometries.forEach(g => g.dispose()); this.materials.forEach(m => m.dispose());
  }
}
