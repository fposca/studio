import { mergeConfig } from "vite";
import { fileURLToPath } from "node:url";
import base from "./vite.config.js";
export default mergeConfig(base, { build: { outDir: fileURLToPath(new URL("../../dist-neonkart-android/", import.meta.url)) } });
