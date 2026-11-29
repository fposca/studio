import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { nearestTrack, sampleTrack, TRACK_WIDTH } from './track.js';

export function floralisPaving(canvas) {
  const paint = (c, w, h, relief) => {
    c.fillStyle = relief ? '#404040' : '#4c5050'; c.fillRect(0, 0, w, h);
    const unit = 64;
    for (let y = -2; y < 18; y++) for (let x = -2; x < 18; x++) {
      const pattern = ((x + y) % 4 + 4) % 4;
      if (pattern !== 0 && pattern !== 2) continue;
      const bw = (pattern === 0 ? 2 : 1) * unit, bh = (pattern === 2 ? 2 : 1) * unit;
      const variation = Math.sin(x * 27.13 + y * 71.71) * 9;
      const value = Math.round((relief ? 198 : 140) + variation);
      c.fillStyle = `rgb(${value + (relief ? 0 : 4)},${value + (relief ? 0 : 3)},${value})`;
      c.fillRect(x * unit + 2, y * unit + 2, bw - 4, bh - 4);
      c.strokeStyle = relief ? '#ababab' : '#d0cfbd68'; c.lineWidth = 2;
      c.strokeRect(x * unit + 4, y * unit + 4, bw - 8, bh - 8);
      c.fillStyle = relief ? '#929292' : '#343b3d48';
      c.fillRect(x * unit + bw - 5, y * unit + 5, 2, bh - 8);
      c.fillRect(x * unit + 5, y * unit + bh - 5, bw - 8, 2);
    }
    const pixels = c.getImageData(0, 0, w, h);
    let seed = 9817;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = (seed / 4294967296 - .5) * (relief ? 9 : 21);
      for (let channel = 0; channel < 3; channel++) pixels.data[i + channel] += noise;
    }
    c.putImageData(pixels, 0, 0);
  };
  return { map: canvas(1024, 1024, (c, w, h) => paint(c, w, h, false)),
    bump: canvas(1024, 1024, (c, w, h) => paint(c, w, h, true), false) };
}

export function floralisSteel(canvas) {
  const map = canvas(1024, 1024, (c, w, h) => {
    c.fillStyle = '#d2d5d3'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 12; row++) for (let col = 0; col < 6; col++) {
      const value = 198 + Math.round(Math.sin(row * 21.7 + col * 13.2) * 9);
      c.fillStyle = `rgb(${value},${value + 3},${value + 2})`;
      c.fillRect(col * w / 6, row * h / 12, w / 6, h / 12);
      c.strokeStyle = '#596c7766'; c.lineWidth = 1.3;
      c.strokeRect(col * w / 6 + .7, row * h / 12 + .7, w / 6 - 1.4, h / 12 - 1.4);
    }
    for (let i = 0; i < 3800; i++) {
      c.strokeStyle = i % 3 ? '#ffffff0d' : '#1e394809'; c.lineWidth = .5;
      const x = (i * 37.3) % w, y = (i * 71.7) % h;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8 + i % 27, y + .3); c.stroke();
    }
  });
  const roughness = canvas(256, 256, (c, w, h) => {
    for (let y = 0; y < h; y++) {
      const value = Math.round(92 + Math.sin(y * .41) * 9 + Math.sin(y * .11) * 11);
      c.fillStyle = `rgb(${value},${value},${value})`; c.fillRect(0, y, w, 1);
    }
  }, false);
  return { map, roughness };
}

export function floralisWaterNormals(canvas) {
  return canvas(256, 256, (c, w, h) => {
    const pixels = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w * Math.PI * 2, v = y / h * Math.PI * 2, i = (y * w + x) * 4;
      pixels.data.set([128 + 14 * Math.cos(u * 7 + v * 3) + 7 * Math.sin(v * 9),
        128 + 11 * Math.cos(v * 11 + u * 2) + 6 * Math.sin(u * 5), 252, 255], i);
    }
    c.putImageData(pixels, 0, 0);
  }, false);
}

function petalPoint(t, u) {
  const width = .13 + 7.8 * Math.pow(Math.sin(Math.PI * t * .56), 1.35);
  return new THREE.Vector3(u * width, 4.6 + 24 * t - 6 * t * t - 2.2 * u * u * t ** 3 - .7 * u ** 4 * t ** 7,
    .95 + 14 * Math.pow(t, 1.55) + 3.8 * (1 - u * u) * Math.sin(Math.PI * t * .82));
}

