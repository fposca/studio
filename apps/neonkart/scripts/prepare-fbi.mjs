// Compact runtime copies; supplied models remain untouched.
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
for (const actor of ['fbi']) {
  let rig;
  for (const action of ['camina', 'dispara']) {
    const input = path.join(source, `${action === 'camina' ? 'gorod-fbi-camina' : 'gordo-fbi-dispara'}.glb`);
    const doc = await io.read(input), r = doc.getRoot();
    const joints = r.listSkins()[0].listJoints().map(n => n.getName());
    if (rig && JSON.stringify(rig) !== JSON.stringify(joints)) throw Error(`${actor}: animation rigs differ`);
    rig = joints;
    const channels = r.listAnimations()[0]?.listChannels().length;
    if (!channels) throw Error(`${actor}: missing animation`);
    if (action === 'dispara') {
      // Animation clips target the walk model's bones; don't download its textures twice.
      for (const node of r.listNodes()) { node.setMesh(null); node.setSkin(null); }
      for (const item of [...r.listMeshes(), ...r.listSkins(), ...r.listMaterials(), ...r.listTextures()]) item.dispose();
      await doc.transform(prune(), resample({ tolerance: .0001 }));
    } else {
      await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: .38, error: .003 }), resample({ tolerance: .0001 }));
      for (const texture of r.listTextures()) {
        if (!texture.getImage()) continue;
        texture.setImage(await sharp(texture.getImage()).resize(1024, 1024, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85, mozjpeg: true }).toBuffer()); texture.setMimeType('image/jpeg');
      }
    }
    await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
    const file = path.join(output, `${actor}-${action === 'dispara' ? 'dispara.anim' : 'camina'}.glb`);
    await io.write(file, doc);
    const check = (await io.read(file)).getRoot();
    if (check.listAnimations()[0].listChannels().length !== channels) throw Error(`${actor}: lost animation channels`);
    if (action === 'camina' && JSON.stringify(check.listSkins()[0].listJoints().map(n => n.getName())) !== JSON.stringify(rig)) throw Error(`${actor}: changed rig`);
    console.log(`${path.basename(file)}: ${statSync(input).size} -> ${statSync(file).size} bytes`);
  }
}
