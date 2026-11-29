export const GRAPHICS_KEY = 'neonkart.graphics.v1';
export const GRAPHICS_PROFILES = Object.freeze({
  low: { label: 'Baja', ratio: 1, pixels: 460000, shadows: false, shadowSize: 512, far: 230, cameraFps: 6, cameraSize: 160, actorDistance: 90 },
  medium: { label: 'Media', ratio: 1.25, pixels: 800000, shadows: false, shadowSize: 512, far: 300, cameraFps: 10, cameraSize: 224, actorDistance: 140 },
  high: { label: 'Alta', ratio: 1.6, pixels: 1500000, shadows: true, shadowSize: 1024, far: 420, cameraFps: 20, cameraSize: 384, actorDistance: 220 },
  ultra: { label: 'Ultra', ratio: 2, pixels: 2400000, shadows: true, shadowSize: 2048, far: 520, cameraFps: 24, cameraSize: 512, actorDistance: 300 },
});
export const mobileGraphics = () => globalThis.Capacitor?.isNativePlatform?.() || /Android|iPhone|iPad/i.test(globalThis.navigator?.userAgent || '') || globalThis.matchMedia?.('(pointer: coarse)').matches || false;
export function normalizeGraphics(value = {}, mobile = mobileGraphics()) {
  return { mode: ['auto', ...Object.keys(GRAPHICS_PROFILES)].includes(value?.mode) ? value.mode : 'auto',
    resolution: [65, 80, 100].includes(value?.resolution) ? value.resolution : 100,
    shadows: ['auto', 'on', 'off'].includes(value?.shadows) ? value.shadows : 'auto',
    frameLimit: [30, 60].includes(value?.frameLimit) ? value.frameLimit : mobile ? 30 : 60,
    driverCamera: value?.driverCamera !== false, showFps: value?.showFps === true };
}
export function readGraphics(storage) {
  try { return normalizeGraphics(JSON.parse((storage || globalThis.localStorage).getItem(GRAPHICS_KEY) || '{}')); }
  catch { return normalizeGraphics(); }
}
export function saveGraphics(value, storage) {
  try { (storage || globalThis.localStorage).setItem(GRAPHICS_KEY, JSON.stringify(normalizeGraphics(value))); return true; }
  catch { return false; }
}
export function graphicsRatio(width, height, dpr, tier, resolution = 100) {
  const profile = GRAPHICS_PROFILES[tier] || GRAPHICS_PROFILES.medium;
  return Math.max(.35, Math.min(Math.max(1, dpr || 1), profile.ratio, Math.sqrt(profile.pixels / Math.max(1, width * height))) * resolution / 100);
}
// React to sustained missed frames, with a grace period for loading. Resolution
// can keep adapting after the lowest tier; recovery is deliberately much slower.
export class KartGraphicsMonitor {
  constructor(mobile = mobileGraphics()) {
    this.mobile = mobile; this.tier = mobile ? 'medium' : 'high'; this.renderScale = 1; this.reset();
  }
  reset() { this.ms = 0; this.frames = 0; this.activeMs = 0; this.slow = 0; this.stableMs = 0; this.late = 0; }
  sample(deltaMs, settings, active) {
    if (!active || deltaMs <= 0 || deltaMs > 1000) { this.reset(); return null; }
    this.ms += deltaMs; this.frames++; this.activeMs += deltaMs;
    if (deltaMs > 1000 / settings.frameLimit * 1.55) this.late++;
    if (this.ms < 1500) return null;
    const measuredFps = this.frames * 1000 / this.ms, fps = Math.round(measuredFps), frameMs = this.ms / this.frames;
    const slow = measuredFps < settings.frameLimit * .9 || this.late / this.frames > .12;
    this.slow = slow ? this.slow + 1 : 0;
    this.stableMs = !slow && measuredFps >= settings.frameLimit * .96 ? this.stableMs + this.ms : 0;
    this.ms = this.frames = this.late = 0;
    if (settings.mode === 'auto' && this.activeMs >= 3000 && this.slow >= 2) {
      const tiers = Object.keys(GRAPHICS_PROFILES), index = tiers.indexOf(this.tier);
      if (index > 0) this.tier = tiers[index - 1];
      else this.renderScale = Math.max(.7, Math.round((this.renderScale - .1) * 10) / 10);
      this.activeMs = 0; this.slow = 0; this.stableMs = 0;
    } else if (settings.mode === 'auto' && this.stableMs >= 12000 && this.renderScale < 1) {
      this.renderScale = Math.min(1, Math.round((this.renderScale + .1) * 10) / 10); this.stableMs = 0;
    }
    return { fps, frameMs: Math.round(frameMs), tier: settings.mode === 'auto' ? this.tier : settings.mode,
      renderScale: settings.mode === 'auto' ? this.renderScale : 1 };
  }
}

// Keep a stable cadence even when requestAnimationFrame arrives slightly early.
// Advancing by one interval avoids drawing twice when inside the tolerance.
export function nextGraphicsFrame(last, now, fps) {
  const interval = 1000 / fps;
  if (last && now - last < interval - .5) return null;
  return last ? last + Math.max(1, Math.floor((now - last + .5) / interval)) * interval : now;
}
