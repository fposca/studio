import { createRequire } from 'node:module';
import { realpathSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const requireFromCli = createRequire(realpathSync(path.join(root, 'node_modules/@gltf-transform/cli/bin/cli.js')));
const dep = name => import(pathToFileURL(requireFromCli.resolve(name)).href);
const { NodeIO } = await dep('@gltf-transform/core');
const { ALL_EXTENSIONS } = await dep('@gltf-transform/extensions');
const { meshopt, prune, resample, weld, simplify } = await dep('@gltf-transform/functions');
const sharp = (await dep('sharp')).default;
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await dep('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const sourceDir = path.join(root, 'src/assets/neonboy-animaciones/neonBoom/enemigos');
const outputDir = path.join(root, 'apps/neonbloom/models');
mkdirSync(outputDir, { recursive: true });
const actors = [
  { base: 'new-zombie-walk', clips: ['new-zombie-patada'] },
  { base: 'zombie-gigante-camina', clips: ['zombie-gigante-hechizo','zombie-gigante-patada'] },
  { base: 'andre-camina-zombie', clips: ['andre-inactivo','andre-reaccion-disparo','andre-zombie-ataque','andre-zombie-muerte'] },
  { base: 'mujer-zombie-camina', clips: ['mujer-zombie-inactiva','mujer-zombie-reaccion','zombie-mujer-combo-ataque','zombie-mujer-muere','zombie-mujer-arroja'] },
  { base: 'fat-zombie-camina', clips: ['fat-zombie-inactivo','fat-zombie-reaccion','fat-zombie-patada','fat-zombie-muerte','fat-zombie-arrojar'] },
];
const triangles = doc => doc.getRoot().listMeshes().flatMap(mesh => mesh.listPrimitives()).reduce((sum,p)=>sum+(p.getIndices()?.getCount()||p.getAttribute('POSITION').getCount())/3,0);
const actorSimplifier = { ...MeshoptSimplifier, simplify(indices, positions, stride, count, error, flags=[]) { return MeshoptSimplifier.simplify(indices,positions,stride,count,error,[...flags,'Permissive']); } };
for (const actor of actors.filter(actor => !process.argv[2] || actor.base === process.argv[2])) {
  let rig = null;
  for (const name of [actor.base, ...actor.clips]) {
    const input = path.join(sourceDir, name + '.glb');
    const doc = await io.read(input), tree = doc.getRoot();
    const joints = tree.listSkins()[0]?.listJoints().map(j => j.getName());
    if (!joints?.length || !tree.listAnimations().length) throw Error(name + ': missing rig or animation');
    if (rig && JSON.stringify(rig) !== JSON.stringify(joints)) throw Error(name + ': incompatible rig');
    rig = joints;
    if (name !== actor.base) {
      for (const node of tree.listNodes()) { node.setMesh(null); node.setSkin(null); }
      for (const item of [...tree.listMeshes(), ...tree.listSkins(), ...tree.listMaterials(), ...tree.listTextures()]) item.dispose();
      await doc.transform(prune(), resample({ tolerance: .0001 }));
    } else {
      await doc.transform(weld(), simplify({ simplifier: actorSimplifier, ratio: Math.min(1, 26000/triangles(doc)), error: .005 }), resample({ tolerance: .0001 }));
      for (const texture of tree.listTextures()) {
        if (!texture.getImage()) continue;
        const image = sharp(texture.getImage()).resize(1024, 1024, { fit: 'inside', withoutEnlargement: true });
        const transparent = tree.listMaterials().some(m => m.getBaseColorTexture() === texture && m.getAlphaMode() !== 'OPAQUE');
        texture.setImage(await (transparent ? image.png() : image.jpeg({ quality: 84, mozjpeg: true })).toBuffer());
        texture.setMimeType(transparent ? 'image/png' : 'image/jpeg');
      }
    }
    await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    const output = path.join(outputDir, name + (name === actor.base ? '' : '.anim') + '.glb');
    await io.write(output, doc);
    console.log(name, statSync(input).size, '->', statSync(output).size, 'triangles:', triangles(doc));
  }
}
