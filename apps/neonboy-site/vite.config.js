import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  root: fileURLToPath(new URL('./', import.meta.url)),
  base: '/',
  plugins: [{
    name: 'bundled-game-directory-indexes',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const match = request.url.match(/^\/(jugar|halloween|discografia)\/?(?:\?.*)?$/);
        if (match) request.url = '/' + match[1] + '/index.html';
        next();
      });
    },
  }],
  build: { outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 0 },
});
