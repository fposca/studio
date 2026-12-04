import * as THREE from 'three';
import { citySurface } from '../../src/game/buenosAiresArt.js';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';

export function createCasaRosadaRoadMaterials(mat, textures) {
  let seed = 831;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  function canvasMap(size, draw, color = true) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
    draw(canvas.getContext('2d'), size);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; textures.add(map); return map;
  }
  // Match the aggregate, sealed cracks and varied roughness of 9 de Julio.
  // The ribbon UVs represent 5 x 6 metres; two repeats across keep the grain fine.
  const surface = citySurface('asphalt', 2, 1, { variation: 0, cracks: 1 });
  for (const value of Object.values(surface)) if (value?.isTexture) textures.add(value);
  const asphalt = mat(new THREE.MeshStandardMaterial({ name: 'Casa Rosada / asfalto PBR con grietas y desgaste',
    ...surface, color: 0xadb3bc, bumpScale: .035, roughness: .98, metalness: .08, side: THREE.DoubleSide }));
  asphalt.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 plazaRoadWorld; varying vec2 plazaRoadUv;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      plazaRoadWorld = (modelMatrix * vec4(transformed, 1.)).xyz; plazaRoadUv = uv;`);
    shader.fragmentShader = `varying vec3 plazaRoadWorld; varying vec2 plazaRoadUv;
      float plazaHash(vec2 p){return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453);}
      float plazaNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(plazaHash(i),plazaHash(i+vec2(1.,0.)),f.x),mix(plazaHash(i+vec2(0.,1.)),plazaHash(i+1.),f.x),f.y);}
      ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float lane = plazaRoadUv.x * 5. - ${TRACK_WIDTH / 2}.;
      float wear = (exp(-pow((abs(lane)-3.1)*1.9,2.))+exp(-pow((abs(lane)-8.7)*1.9,2.)))*.15;
      float dust = smoothstep(${(TRACK_WIDTH / 2 - 1.8).toFixed(2)}, ${(TRACK_WIDTH / 2).toFixed(2)}, abs(lane));
      float patches = plazaNoise(plazaRoadWorld.xz*.19)*.23 + plazaNoise(plazaRoadWorld.xz*.031)*.18;
      diffuseColor.rgb *= .77 + patches - wear;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.15,.145,.125), dust*.19);
    `);
  };
  const compileRoad = asphalt.onBeforeCompile;
  asphalt.onBeforeCompile = shader => {
    compileRoad(shader);
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + plazaNoise(plazaRoadWorld.xz*.09)*.24, .49, .94);');
  };
  asphalt.customProgramCacheKey = () => 'casa-rosada-asphalt-v2';
  const paintMap = canvasMap(256, (c, size) => {
    c.fillStyle = '#f0eee4'; c.fillRect(0, 0, size, size);
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 950; i++) { c.globalAlpha = .15 + random() * .65; c.fillRect(random() * size, random() * size, 1 + random() * 3, 1 + random() * 5); }
  });
  const paint = mat(new THREE.MeshStandardMaterial({ map: paintMap, color: 0xf3ebcc, roughness: .93, alphaTest: .4 }));
  const whitePaint = mat(new THREE.MeshStandardMaterial({ map: paintMap, color: 0xf5f3e7, roughness: .93, alphaTest: .4, side: THREE.DoubleSide }));
  const repairMap = canvasMap(256, (c, size) => {
    c.fillStyle = '#303a3b'; c.beginPath(); c.moveTo(18, 17);
    for (let x = 18; x <= 238; x += 11) c.lineTo(x, 13 + random() * 8);
    for (let y = 18; y <= 238; y += 11) c.lineTo(236 + random() * 7, y);
    for (let x = 238; x >= 18; x -= 11) c.lineTo(x, 235 + random() * 7);
    for (let y = 238; y >= 18; y -= 11) c.lineTo(12 + random() * 7, y);
    c.closePath(); c.fill(); c.clip();
    for (let i = 0; i < 6500; i++) { c.fillStyle = i % 2 ? '#b8c2ba1c' : '#101d213c'; c.fillRect(random() * size, random() * size, 1, 1); }
  });
  const repair = mat(new THREE.MeshStandardMaterial({ map: repairMap, alphaTest: .5, roughness: .94,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  const iron = mat(new THREE.MeshStandardMaterial({ color: 0x3c4546, metalness: .55, roughness: .77 }));
  const gap = mat(new THREE.MeshStandardMaterial({ color: 0x242c2b, roughness: 1 }));
  const yellowPaint = mat(new THREE.MeshStandardMaterial({ map: paintMap, color: 0xe5b942,
    roughness: .9, alphaTest: .4, side: THREE.DoubleSide }));
  const skidMap = canvasMap(512, (c, size) => {
    for (const x of [150, 362]) {
      c.strokeStyle = '#121619'; c.lineWidth = 45;
      for (let i = 0; i < 60; i++) {
        const t = i / 60; c.globalAlpha = Math.sin(t * Math.PI) * .43;
        c.beginPath(); c.moveTo(x + Math.sin(t * 3) * 30, t * size);
        c.lineTo(x + Math.sin((t + 1 / 60) * 3) * 30, (t + 1 / 60) * size); c.stroke();
      }
    }
  });
  const skid = mat(new THREE.MeshStandardMaterial({ map: skidMap, transparent: true, depthWrite: false,
    roughness: .86, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const crackMap = canvasMap(512, (c, size) => {
    let x = 220, y = 8; c.lineJoin = 'round'; c.lineCap = 'round';
    const points = [[x, y]];
    while (y < size - 10) { x += (random() - .5) * 75; y += 19 + random() * 22; points.push([x, y]); }
    for (const [width, color] of [[9, '#a9a18b55'], [4, '#171d20de'], [1.3, '#060b0dcc']]) {
      c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(...points[0]);
      for (const point of points.slice(1)) c.lineTo(...point); c.stroke();
    }
    c.strokeStyle = '#171d20b0'; c.lineWidth = 2;
    for (let i = 2; i < points.length - 2; i += 3) {
      const [px, py] = points[i], sign = i % 2 ? -1 : 1;
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + sign * 35, py + 16);
      c.lineTo(px + sign * 75, py + 8); c.lineTo(px + sign * 105, py + 35); c.stroke();
    }
  });
  const cracks = mat(new THREE.MeshStandardMaterial({ map: crackMap, transparent: true, depthWrite: false,
    roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const reflector = mat(new THREE.MeshStandardMaterial({ color: 0xffe5a0, roughness: .22, metalness: .3,
    emissive: 0xffc34e, emissiveIntensity: .12 }));
  return { asphalt, paint, whitePaint, yellowPaint, repair, iron, gap, skid, cracks, reflector };
}

export function addCasaRosadaStreetDetails({ geo, box, instance, surfaces, road }) {
  const repairGeo = geo(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const coverGeo = geo(new THREE.CylinderGeometry(.8, .8, .035, 32));
  const coverRim = geo(new THREE.TorusGeometry(.82, .045, 6, 32).rotateX(Math.PI / 2));
  const curbCount = Math.ceil(TRACK_LENGTH / 1.85), curbLength = TRACK_LENGTH / curbCount;
  for (let i = 0; i < curbCount; i++) for (const side of [-1, 1]) {
    const p = sampleTrack(i / curbCount, side * (TRACK_WIDTH / 2 + .45));
    box(surfaces.stone, p.position.x, .11, p.position.z, .62, .22, curbLength - .035, p.heading);
  }
  for (let i = 0; i < 24; i++) {
    const p = sampleTrack((i + .38) / 24, Math.sin(i * 2.39) * 9.4);
    instance(repairGeo, road.cracks, p.position.x, .137, p.position.z, 2.2 + i % 3, 1, 4 + i % 4, p.heading + Math.sin(i) * .5);
    if (i % 3 === 0) {
      const marks = sampleTrack((i + .75) / 24, i % 2 ? -5 : 5);
      instance(repairGeo, road.skid, marks.position.x, .139, marks.position.z, 2.7, 1, 11 + i % 5, marks.heading + .12);
    }
    if (i % 2 === 0) {
      const patch = sampleTrack((i + .7) / 24, Math.cos(i * 1.9) * 7);
      instance(repairGeo, road.repair, patch.position.x, .134, patch.position.z, 1.4 + i % 3, 1, 2.3 + i % 4, patch.heading);
    }
  }
  const studs = Math.floor(TRACK_LENGTH / 15);
  for (let i = 0; i < studs; i++) {
    const p = sampleTrack((i + .5) / studs);
    box(road.iron, p.position.x, .16, p.position.z, .16, .055, .25, p.heading, true);
    box(road.reflector, p.position.x, .193, p.position.z, .12, .012, .14, p.heading, true);
  }
  for (let i = 0; i < 22; i++) {
    const progress = (i + .42) / 22, side = i % 2 ? -1 : 1;
    const p = sampleTrack(progress, side * (TRACK_WIDTH / 2 - .52));
    box(road.gap, p.position.x, .135, p.position.z, .64, .025, 1.5, p.heading);
    const right = new THREE.Vector3(Math.cos(p.heading), 0, -Math.sin(p.heading));
    const forward = new THREE.Vector3(Math.sin(p.heading), 0, Math.cos(p.heading));
    for (let j = -5; j <= 5; j++) {
      const v = p.position.clone().addScaledVector(forward, j * .125);
      box(road.iron, v.x, .157, v.z, .57, .035, .035, p.heading);
    }
    for (const edge of [-1, 1]) {
      const v = p.position.clone().addScaledVector(right, edge * .31);
      box(road.iron, v.x, .15, v.z, .055, .035, 1.55, p.heading);
    }
    if (i % 3 === 1) {
      const cover = sampleTrack(progress + .009, side * 6.7);
      instance(coverGeo, road.iron, cover.position.x, .146, cover.position.z, 1, 1, 1);
      instance(coverRim, road.gap, cover.position.x, .166, cover.position.z, 1, 1, 1);
      for (let j = -3; j <= 3; j++) box(road.gap, cover.position.x, .166, cover.position.z + j * .17, 1.05, .008, .035);
    }
    if (i % 4 === 2) {
      const patch = sampleTrack(progress + .021, side * 8.4);
      instance(repairGeo, road.repair, patch.position.x, .132, patch.position.z, 1.7, 1, 3.4, patch.heading + .06);
    }
  }
}
