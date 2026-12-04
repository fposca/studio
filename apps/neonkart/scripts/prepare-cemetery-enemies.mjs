// Cemetery apparition and zombie: shared meshes, textures and a lightweight attack clip.
// Original GLBs remain untouched.
import { createRequire } from 'node:module';
import { realpathSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const dependency = createRequire(realpathSync(path.join(root, 'node_modules/@gltf-transform/cli/bin/cli.js')));
const fromCli = name => import(pathToFileURL(dependency.resolve(name)).href);
const { NodeIO } = await fromCli('@gltf-transform/core');
const { ALL_EXTENSIONS } = await fromCli('@gltf-transform/extensions');
const { weld, simplify, meshopt, resample, prune } = await fromCli('@gltf-transform/functions');
const sharp = (await fromCli('sharp')).default;
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await fromCli('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const source = path.join(root, 'src/assets/neonboy-animaciones/neonkart/enemigos');
const output = path.join(root, 'apps/neonkart/models/web');
mkdirSync(output, { recursive: true });
const triangles = doc => doc.getRoot().listMeshes().flatMap(mesh => mesh.listPrimitives()).reduce((sum, p) => sum + (p.getIndices()?.getCount() || p.getAttribute('POSITION').getCount()) / 3, 0);
// Permit collapsing duplicated surface seams from the baked source export.
// Keep existing vertex attributes and bone weights; no rig retargeting.
const actorSimplifier = { ...MeshoptSimplifier, simplify(indices, positions, stride, count, error, flags = []) {
  return MeshoptSimplifier.simplify(indices, positions, stride, count, error, [...flags, 'Permissive']);
} };
for (const [character, walk, attack] of [['fantasma', 'cementerio', null], ['zombie', 'caminando', 'tira-piedra']]) {
  let rig;
  for (const action of [walk, attack].filter(Boolean)) {
    const input = path.join(source, `${character}-${action}.glb`);
    const doc = await io.read(input), r = doc.getRoot();
    const joints = r.listSkins()[0].listJoints().map(n => n.getName());
    if (rig && JSON.stringify(rig) !== JSON.stringify(joints)) throw Error('Cemetery actor: animation rigs differ');
    rig = joints;
    const channels = r.listAnimations()[0]?.listChannels().length;
    if (!channels) throw Error('Cemetery actor: missing animation');
    if (action === attack) {
      for (const node of r.listNodes()) { node.setMesh(null); node.setSkin(null); }
      for (const item of [...r.listMeshes(), ...r.listSkins(), ...r.listMaterials(), ...r.listTextures()]) item.dispose();
      await doc.transform(prune(), resample({ tolerance: .0001 }));
    } else {
      await doc.transform(weld(), simplify({ simplifier: actorSimplifier, ratio: Math.min(1, 24000 / triangles(doc)), error: .006 }), resample({ tolerance: .0001 }));
      for (const texture of r.listTextures()) {
        if (!texture.getImage()) continue;
        const image = sharp(texture.getImage()).resize(1024, 1024, { fit: 'inside', withoutEnlargement: true });
        const usesAlpha = r.listMaterials().some(m => m.getBaseColorTexture() === texture && m.getAlphaMode() !== 'OPAQUE');
        texture.setImage(await (usesAlpha ? image.png() : image.jpeg({ quality: 85, mozjpeg: true })).toBuffer());
        texture.setMimeType(usesAlpha ? 'image/png' : 'image/jpeg');
      }
    }
    await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
    const file = path.join(output, `${character}-${action === attack ? attack + '.anim' : walk}.glb`);
    await io.write(file, doc);
    const check = await io.read(file);
    if (check.getRoot().listAnimations()[0].listChannels().length !== channels) throw Error('Cemetery actor: lost animation channels');
    if (action === walk && JSON.stringify(check.getRoot().listSkins()[0].listJoints().map(n => n.getName())) !== JSON.stringify(rig)) throw Error('Cemetery actor: changed rig');
    console.log(`${path.basename(file)}: ${statSync(input).size} -> ${statSync(file).size} bytes; ${triangles(check)} triangles; ${channels} animation channels`);
  }

}
