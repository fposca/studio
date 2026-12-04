// Build a compact runtime copy of the supplied truck; keep the source intact.
import { createRequire } from 'node:module';
import { realpathSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const dependency = createRequire(realpathSync(path.join(root, 'node_modules/@gltf-transform/cli/bin/cli.js')));
const fromCli = name => import(pathToFileURL(dependency.resolve(name)).href);
const { NodeIO } = await fromCli('@gltf-transform/core');
const { ALL_EXTENSIONS } = await fromCli('@gltf-transform/extensions');
const { weld, simplify, meshopt, resample } = await fromCli('@gltf-transform/functions');
const sharp = (await fromCli('sharp')).default;
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await fromCli('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const input = path.join(root, 'src/assets/neonboy-animaciones/neonkart/enemigos/camioneta-vendeajo.glb');
const output = path.join(root, 'apps/neonkart/models/web/camioneta-vendeajo.glb');
const doc = await io.read(input), r = doc.getRoot();
const animations = r.listAnimations().map(clip => [clip.getName(), clip.listChannels().length]);
console.log('Source:', {meshes:r.listMeshes().length, textures:r.listTextures().length, animations});
await doc.transform(weld(), simplify({simplifier:MeshoptSimplifier,ratio:.08,error:.008}), resample({tolerance:.0001}));
for (const texture of r.listTextures()) {
  const image = texture.getImage(); if (!image) continue;
  texture.setImage(await sharp(image).resize(1024, 1024, {fit:'inside',withoutEnlargement:true}).jpeg({quality:87,mozjpeg:true}).toBuffer()); texture.setMimeType('image/jpeg');
}
await doc.transform(meshopt({encoder:MeshoptEncoder,level:'high'}));
await io.write(output, doc);
const check = (await io.read(output)).getRoot();
if (JSON.stringify(check.listAnimations().map(clip => [clip.getName(),clip.listChannels().length])) !== JSON.stringify(animations)) throw Error('Animation changed');
console.log(`${statSync(input).size} -> ${statSync(output).size} bytes`);
