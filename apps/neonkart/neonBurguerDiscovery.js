import { NEONBURGUER_LOT } from './neonBurguerAccess.js';

export const SHOP_DISCOVERY_SECONDS = 10;
export const SHOP_BEACON_INTERVAL = 1.4;

// A roadside introduction is informational: only the real window/door grants entry.
export class NeonBurguerDiscovery {
  constructor() { this.reset(); }
  reset() { this.remaining = 0; this.shownLap = null; this.visible = false; this.beaconIn = 0; }
  update(dt, { circuit, mode, x, z, lap = 0, visits = 0, entrance = null, tutorial = null }) {
    this.visible = false;
    if (!['city', 'tutorial'].includes(circuit)) return;
    if (visits > 0 || entrance) { this.remaining = 0; return; }
    if (mode !== 'race' || (tutorial && (tutorial.held || tutorial.current.id !== 'finish'))) return;
    this.remaining = Math.max(0, this.remaining - Math.max(0, dt));
    const lot = NEONBURGUER_LOT;
    const besideShop = x >= 10 && x <= lot.roadEdge
      && z >= lot.entryZ - 56 && z <= lot.exitZ + 8;
    if (besideShop && this.shownLap !== lap) {
      this.shownLap = lap;
      this.remaining = SHOP_DISCOVERY_SECONDS;
      this.beaconIn = 0;
    }
    this.visible = this.remaining > 0;
    if (!this.visible) return false;
    this.beaconIn = Math.max(0, this.beaconIn - Math.max(0, dt));
    if (this.beaconIn <= 0) { this.beaconIn = SHOP_BEACON_INTERVAL; return true; }
    return false;
  }
  get state() {
    return this.visible ? { remaining: this.remaining, duration: SHOP_DISCOVERY_SECONDS } : null;
  }
}
