import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
const root = fileURLToPath(new URL('../dist/', import.meta.url)).replace(/[\\/]$/, '');
if (!existsSync(resolve(root, 'index.html'))) { console.error('Primero ejecuta npm run build.'); process.exit(1); }
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const server = createServer((request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
  let file;
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    file = resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + sep)) { response.writeHead(403).end(); return; }
    if (statSync(file).isDirectory()) file = resolve(file, 'index.html');
    if (!statSync(file).isFile()) throw new Error('Not a file');
  } catch { response.writeHead(404).end('No encontrado'); return; }
  response.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': statSync(file).size, 'Cache-Control': 'no-store' });
  if (request.method === 'HEAD') response.end(); else createReadStream(file).pipe(response);
});
server.listen(Number(process.env.NEONBOY_PREVIEW_PORT || 0), '127.0.0.1', () => {
  const url = `http://127.0.0.1:${server.address().port}/`;
  console.log(`NeonBoy listo: ${url}\nCierra esta ventana cuando termines de probar la web.`);
  if (process.platform === 'win32' && !process.env.NEONBOY_NO_BROWSER) {
    const opener = spawn('cmd.exe', ['/c', 'start', '', url], { windowsHide: true, stdio: 'ignore' }); opener.unref();
  }
});
