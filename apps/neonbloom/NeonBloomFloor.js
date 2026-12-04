import * as THREE from 'three';

const SIZE = 1024, TILES = 4, METERS = 3.2;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let n = Math.imul(x + 17, 374761393) ^ Math.imul(y + 91, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// Shared physical surface data: 80 cm porcelain, recessed grout and softly
// bevelled edges. Wear changes the finish rather than painting white scratches.
function surfaceData() {
  const height = new Float32Array(SIZE * SIZE), wear = new Float32Array(SIZE * SIZE);
  const packed = new Uint8Array(SIZE * SIZE * 4), normals = new Uint8Array(SIZE * SIZE * 4);
  const tile = SIZE / TILES;
  for (let i = 0; i < 150; i++) {
    const x = hash(i, 8) * SIZE, y = hash(i, 11) * SIZE, length = 8 + hash(i, 9) * 70;
    const angle = hash(i, 5) * Math.PI * 2;
    for (let j = 0; j < length; j++) {
      const px = Math.floor(x + Math.cos(angle) * j + SIZE) % SIZE;
      const py = Math.floor(y + Math.sin(angle) * j + SIZE) % SIZE;
      wear[py * SIZE + px] += Math.sin(j / length * Math.PI) * .1;
    }
  }
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x, p = i * 4, tx = Math.floor(x / tile), ty = Math.floor(y / tile);
    const dx = Math.min((x + .5) % tile, tile - (x + .5) % tile);
    const dy = Math.min((y + .5) % tile, tile - (y + .5) % tile);
    const edge = Math.min(dx, dy), coverage = smooth(.6, 1.55, edge), bevel = smooth(.6, 3.1, edge);
    const grain = hash(x, y), tone = hash(tx, ty), pores = grain > .976 ? (grain - .976) * 16 : 0;
    const waviness = Math.sin(x / SIZE * Math.PI * 12) * Math.sin(y / SIZE * Math.PI * 10);
    height[i] = -.0015 * (1 - bevel) + (grain - .5) * .00008 - pores * .0002 + waviness * .00003;
    const polish = .41 + tone * .1 + waviness * .035 + (grain - .5) * .065 + wear[i];
    packed[p] = Math.round(coverage * 255);
    packed[p + 1] = Math.round(Math.min(1, (.93 * (1 - coverage) + polish * coverage)) * 255);
    packed[p + 2] = Math.round((.27 + tone * .46) * 255);
    packed[p + 3] = 255;
  }
  const texelMeters = METERS / SIZE;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4;
    const dx = (height[y * SIZE + (x + 1) % SIZE] - height[y * SIZE + (x + SIZE - 1) % SIZE]) / (texelMeters * 2);
    const dy = (height[((y + 1) % SIZE) * SIZE + x] - height[((y + SIZE - 1) % SIZE) * SIZE + x]) / (texelMeters * 2);
    const length = Math.hypot(dx, dy, 1);
    normals[i] = Math.round((.5 - dx / length * .5) * 255);
    normals[i + 1] = Math.round((.5 - dy / length * .5) * 255);
    normals[i + 2] = Math.round((.5 + .5 / length) * 255); normals[i + 3] = 255;
  }
  return { packed, normals };
}

export function createBloomFloorMaterials(renderer, resources) {
  const keep = value => (resources.add(value), value);
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const configure = texture => {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = anisotropy;
    texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter; if (texture.isDataTexture) texture.needsUpdate = true; return keep(texture);
  };
  const map = configure(new THREE.TextureLoader().load(new URL('./assets/surfaces/limestone-floor-v1.webp', import.meta.url).href));
  map.colorSpace = THREE.SRGBColorSpace; map.repeat.setScalar(2);
  const data = surfaceData();
  const roughnessMap = configure(new THREE.DataTexture(data.packed, SIZE, SIZE));
  const normalMap = configure(new THREE.DataTexture(data.normals, SIZE, SIZE));

  function material(name, color, finish, grout) {
    const floor = keep(new THREE.MeshStandardMaterial({
      name, color, map, normalMap, normalScale: new THREE.Vector2(1, 1),
      roughnessMap, roughness: finish, metalness: 0, envMapIntensity: .75,
    }));
    floor.userData.bloomFloor = true;
    floor.onBeforeCompile = shader => {
      shader.uniforms.uBloomGrout = { value: new THREE.Color(grout) };
      // World-space coordinates keep joints aligned across the reused kitchen,
      // main dining floor, passage and arcade, regardless of mesh dimensions.
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        vec2 bloomFloorUv = (modelMatrix * vec4(position, 1.0)).xz / ${METERS.toFixed(1)};
        vMapUv = (mapTransform * vec3(bloomFloorUv, 1.0)).xy;
        vNormalMapUv = (normalMapTransform * vec3(bloomFloorUv, 1.0)).xy;
        vRoughnessMapUv = (roughnessMapTransform * vec3(bloomFloorUv, 1.0)).xy;
      `);
      shader.fragmentShader = 'uniform vec3 uBloomGrout;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        vec3 bloomFloorMask = texture2D(roughnessMap, vRoughnessMapUv).rgb;
        diffuseColor.rgb *= mix(.90, 1.10, bloomFloorMask.b);
        diffuseColor.rgb = mix(uBloomGrout, diffuseColor.rgb, bloomFloorMask.r);
      `);
    };
    floor.customProgramCacheKey = () => 'bloom-limestone-floor-v1';
    return floor;
  }
  return {
    tile: material('NeonBloom / limestone porcelain / 80 cm', 0xe3e6e6, 1, 0x64685f),
    inset: material('NeonBloom / graphite stone borders', 0x505e65, 1.12, 0x303b3f),
    industrial: material('NeonBloom / worn service floor', 0xaeb6bb, 1.65, 0x515957),
  };
}
