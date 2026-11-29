from pathlib import Path
p=Path('apps/neonkart/SevenLakesTrackScenery.js')
s=p.read_text(encoding='utf-8')
needle='export function createSevenLakesTrackScenery(scene) {'
insert="""function alpineRidgeGeometry(width, seed) {
  const positions = [], colors = [], indices = [], columns = 48, rows = 9;
  const stone = new THREE.Color(0x455b66), snow = new THREE.Color(0xebf3f0), forest = new THREE.Color(0x24473e);
  for (let i = 0; i <= columns; i++) {
    const u = i / columns, x = (u - .5) * width;
    const peak = Math.exp(-((u - .25) / .16) ** 2) * .72 + Math.exp(-((u - .64) / .14) ** 2) + Math.exp(-((u - .85) / .1) ** 2) * .5;
    const ridge = 38 + peak * 155 + Math.sin(i * 2.7 + seed) * 10 + Math.sin(i * 6.3) * 4;
    for (let j = 0; j <= rows; j++) {
      const f = j / rows, y = -3 + f * ridge;
      positions.push(x, y, Math.sin(i * .8 + j * 2.1 + seed) * 3 * f);
      const color = f > .71 + Math.sin(i * .81) * .055 ? snow : f > .3 ? stone : forest;
      const shade = .82 + .16 * Math.sin(i * 1.7 + j * .5 + seed);
      colors.push(color.r * shade, color.g * shade, color.b * shade);
      if (i < columns && j < rows) {
        const a = i * (rows + 1) + j;
        indices.push(a, a + rows + 1, a + 1, a + 1, a + rows + 1, a + rows + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals(); return geometry;
}

"""
assert needle in s
s=s.replace(needle,insert+needle,1)
needle2="const mountains = mesh(mountainGeometry(), mountain, 'Cordillera de los Andes / cumbres nevadas'); mountains.frustumCulled = false;"
replacement="""const mountains = mesh(mountainGeometry(), mountain, 'Cordillera de los Andes / cumbres nevadas'); mountains.frustumCulled = false;
  const ridgeMaterial = mat(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true }));
  for (const [x, z, width, index] of [[-120,-430,300,0],[160,-440,340,1],[445,-90,330,2],[340,325,310,3],[-130,440,330,4],[-440,70,300,5]]) {
    const ridge = mesh(alpineRidgeGeometry(width, index * 3.1), ridgeMaterial, 'Cordillera / crestas con nieve');
    ridge.position.set(x, 0, z); ridge.lookAt(0, 0, 0);
  }"""
assert needle2 in s
s=s.replace(needle2,replacement,1)
s=s.replace("{ name: 'LAGO NAHUEL HUAPI', x: -18, z: -8, rx: 142, rz: 102 }","{ name: 'LAGO NAHUEL HUAPI', x: -18, z: -8, rx: 168, rz: 142 }",1)
p.write_text(s,encoding='utf-8',newline='\n')
print('alpine ridges and main lake expanded')
