import { KartMissionBeacon } from './KartMissionBeacon.js';
import { COLLECTIBLES } from './KartCollectibles.js';
import { sampleTrack, TRACK_WIDTH } from './track.js';
import { supportsOnFoot } from './kartOnFootRules.js';
import { FOOT_MISSIONS, FOOT_MISSION_RADIUS } from './kartFootMissionRules.js';

export class KartFootMission {
  constructor(game) {
    this.game = game;
    this.config = FOOT_MISSIONS[game.circuit] || FOOT_MISSIONS.city;
    this.visual = new KartMissionBeacon({ color: this.config.color, circuit: game.circuit, name: this.config.name,
      reward: COLLECTIBLES.find(item => item.id === game.circuit)?.name || "OBJETO COLECCIONABLE",
      objective: game.combat.status.objective });
    this.root = this.visual.root;
    this.root.name = `Misión opcional / ${this.config.name}`;
    const lane = TRACK_WIDTH / 2 - 2.1;
    const offsets = [0, .045, -.045, .09, -.09];
    let location;
    for (const offset of offsets) {
      for (const side of [1, -1]) {
        const point = sampleTrack(this.config.progress + offset, side * lane).position;
        if (game.onFoot.canStand(point.x, point.z)) { location = point; break; }
      }
      if (location) break;
    }
    location ||= sampleTrack(this.config.progress, lane).position;
    this.root.position.copy(location);
    this.root.position.y = .035;
    this.position = location.clone();
    this.position.y = 0;
    game.scene.add(this.root);
    this.reset();
  }

  reset() {
    this.state = { completed: false };
    this.distance = Infinity;
    this.near = false;
    this.root.visible = false;
    this.visual.reset();
  }

  get status() {
    return { name: this.config.name, task: this.config.task, reward: this.game.collectibles.state.ids.includes(this.game.circuit) ? "YA CONSEGUIDO" : "OBJETO UNICO", completed: this.state.completed,
      firstObjective: this.game.combat.status.objective,
      near: this.near, distance: Math.ceil(this.distance), available: this.game.circuit !== "underwater" && this.game.circuit !== "tutorial" && supportsOnFoot(this.game.skin.id) };
  }

  interact() {
    if (this.game.tutorial && (this.game.tutorial.held || this.game.tutorial.current.id !== 'mission')) return false;
    if (this.game.circuit === 'underwater' || this.game.mode !== 'race' || !supportsOnFoot(this.game.skin.id) || !this.game.onFoot.active || this.state.completed) return false;
    this.distance = this.game.player.root.position.distanceTo(this.position);
    this.near = this.distance <= FOOT_MISSION_RADIUS;
    if (!this.near) return false;
    this.state.completed = true;
    this.visual.complete();
    this.game.completeFootMission();
    return true;
  }

  update(dt) {
    const available = this.game.circuit !== "underwater" && (!this.game.tutorial || this.game.tutorial.current.id === "mission") && supportsOnFoot(this.game.skin.id);
    this.root.visible = available && this.game.mode === 'race' && (!this.state.completed || this.visual.finishAge < .85);
    if (!this.root.visible) return;
    this.distance = this.game.player.root.position.distanceTo(this.position);
    this.near = this.distance <= FOOT_MISSION_RADIUS;
    this.root.visible = this.visual.update(dt, {
      near: this.near, onFoot: this.game.onFoot.active, channeling: false,
      progress: this.state.completed ? 1 : 0, distance: this.distance, camera: this.game.camera,
    });
  }

  dispose() {
    this.visual.dispose();
  }
}
