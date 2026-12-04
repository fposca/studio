// On-foot Neonboy: skinned actor, animation-only clips and empty vehicle.
// --icecream / --fast / --morgue select the additional character packs.
// --actors-only refreshes character visuals without rebuilding clips or vehicles.
// --idle-only extracts the original black NeonBoy idle animation.
// Original GLBs remain untouched.
import { createRequire } from 'node:module';
import { realpathSync, mkdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const dependency = createRequire(realpathSync(path.join(root, 'node_modules/@gltf-transform/cli/bin/cli.js')));
const fromCli = name => import(pathToFileURL(dependency.resolve(name)).href);
const { NodeIO } = await fromCli('@gltf-transform/core');
const { ALL_EXTENSIONS, EXTTextureWebP } = await fromCli('@gltf-transform/extensions');
const { weld, simplify, meshopt, resample, prune } = await fromCli('@gltf-transform/functions');
const sharp = (await fromCli('sharp')).default;
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await fromCli('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const icecream = process.argv.includes('--icecream'), fast = process.argv.includes('--fast'), morgue = process.argv.includes('--morgue'), idleOnly = process.argv.includes('--idle-only');
const source = path.join(root, 'src/assets/neonboy-animaciones/neonkart', icecream || fast || morgue || idleOnly ? '' : 'enemigos');
const output = path.join(root, 'apps/neonkart/models/web');
mkdirSync(output, { recursive: true });
const triangles = doc => doc.getRoot().listMeshes().flatMap(mesh => mesh.listPrimitives()).reduce((sum, p) => sum + (p.getIndices()?.getCount() || p.getAttribute('POSITION').getCount()) / 3, 0);
// The baked UV atlas has many seams. Never use Permissive simplification here:
// it crosses atlas islands and projects unrelated colors onto the face/clothing.
// A target is only a budget: keep more triangles whenever seams prevent reduction.
const geometryBudget = 65000;
const actorsOnly = process.argv.includes('--actors-only');
let rig;
const jobs = idleOnly ? [['neonboy-inactivo', true, 0]] : morgue ? [['neonboy-morgue-camina', false, geometryBudget], ['neonboy-morgue-dispara', true, 0], ['auto-morgue', false, geometryBudget]] : fast ? [['neonboy-amarillo-corriendo', false, geometryBudget], ['neonboy-amarillo-dispara', true, 0], ['auto-amarillo-deportivo', false, geometryBudget]] : icecream ? [['neonboy-helado-camianndo', false, geometryBudget], ['neonboy-helado-dispara', true, 0], ['camioneta-helados', false, geometryBudget]] : [['neonboy-corriendo', false, geometryBudget], ['neonboy-disparo', true, 0], ['neonboy-patada', true, 0], ['neonkart-solo', false, geometryBudget]];
for (const [name, clipOnly, budget] of jobs) {
  const vehicle = name === 'neonkart-solo' || name === 'camioneta-helados' || name === 'auto-amarillo-deportivo' || name === 'auto-morgue';
  if (actorsOnly && (vehicle || clipOnly)) continue;
  const input = path.join(source, `${name}.glb`), doc = await io.read(input), r = doc.getRoot();
  const joints = r.listSkins()[0]?.listJoints().map(n => n.getName());
  if (!vehicle) {
    if (rig && JSON.stringify(rig) !== JSON.stringify(joints)) throw Error('On-foot rigs differ');
    rig = joints;
  }
  const channels = r.listAnimations()[0]?.listChannels().length || 0;
  if (!vehicle && !channels) throw Error('Missing player animation');
  if (clipOnly) {
    for (const node of r.listNodes()) { node.setMesh(null); node.setSkin(null); }
    for (const item of [...r.listMeshes(), ...r.listSkins(), ...r.listMaterials(), ...r.listTextures()]) item.dispose();
    await doc.transform(prune(), resample({ tolerance: .0001 }));
  } else {
    // Close-up playable characters keep their original topology and skin weights.
    // Only parked vehicles use seam-preserving simplification.
    await doc.transform(weld());
    if (vehicle) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, budget / triangles(doc)), error: .001 }));
    await doc.transform(resample({ tolerance: .0001 }), prune());
    doc.createExtension(EXTTextureWebP).setRequired(true);
    for (const texture of r.listTextures()) {
      if (!texture.getImage()) continue;
      // Preserve the source 2K detail. Data maps must not pass through JPEG's
      // chroma subsampling: normals and packed material channels are independent.
      const image = sharp(texture.getImage()).resize(2048, 2048, { fit: 'inside', withoutEnlargement: true });
      const colorMap = r.listMaterials().some(m => m.getBaseColorTexture() === texture || m.getEmissiveTexture() === texture);
      const dataMap = r.listMaterials().some(m => m.getNormalTexture() === texture || m.getMetallicRoughnessTexture() === texture || m.getOcclusionTexture() === texture);
      texture.setImage(await image.webp(colorMap && !dataMap ? { quality: 96, effort: 6 } : { lossless: true, effort: 6 }).toBuffer());
      texture.setMimeType('image/webp');
    }
  }
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeTexcoord: 16, quantizeNormal: 12, quantizeWeight: 16 }));
  const file = path.join(output, `${name.replace('camianndo', 'caminando')}${clipOnly ? '.anim' : ''}.glb`);
  await io.write(file, doc);
  const check = await io.read(file);
  if ((check.getRoot().listAnimations()[0]?.listChannels().length || 0) !== channels) throw Error('Animation channels changed');
  console.log(JSON.stringify({ name, before: statSync(input).size, after: statSync(file).size, triangles: triangles(check), channels }));
}