function petalGeometry() {
  const positions = [], uvs = [], indices = [], rows = 36, columns = 18;
  for (let y = 0; y <= rows; y++) for (let x = 0; x <= columns; x++) {
    positions.push(...petalPoint(y / rows, x / columns * 2 - 1).toArray()); uvs.push(x / columns, y / rows);
    if (y < rows && x < columns) {
      const a = y * (columns + 1) + x;
      indices.push(a, a + columns + 1, a + 1, a + 1, a + columns + 1, a + columns + 2);
    }
  }
  const geometry = new THREE.BufferGeometry(); geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geometry.computeVertexNormals(); return geometry;
}

export function buildFloralisFlower({ root, geo, mesh, flower, flowerInside, flowerEdge, steel, x, z }) {
  const group = new THREE.Group(); group.name = 'Floralis / escultura de seis pétalos'; group.position.set(x, 0, z); root.add(group);
  const geometry = geo(petalGeometry()), edges = [], rods = [], surfaces = [];
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3 + .22, height = [ .76, 1.13, .8, 1.08, .74, 1.17 ][i];
    const front = new THREE.Object3D();
    front.rotation.y = angle; front.scale.set(i % 2 ? .88 : 1.04, height, i % 2 ? .78 : 1.38); front.updateMatrix();
    surfaces.push(geometry.clone().applyMatrix4(front.matrix));
    for (const side of [-1, 1]) {
      const points = Array.from({ length: 37 }, (_, k) => petalPoint(k / 36, side).applyMatrix4(front.matrix));
      edges.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 44, .065, 5, false));
    }
    const crown = Array.from({length:25}, (_, k) => petalPoint(1, k / 12 - 1).applyMatrix4(front.matrix));
    edges.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crown), 28, .065, 5, false));
    const spine = Array.from({length:16}, (_, k) => petalPoint(.04 + k / 15 * .67, 0).add(new THREE.Vector3(0, -.08, .1)).applyMatrix4(front.matrix));
    rods.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spine), 20, .11, 6, false));
  }
  const petals = geo(mergeGeometries(surfaces)); surfaces.forEach(g => g.dispose());
  mesh(petals, flower, 'Floralis / seis pétalos de acero', group).castShadow = true;
  mesh(petals, flowerInside, 'Floralis / interior de los pétalos', group);
  const rim = mergeGeometries(edges); edges.forEach(g => g.dispose()); mesh(rim, flowerEdge, 'Floralis / bordes soldados', group);
  const axis = mesh(new THREE.CylinderGeometry(.8, 1.45, 4.3, 24), steel, 'Floralis / pedestal de acero', group); axis.position.y = 2.25;
  const hub = mesh(new THREE.SphereGeometry(1, 24, 12), flower, 'Floralis / articulación central', group); hub.position.y = 4.65; hub.scale.set(2.4, 1.1, 2.4);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, top = new THREE.Vector3(Math.sin(a) * 3, 27 + i % 3 * 1.1, Math.cos(a) * 3);
    const points = [new THREE.Vector3(Math.sin(a) * .7, 4.9, Math.cos(a) * .7),
      new THREE.Vector3(Math.sin(a) * 1.4, 14, Math.cos(a) * 1.4), top];
    rods.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, .105, 6, false));
    const tip = mesh(new THREE.SphereGeometry(1, 16, 8), flower, 'Floralis / estambre', group);
    tip.position.copy(top); tip.scale.set(.65, .18, .47); tip.rotation.z = -.2 * Math.sin(a);
  }
  const rodGeometry = mergeGeometries(rods); rods.forEach(g => g.dispose()); mesh(rodGeometry, steel, 'Floralis / tensores y tallos', group);
  return group;
}

