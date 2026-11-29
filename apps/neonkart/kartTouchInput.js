export function kartStickInput(dx, dy, radius) {
  if (![dx, dy, radius].every(Number.isFinite) || radius <= 0) return { x: 0, y: 0, px: 0, py: 0 };
  const distance = Math.hypot(dx, dy), scale = distance > radius ? radius / distance : 1;
  const px = dx * scale, py = dy * scale;
  const axis = value => Math.abs(value) < .12 ? 0 : Math.sign(value) * (Math.abs(value) - .12) / .88;
  return { x: axis(px / radius), y: axis(py / radius), px, py };
}

export function usesKartTouchControls() {
  return Boolean(globalThis.Capacitor?.isNativePlatform?.() || /Android|iPhone|iPad/i.test(globalThis.navigator?.userAgent || '') || globalThis.matchMedia?.('(pointer: coarse)').matches);
}
