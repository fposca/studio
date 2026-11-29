from pathlib import Path
p=Path('apps/neonkart/SevenLakesNature.js')
s=p.read_text(encoding='utf-8').replace('Math.exp(-((f - crest) / .235) ** 2)', 'Math.exp(-(((f - crest) / .235) ** 2))').replace('Math.exp(-((f - .17) / .15) ** 2)', 'Math.exp(-(((f - .17) / .15) ** 2))')
p.write_text(s,encoding='utf-8')
p=Path('apps/neonkart/SevenLakesTrackScenery.js')
s=p.read_text(encoding='utf-8')
s=s.replace('patagoniaTextures, crossedFoliageGeometry, patagoniaMountains, patagoniaWater', 'patagoniaTextures, patagoniaWater')
s=s.replace("import { createSevenLakesStart }", "import { createPatagoniaForest, patagoniaRelief, patagoniaCliffMaterial } from './SevenLakesNature.js';\nimport { createSevenLakesStart }")
s=s.replace('textures = new Set(), lights = [];','textures = new Set(), lights = [], pending = [];')
s=s.replace('  const sky = canvas(', '''  function loadTexture(url, repeat = true) {
    const texture = new THREE.TextureLoader().load(url.href, t => { if (!alive) t.dispose(); }, undefined, error => console.warn('NeonKart / paisaje', error));
    pending.push(new Promise(resolve => {
      if (texture.image?.complete) return resolve();
      const manager = texture;
      // TextureLoader's shared image cache fires asynchronously; its onUpdate is renderer-owned.
      const original = texture;
      new THREE.ImageLoader().load(url.href, () => resolve(), undefined, resolve);
    }));
    texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
    texture.wrapS = texture.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    textures.add(texture); return texture;
  }
  const sky = canvas(''')
# Replace the loader above with a single request per texture and a settled readiness promise.
a=s.index('  function loadTexture('); b=s.index('  const sky = canvas(',a)
s=s[:a]+'''  function loadTexture(url, repeat = true) {
    let texture;
    pending.push(new Promise(resolve => {
      texture = new THREE.TextureLoader().load(url.href, t => { if (!alive) t.dispose(); resolve(); }, undefined, resolve);
    }));
    texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
    texture.wrapS = texture.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    textures.add(texture); return texture;
  }
'''+s[b:]
s=s.replace('  const groundMap = earthMap.clone();', '''  const cliffMap = loadTexture(new URL('./assets/patagonia-rock-v3.webp', import.meta.url));
  const sprayMap = loadTexture(new URL('./assets/patagonia-cypress-v3.webp', import.meta.url), false);
  const barkMap = loadTexture(new URL('./assets/cemetery/cemetery-bark-v1.webp', import.meta.url));
  const groundMap = earthMap.clone();''')
s=s.replace('const mountain = mat(new THREE.MeshStandardMaterial({ vertexColors: true, bumpMap: maps.stone, bumpScale: .8, roughness: 1, side: THREE.DoubleSide }));','const mountain = mat(patagoniaCliffMaterial(cliffMap));')
a=s.index('  const treeBark ='); b=s.index('  const lakeColors',a);s=s[:a]+s[b:]
s=s.replace('foliage = geo(crossedFoliageGeometry()), ', '')
s=s.replace("const mountains = mesh(patagoniaMountains(), mountain, 'Andes / laderas, roca y nieve'); mountains.frustumCulled = false;", "const highRelief = geo(patagoniaRelief()), lowRelief = geo(patagoniaRelief(224, 40));\n  const mountains = mesh(highRelief, mountain, 'Andes / granito, quebradas y nieve'); mountains.frustumCulled = false;")
a=s.index('  for (const [x, z, height, variant] of treeSites)');b=s.index('  for (let i = 0; i < 170;',a)
s=s[:a]+'''  const plantedSites = treeSites.filter(([x,z]) => nearestTrack(x,z).distance >= TRACK_WIDTH / 2 + 6 &&
    !lakes.some(lake => ((x-lake.x)/(lake.rx*1.06))**2 + ((z-lake.z)/(lake.rz*1.06))**2 < 1));
  const forest = createPatagoniaForest(root, plantedSites, { bark: barkMap, spray: sprayMap, leaves: maps.leaves, farNeedles: maps.needles });
'''+s[b:]
s=s.replace('im.castShadow = batch.m === pine || batch.m === pineLight || batch.m === broadLeaf;', 'im.castShadow = batch.m === rock;')
s=s.replace('const ready = Promise.resolve().then(() => {','const ready = Promise.all(pending).then(() => {')
s=s.replace('return { root, cameraSolids:', '''return { root, setQuality(tier) {
      forest.setQuality(tier); mountains.geometry = tier === 'low' || tier === 'medium' ? lowRelief : highRelief;
    }, cameraSolids:''')
s=s.replace('gantry.update(time, racing, countdown); lakeTime.value = time;', 'gantry.update(time, racing, countdown); lakeTime.value = time; forest.update(time, position);')
s=s.replace('alive = false; reflection.dispose();', 'alive = false; forest.dispose(); reflection.dispose();')
p.write_text(s,encoding='utf-8')
p=Path('apps/neonkart/assets/siete-lagos-nature-v3.prompts.txt')
s=p.read_text(encoding='utf-8').replace('patagonia-cypress-v3.png','patagonia-cypress-v3.webp').replace('patagonia-rock-v3.jpg','patagonia-rock-v3.webp');p.write_text(s,encoding='utf-8')
print('Integrated volumetric forest, terrain relief, slope-driven snow and shared texture assets.')