export function buildFloralisFence({ instance, beam, mesh, box, cylinder, cone, steel, stone, pavement, x, z }) {
  const nearest = sampleTrack(nearestTrack(x, z).progress).position;
  const angle = Math.atan2(nearest.x - x, nearest.z - z), radius = 46, count = 92, gap = .095;
  const point = (a, r, y) => new THREE.Vector3(x + Math.sin(a) * r, y, z + Math.cos(a) * r);
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count, b = (i + 1) * Math.PI * 2 / count;
    const distance = Math.atan2(Math.sin((a + b) / 2 - angle), Math.cos((a + b) / 2 - angle));
    if (Math.abs(distance) < gap) continue;
    const post = point(a, radius, 1.8);
    instance(box, stone, post.x, .2, post.z, .47, .4, .47, -a);
    instance(box, steel, post.x, 1.86, post.z, .14, 3.48, .14, -a);
    instance(cone, steel, post.x, 3.72, post.z, .12, .3, .12);
    for (const y of [.52, 2.74, 3.2]) beam(steel, point(a, radius, y), point(b, radius, y), .065);
    for (let j = 1; j < 11; j++) {
      const p = point(a + (b - a) * j / 11, radius, 1.8);
      instance(cylinder, steel, p.x, 1.82, p.z, .025, 3.18, .025);
      instance(cone, steel, p.x, 3.49, p.z, .065, .22, .065);
    }
  }
  // A broad pedestrian entrance faces the course; its opening stays off the racing surface.
  for (const side of [-1, 1]) {
    const p = point(angle + side * .12, radius, 0);
    instance(box, stone, p.x, 1.8, p.z, .8, 3.6, .8, -angle);
    instance(box, stone, p.x, 3.72, p.z, 1.03, .24, 1.03, -angle);
  }
  const start = point(angle, 35.5, -.028), end = point(angle, Math.hypot(nearest.x - x, nearest.z - z) - TRACK_WIDTH / 2 - 4, -.028);
  const length = start.distanceTo(end), geometry = new THREE.PlaneGeometry(9, length);
  const uv = geometry.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*9/3.2,uv.getY(i)*length/3.2);
  const path = mesh(geometry, pavement, 'Sendero de acceso a la Floralis');
  path.rotation.set(-Math.PI / 2, 0, -angle); path.position.copy(start).add(end).multiplyScalar(.5);
  return { angle, radius };
}

// Mirror only the sculpture, projecting its inverted geometry onto the water.
// This preserves view-dependent perspective without another world render per frame.
export function createFloralisReflection(sculpture, root, envMap) {
  const reflected = sculpture.clone(true), time = {value:0}, mirrorMaterials = new Map();
  reflected.name = 'Floralis / reflejo sobre el agua'; reflected.scale.y = -1; reflected.position.y = .26;
  reflected.traverse(o => {
    if(!o.isMesh)return;
    o.castShadow = o.receiveShadow = false; o.renderOrder = 3;
    if(!mirrorMaterials.has(o.material)) {
      const material = o.material.clone(); material.envMap = envMap;
      material.transparent = true; material.opacity = .58; material.depthWrite = false;
      material.onBeforeCompile = shader => {
        shader.uniforms.floralisReflectionTime = time;
        shader.vertexShader = 'varying vec3 vFloralisWaterPosition; uniform float floralisReflectionTime;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
          #include <project_vertex>
          vec4 reflectedWorld = modelMatrix * vec4(transformed, 1.0);
          reflectedWorld.y = min(reflectedWorld.y, 0.12);
          float waterHit = (cameraPosition.y - 0.145) / max(0.001, cameraPosition.y - reflectedWorld.y);
          vec3 waterPosition = mix(cameraPosition, reflectedWorld.xyz, waterHit);
          waterPosition.y = 0.145;
          waterPosition.x += 0.035 * sin(waterPosition.z * 3.0 + floralisReflectionTime * 1.1);
          vFloralisWaterPosition = waterPosition;
          gl_Position = projectionMatrix * viewMatrix * vec4(waterPosition, 1.0);
        `);
        shader.fragmentShader = 'varying vec3 vFloralisWaterPosition;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
          #include <clipping_planes_fragment>
          if(distance(vFloralisWaterPosition.xz, vec2(-160.0, -160.0)) > 32.65) discard;
        `);
      };
      material.customProgramCacheKey = () => 'floralis-sculpture-water-v1';
      mirrorMaterials.set(o.material,material);
    }
    o.material = mirrorMaterials.get(o.material);
  });
  root.add(reflected);
  return { root:reflected, update(t){time.value=t;} };
}
