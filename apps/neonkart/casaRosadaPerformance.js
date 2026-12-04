const ALL_LIGHTS = Object.freeze(Array.from({ length: 11 }, (_, index) => index));

export function casaRosadaBudget(tier, mobile) {
  if (!mobile) return {
    far: 1050,
    lights: tier === "low" ? [0, 2, 4, 6, 8, 10] : ALL_LIGHTS,
    fine: tier !== "low",
    skyResolution: 2048,
    cameraFps: Infinity,
    cameraSize: Infinity,
  };
  switch (tier) {
    case "low":
      return { far: 270, lights: [0, 8], fine: false, skyResolution: 1024, cameraFps: 5, cameraSize: 144 };
    case "high":
      return { far: 600, lights: [0, 2, 4, 6, 8, 9, 10], fine: true, skyResolution: 1024, cameraFps: 10, cameraSize: 224 };
    case "ultra":
      return { far: 850, lights: ALL_LIGHTS, fine: true, skyResolution: 1024, cameraFps: 16, cameraSize: 320 };
    default:
      return { far: 390, lights: [0, 4, 8, 10], fine: false, skyResolution: 1024, cameraFps: 6, cameraSize: 160 };
  }
}
