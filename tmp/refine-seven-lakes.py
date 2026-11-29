from pathlib import Path

p = Path('apps/neonkart/SevenLakesTrackScenery.js')
s = p.read_text(encoding='utf-8')
s = s.replace("import { createStartGantry } from './StartGantry.js';", "import { createSevenLakesStart } from './SevenLakesStart.js';\nimport { patagoniaTextures, crossedFoliageGeometry, patagoniaMountains, patagoniaWater } from './SevenLakesDetails.js';")
start = s.index('function mountainGeometry(')
end = s.index('function lakeGeometry(', start)
s = s[:start] + s[end:]
start = s.index('function alpineRidgeGeometry(')
end = s.index('export function createSevenLakesTrackScenery', start)
s = s[:start] + s[end:]
s = s.replace('createSevenLakesTrackScenery(scene)', 'createSevenLakesTrackScenery(scene, renderer)')
s = s.replace('const geometries = new Set()', 'let alive = true;\n  const geometries = new Set()')
s = s.replace("g.addColorStop(0, '#326ab0'); g.addColorStop(.39, '#70a4d0'); g.addColorStop(.53, '#91bace'); g.addColorStop(.64, '#9fc4d0'); g.addColorStop(1, '#54747b');", "g.addColorStop(0, '#2169b8'); g.addColorStop(.39, '#619dce'); g.addColorStop(.53, '#b1d5e2'); g.addColorStop(.64, '#9dbec5'); g.addColorStop(1, '#54747b');")
s = s.replace('scene.environmentIntensity = .55', 'scene.environmentIntensity = .4')
s = s.replace('new THREE.Fog(0x85b0c0, 500, 1500)', 'new THREE.Fog(0xa0c5d2, 450, 1150)')
s = s.replace("const asphaltMap = canvas(512, 512", "const asphaltMap = canvas(1024, 1024")
s = s.replace("'#69747c'", "'#747976'").replace('i < 31000', 'i < 140000')
s = s.replace("c.fillStyle = `rgba(${v},${v+5},${v+8},.17)`", "c.fillStyle = `rgba(${v},${v+5},${v+8},.32)`")
s = s.replace('const road = mat(', 'const maps = patagoniaTextures(canvas, rand);\n  const groundMap = earthMap.clone(); groundMap.repeat.set(105, 105); textures.add(groundMap);\n  const road = mat(')
s = s.replace('bumpScale: .035, color: 0x777c7b, roughness: .88', 'bumpScale: .055, color: 0xb5b6ae, roughness: .82')
s = s.replace('map: earthMap, bumpMap: earthMap, bumpScale: .16, color: 0x83a381', 'map: groundMap, bumpMap: groundMap, bumpScale: .08, color: 0x85966a')
s = s.replace('color: 0x747f7c, flatShading: true, roughness: .92', 'map: maps.stone, bumpMap: maps.stone, bumpScale: .12, color: 0xa1a59a, roughness: .92')
s = s.replace('vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide', 'vertexColors: true, bumpMap: maps.stone, bumpScale: .8, roughness: 1, side: THREE.DoubleSide')
s = s.replace('color: 0x8a6442, roughness: .9, metalness: .05', 'map: maps.timber, bumpMap: maps.timber, bumpScale: .065, color: 0xb8a487, roughness: .9')
s = s.replace('color: 0x97734e, roughness: .86', 'map: maps.timber, bumpMap: maps.timber, bumpScale: .065, color: 0xd9d1b8, roughness: .86')
s = s.replace('color: 0x594938, roughness: 1, flatShading: true', 'map: maps.timber, bumpMap: maps.timber, bumpScale: .14, color: 0x695647, roughness: 1')
s = s.replace('color: 0x285b49, roughness: 1, flatShading: true', 'map: maps.needles, color: 0xc2ceb2, roughness: .96, alphaTest: .4, side: THREE.DoubleSide')
s = s.replace('color: 0x407460, roughness: 1, flatShading: true', 'map: maps.needles, color: 0x93aa9d, roughness: .96, alphaTest: .4, side: THREE.DoubleSide')
s = s.replace('color: 0x6a8d4c, roughness: 1, flatShading: true', 'map: maps.leaves, color: 0xc1c8a8, roughness: .98, alphaTest: .4, side: THREE.DoubleSide')
start = s.index('  const lakeMaterials = lakeColors.map(')
end = s.index('  const box = geo(', start)
s = s[:start] + '''  const reflection = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const lakeMaterials = lakeColors.map(color => mat(patagoniaWater(color, lakeTime, reflection.texture)));
  const waterMeshes = [];
''' + s[end:]
s = s.replace('cone = geo(new THREE.ConeGeometry(1, 1, 7)), canopy = geo(new THREE.IcosahedronGeometry(1, 1)), stoneGeo = geo(new THREE.IcosahedronGeometry(1, 0))', 'foliage = geo(crossedFoliageGeometry()), stoneGeo = geo(new THREE.IcosahedronGeometry(1, 1))')
start = s.index('  const mountains = mesh(')
end = s.index('  for (const [index, lake]', start)
s = s[:start] + "  const mountains = mesh(patagoniaMountains(), mountain, 'Andes / laderas, roca y nieve'); mountains.frustumCulled = false;\n" + s[end:]
s = s.replace("water.position.set(lake.x, -1.78, lake.z); water.renderOrder = 1;", "water.position.set(lake.x, -1.78, lake.z); water.renderOrder = 1; waterMeshes.push(water);")
s = s.replace('j < 11', 'j < 36').replace('2 / 11 + index', '2 / 36 + index')
s = s.replace("mesh(ribbon(0, TRACK_WIDTH, -.036)", "mesh(ribbon(0, TRACK_WIDTH, -.036, 3.2)")
s = s.replace("mesh(ribbon(side * (TRACK_WIDTH / 2 + 1.4), 1.2, -.16), gravel, 'Banquina de ruta');", "mesh(ribbon(side * (TRACK_WIDTH / 2 + 1.4), 1.2, -.16), gravel, 'Banquina de ruta');\n    mesh(ribbon(side * (TRACK_WIDTH / 2 + 3), .5, -.13), rock, 'Drenaje de piedra');")
start = s.index('  // Two timber piers')
end = s.index('  // Coihue canopies', start)
s = s[:start] + '''  // Shared plank geometry and instanced fasteners give the piers grain and depth at low draw cost.
  const peg = geo(new THREE.CylinderGeometry(.065, .065, .07, 6));
  for (const [x, z, angle, length] of [[-166, 12, Math.PI / 2, 58], [139, 47, -Math.PI / 2, 40]]) {
    const dockPoint = (dx, dz) => [x + Math.cos(angle) * dx + Math.sin(angle) * dz, z - Math.sin(angle) * dx + Math.cos(angle) * dz];
    for (let i = 0; i < Math.floor(length / .62); i++) {
      const [px, pz] = dockPoint(0, i * .62);
      instance(box, i % 5 ? woodLight : wood, px, -.42 + (i % 3) * .006, pz, 5.6, .19, .58, angle);
      if (i % 2 === 0) for (const side of [-1, 1]) {
        const [bx, bz] = dockPoint(side * 2.25, i * .62); instance(peg, iron, bx, -.31, bz, 1, 1, 1);
      }
      if (i % 7 === 0) for (const side of [-1, 1]) {
        const [px, pz] = dockPoint(side * 2.65, i * .62); instance(trunkGeo, wood, px, -1.2, pz, .9, 3, .9, angle);
        instance(box, iron, px, .08, pz, .5, .12, .5, angle);
      }
    }
    for (const side of [-1, 1]) {
      const [px, pz] = dockPoint(side * 2.15, length / 2 - .3); instance(box, wood, px, -.71, pz, .28, .4, length, angle);
    }
  }
''' + s[end:]
s = s.replace('i < 520', 'i < 710').replace('i < 160', 'i < 230')
s = s.replace('5 + rand() * 9', '8 + rand() * 11').replace('5 + rand() * 11', '8 + rand() * 14')
start = s.index('    if (broad) {')
end = s.index('\n  }\n  for (let i = 0; i < 170;', start)
s = s[:start] + '''    if (broad) {
      for (let cluster = 0; cluster < 3; cluster++) {
        const a = cluster * 2.4 + variant * 10;
        instance(foliage, broadLeaf, x + Math.cos(a) * height * .14, -1.8 + height * (.32 + cluster * .13), z + Math.sin(a) * height * .14, height * .57, height * .5, height * .57, a);
      }
    } else {
      instance(foliage, variant > .42 ? pine : pineLight, x, -1.8, z, height * .6, height, height * .6, variant * Math.PI);
    }
''' + s[end:]
s = s.replace("im.name = 'Siete Lagos / vegetación y detalles'; im.receiveShadow = true;", "im.name = 'Siete Lagos / vegetación y detalles'; im.receiveShadow = true; im.castShadow = batch.m === pine || batch.m === pineLight || batch.m === broadLeaf;")
s = s.replace('const gantry = createStartGantry(root, { sevenLakes: true });', 'const gantry = createSevenLakesStart(root, maps, canvas);')
s = s.replace('0xfff3dd, 1.85', '0xffefd2, 2.5').replace('0xd5edff, 0x3b6553, .75', '0xd5edff, 0x3b6553, .35')
s = s.replace("return { root, cameraSolids: gantry.solids, colliders: [], buildings: [], ready: Promise.resolve(),", '''const ready = Promise.resolve().then(() => {
    if (!alive || !renderer) return;
    // Capture only once: reflections retain the mountains/forest without a second scene render each frame.
    const camera = new THREE.CubeCamera(.5, 900, reflection); camera.position.set(-18, 1.2, -8);
    const background = scene.background, shadowAuto = renderer.shadowMap.autoUpdate;
    waterMeshes.forEach(w => { w.visible = false; }); renderer.shadowMap.autoUpdate = false;
    try { camera.update(renderer, scene); } finally {
      waterMeshes.forEach(w => { w.visible = true; }); renderer.shadowMap.autoUpdate = shadowAuto; scene.background = background;
    }
  });
  return { root, cameraSolids: gantry.solids, colliders: [], buildings: [], ready,''')
