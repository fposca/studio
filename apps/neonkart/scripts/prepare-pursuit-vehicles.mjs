// Runtime copies only: retain the supplied high-resolution originals.
import { createRequire } from 'node:module';
import { realpathSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const dependency = createRequire(realpathSync(path.join(root, 'node_modules/@gltf-transform/cli/bin/cli.js')));
const fromCli = name => import(pathToFileURL(dependency.resolve(name)).href);
const { NodeIO } = await fromCli('@gltf-transform/core');
const { ALL_EXTENSIONS } = await fromCli('@gltf-transform/extensions');
const { weld, simplify, meshopt, prune, resample } = await fromCli('@gltf-transform/functions');
const sharp = (await fromCli('sharp')).default;
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await fromCli('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const triangles = root => root.listMeshes().flatMap(m => m.listPrimitives()).reduce((sum,p) => sum + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION')?.getCount() ?? 0) / 3, 0);
const supported = ['fbi-car', 'ejercito-tanque', 'policia-hielo'];
const requested = process.argv.slice(2);
if (requested.some(name => !supported.includes(name))) throw Error('Unknown pursuit vehicle');
for (const name of requested.length ? requested : supported) {
  const input = path.join(root, `src/assets/neonboy-animaciones/neonkart/enemigos/${name}.glb`);
  const output = path.join(root, `apps/neonkart/models/web/${name}.glb`);
  const doc = await io.read(input), source = doc.getRoot(), before = triangles(source);
  const clips = source.listAnimations().map(a => [a.getName(), a.listChannels().length]);
  await doc.transform(weld(), simplify({simplifier:MeshoptSimplifier,ratio:Math.min(1,(name === 'policia-hielo' ? 35000 : 55000)/before),error:.006}), resample({tolerance:.0001}), prune());
  for (const texture of source.listTextures()) {
    if (!texture.getImage()) continue;
    const alpha = source.listMaterials().some(m => m.getBaseColorTexture() === texture && m.getAlphaMode() !== 'OPAQUE');
    const image = sharp(texture.getImage()).resize(1024,1024,{fit:'inside',withoutEnlargement:true});
    texture.setImage(await (alpha ? image.png() : image.jpeg({quality:87,mozjpeg:true})).toBuffer());
    texture.setMimeType(alpha ? 'image/png' : 'image/jpeg');
  }
  await doc.transform(meshopt({encoder:MeshoptEncoder,level:'high'}));
  await io.write(output,doc);
  const check = (await io.read(output)).getRoot();
  if(JSON.stringify(clips)!==JSON.stringify(check.listAnimations().map(a=>[a.getName(),a.listChannels().length])))throw Error('Animation changed');
  console.log(JSON.stringify({name,bytesBefore:statSync(input).size,bytesAfter:statSync(output).size,trianglesBefore:before,trianglesAfter:triangles(check)}));
}
