import { Vector3 } from 'three';
import { NEONBURGUER_LOT } from './neonBurguerAccess.js';

const target = new Vector3(NEONBURGUER_LOT.doorX, 4.6, NEONBURGUER_LOT.z);
const view = new Vector3(), projected = new Vector3();
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Project the actual facade into the current camera, including cockpit/on-foot views.
// Offscreen arrows stay inside the HUD-safe area and point toward the shop.
export function neonBurguerBeacon(camera, player, width = 1280, height = 720) {
  camera.updateMatrixWorld();
  view.copy(target).applyMatrix4(camera.matrixWorldInverse);
  projected.copy(target).project(camera);
  const behind = view.z >= -.1;
  let x = projected.x, y = -projected.y;
  if (behind) {
    x = view.x * camera.projectionMatrix.elements[0];
    y = Math.max(.8, Math.abs(view.y * camera.projectionMatrix.elements[5]));
  }
  if (!Number.isFinite(x) || !Number.isFinite(y)) { x = 0; y = 1; }
  // Portrait phones reserve the sides for objectives and controls. A compact
  // compass above the road points from that safe position to the projected shop.
  if (width < 700 && height > width) return {
    x: 50, y: 24, angle: Math.atan2(x * width, -(y + .52) * height) * 180 / Math.PI,
    offscreen: true, distance: Math.round(Math.hypot(target.x - player.x, target.z - player.z)),
  };
  const side = Math.min(.8, Math.max(.48, 1 - 150 / Math.max(1, width)));
  const top = -.52, bottom = height < 560 ? .12 : .38;
  const offscreen = behind || x < -side || x > side || y < top || y > bottom;
  if (offscreen) {
    const ray = Math.min(1, side / Math.max(.0001, Math.abs(x)), (y < 0 ? -top : bottom) / Math.max(.0001, Math.abs(y)));
    x *= ray; y *= ray;
  }
  const angle = offscreen ? Math.atan2(x * width, -y * height) * 180 / Math.PI : 180;
  return { x: (clamp(x, -side, side) + 1) * 50, y: (clamp(y, top, bottom) + 1) * 50,
    angle, offscreen, distance: Math.round(Math.hypot(target.x - player.x, target.z - player.z)) };
}