s = s.replace('root.removeFromParent(); lights.forEach', 'alive = false; reflection.dispose(); root.removeFromParent(); lights.forEach')
p.write_text(s, encoding='utf-8')

p = Path('apps/neonkart/NeonKartGame.js')
s = p.read_text(encoding='utf-8').replace('createSevenLakesTrackScenery(this.scene)', 'createSevenLakesTrackScenery(this.scene, this.renderer)')
s = s.replace('circuit === "iguazu" || circuit === "caminito" || circuit === "sevenLakes" ? 1.1', 'circuit === "sevenLakes" ? .55 : circuit === "iguazu" || circuit === "caminito" ? 1.1')
s = s.replace('this.graphicsTier === "low" ? 610 : 850', 'this.graphicsTier === "low" ? 780 : 950')
s = s.replace('this.circuit === "floralis" || this.circuit === "sevenLakes") { this.scene.fog.near', 'this.circuit === "floralis") { this.scene.fog.near')
needle = '    this.cockpit.displayInterval = this.graphicsMonitor.mobile ? 1 / 12 : 1 / 20;'
s = s.replace(needle, '    if (this.circuit === "sevenLakes") { this.scene.fog.near = 450; this.scene.fog.far = 1150; }\n' + needle)
p.write_text(s, encoding='utf-8')
print('Updated landscape, forest, reflection, lighting, and start arch.')
