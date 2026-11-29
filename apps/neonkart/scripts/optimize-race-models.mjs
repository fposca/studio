// Generate runtime assets without changing the original models or Universe assets.
import { createRequire } from 'node:module';
import { realpathSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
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
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder,
});
const directory = path.join(root, 'apps/neonkart/models');
const output = path.join(directory, 'optimized');
mkdirSync(output, { recursive: true });
const actors = ['neonkart-neonboy', 'neonkart-enemy-devil', 'neonkart-enemy-reptil', 'neonkart-enemy-zombie',
  'viejo-caminando', 'viejo-respirando', 'viejo-cae', 'saladino', 'wheelchair', 'witch', 'police'];
const triangles = doc => doc.getRoot().listMeshes().reduce((n, mesh) => n + mesh.listPrimitives().reduce((sum, p) =>
  sum + (p.getIndices()?.getCount() || p.getAttribute('POSITION')?.getCount() || 0) / 3, 0), 0);
const structure = doc => ({
  skins: doc.getRoot().listSkins().map(s => s.listJoints().map(j => j.getName())),
  animations: doc.getRoot().listAnimations().map(a => ({ name: a.getName(), channels: a.listChannels().length })),
  textures: doc.getRoot().listTextures().map(t => t.getImage()?.length),
});
const report = [];
for (const name of [...actors, 'citadel']) {
  const input = name === 'citadel' ? path.join(root, 'src/assets/3destatic/crimson-citadel.chapter11.glb') : path.join(directory, name + '.glb');
  const doc = await io.read(input), before = triangles(doc), original = structure(doc);
  const ratio = name.startsWith('neonkart-') ? .3 : name === 'citadel' ? .2 : .16;
  await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error: .006 }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const file = path.join(output, name + '.glb');
  await io.write(file, doc);
  const verified = await io.read(file);
  if (JSON.stringify(structure(verified)) !== JSON.stringify(original)) throw new Error('Rig, clips or textures changed: ' + name);
  const after = triangles(verified);
  if ((before > 50000 && after > before * .55) || after <= 0) throw new Error('Unexpected geometry budget: ' + name);
  const entry = { name, trianglesBefore: before, trianglesAfter: after, bytesBefore: statSync(input).size, bytesAfter: statSync(file).size };
  report.push(entry); console.log(JSON.stringify(entry));
}
for (const name of ['viejo-respirando', 'viejo-cae']) {
  const doc = await io.read(path.join(output, name + '.glb'));
  const root = doc.getRoot(), channels = root.listAnimations()[0]?.listChannels().length;
  for (const mesh of root.listMeshes()) mesh.dispose();
  for (const material of root.listMaterials()) material.dispose();
  for (const texture of root.listTextures()) texture.dispose();
  for (const skin of root.listSkins()) skin.dispose();
  const file = path.join(output, name + '.anim.glb');
  await io.write(file, doc);
  const checked = await io.read(file);
  if (checked.getRoot().listMeshes().length || checked.getRoot().listAnimations()[0]?.listChannels().length !== channels)
    throw new Error('Animation extraction failed: ' + name);
  console.log(name + ' animation: ' + statSync(file).size + ' bytes');
}
// The runtime 3D assets are already LODs. A smaller texture atlas is enough
// for their on-screen size and cuts transfer and GPU memory on the web.
const runtime = path.join(directory, 'web');
mkdirSync(runtime, { recursive: true });
for (const name of [...actors, 'citadel']) {
  const input = path.join(output, name + '.glb'), doc = await io.read(input);
  const root = doc.getRoot(), original = structure(doc);
  for (const texture of root.listTextures()) {
    const image = texture.getImage(), mime = texture.getMimeType();
    if (!image) continue;
    const resized = sharp(image).resize(512, 512, { fit: 'inside', withoutEnlargement: true });
    texture.setImage(await (mime === 'image/webp' ? resized.webp({ quality: 80, effort: 5 }) : resized.jpeg({ quality: 80, mozjpeg: true })).toBuffer());
  }
  const file = path.join(runtime, name + '.glb');
  await io.write(file, doc);
  const checked = await io.read(file);
  const rebuilt = structure(checked);
  if (JSON.stringify({ skins: rebuilt.skins, animations: rebuilt.animations }) !==
      JSON.stringify({ skins: original.skins, animations: original.animations }) || rebuilt.textures.length !== original.textures.length)
    throw new Error('Runtime model changed rig, clips or texture count: ' + name);
  console.log(name + ' runtime: ' + statSync(input).size + ' -> ' + statSync(file).size + ' bytes');
}
// Animation-only clips are almost entirely transform data. Meshopt compresses
// their repeated keyframes without touching the source clips or animation rigs.
for (const name of ['viejo-respirando', 'viejo-cae', 'saladino-idle', 'saladino-cast',
  'saladino-fall', 'witch-cast', 'witch-fall']) {
  const input = path.join(name.startsWith('viejo-') ? output : directory, name + '.anim.glb');
  const doc = await io.read(input), original = structure(doc);
  await doc.transform(resample({ tolerance: .0001 }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const file = path.join(runtime, name + '.anim.glb');
  await io.write(file, doc);
  const checked = structure(await io.read(file));
  if (JSON.stringify({ skins: checked.skins, animations: checked.animations }) !==
      JSON.stringify({ skins: original.skins, animations: original.animations }) || checked.textures.length)
    throw new Error('Runtime animation changed rig or clip channels: ' + name);
  console.log(name + ' clip: ' + statSync(input).size + ' -> ' + statSync(file).size + ' bytes');
}
writeFileSync(path.join(output, 'optimization-report.json'), JSON.stringify(report, null, 2) + '\n');
