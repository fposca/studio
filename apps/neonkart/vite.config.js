import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const workspaceRoot = fileURLToPath(new URL("../../", import.meta.url));

// In the standalone build the city constructor runs in staticOnly mode.
// Replace its mission/traffic modules so no Universe actors or GLBs are shipped.
const excludedCityModules = {
  "./buenosAiresVehicles.js": "addBuenosAiresVehicles",
  "./buenosAiresGroundVehicles.js": "createBuenosAiresGroundVehicles",
  "./buenosAiresActors.js": "createBuenosAiresActors",
  "./buenosAiresFuegoScene.js": "createBuenosAiresFuegoScene",
  "./buenosAiresVigilante.js": "createBuenosAiresVigilante",
  "./buenosAiresTransmitters.js": "createBuenosAiresTransmitters",
  "./storeInvasionVision.js": "createStoreInvasionVision",
};
function kartStaticCity() {
  return {
    name: "neonkart-static-city",
    enforce: "pre",
    resolveId(source, importer) {
      if (importer?.replaceAll("\\", "/").endsWith("/src/game/buenosAiresScenery.js") && excludedCityModules[source])
        return "\0neonkart-static:" + source;
      return null;
    },
    load(id) {
      if (!id.startsWith("\0neonkart-static:")) return null;
      const source = id.slice("\0neonkart-static:".length);
      return `export function ${excludedCityModules[source]}() { throw new Error("Dynamic Universe content is unavailable in NeonKart"); }`;
    },
  };
}

export default defineConfig({
  root: fileURLToPath(new URL("./", import.meta.url)),
  base: "./",
  publicDir: false,
  plugins: [kartStaticCity()],
  server: { fs: { allow: [workspaceRoot] } },
  build: {
    outDir: fileURLToPath(new URL("../../dist-neonkart/", import.meta.url)),
    emptyOutDir: true,
    assetsInlineLimit: 0,
  },
});
