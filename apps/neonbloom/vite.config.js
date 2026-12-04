import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const workspaceRoot = fileURLToPath(new URL('../../', import.meta.url));
export default defineConfig({
  root: fileURLToPath(new URL('./', import.meta.url)),
  base: './',
  publicDir: false,
  server: { fs: { allow: [workspaceRoot] } },
  build: {
    outDir: fileURLToPath(new URL('../../dist-neonbloom/', import.meta.url)),
    emptyOutDir: true,
    assetsInlineLimit: 0,
  },
});
