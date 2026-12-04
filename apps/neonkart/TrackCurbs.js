import * as THREE from "three";
import { neonBurguerDrive } from "./neonBurguerAccess.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from "./track.js";

function curbMaps() {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d"), pixels = c.createImageData(512, 512);
  let seed = 1549; const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const v = 172 + (random() - .5) * 39 + 8 * Math.sin(x * .049) * Math.sin(y * .061);
    pixels.data.set([v, v + 1, v - 4, 255], (y * 512 + x) * 4);
  }
  c.putImageData(pixels, 0, 0);
  for (let i = 0; i < 2300; i++) {
    c.fillStyle = i % 3 ? "#29332b24" : "#fffbe845";
    const radius = random() * 1.6 + .3;
    c.beginPath(); c.ellipse(random() * 512, random() * 512, radius, radius * .7, random() * 3, 0, 6.29); c.fill();
  }
  for (let i = 0; i < 28; i++) {
    const x = random() * 512, y = random() * 512;
    c.strokeStyle = "#26332f18"; c.lineWidth = 1 + random() * 2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5, y + 14); c.lineTo(x + 3, y + 32); c.stroke();
  }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const bumpMap = map.clone(); bumpMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = map.clone(); roughnessMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap, roughnessMap };
}

export function createTrackCurbs(parent) {
  const root = new THREE.Group(); root.name = "NeonKart / cordones de hormigon y LED"; parent.add(root);
  const maps = curbMaps(), time = { value: 0 };
  const concrete = new THREE.MeshStandardMaterial({ name: "Cordon / hormigon poroso desgastado", color: 0xd3d1c8, ...maps, bumpScale: .045, roughness: .95 });
  const top = new THREE.MeshStandardMaterial({ name: "Cordon / tapa de granito", color: 0x869798, ...maps, bumpScale: .018, roughness: .78, metalness: .08 });
  const metal = new THREE.MeshStandardMaterial({ name: "Cordon / perfiles de aluminio", color: 0x687980, metalness: .75, roughness: .37 });
  const rubber = new THREE.MeshStandardMaterial({ name: "Cordon / juntas y protecciones", color: 0x20292d, roughness: .92 });
  const amber = new THREE.MeshStandardMaterial({ name: "Cordon / reflectores ambar", color: 0xd0aa4e, emissive: 0xb87b18, emissiveIntensity: .25, roughness: .36, metalness: .3 });
  const leds = new THREE.MeshBasicMaterial({ name: "Cordon / difusores LED animados", color: 0xffffff, toneMapped: false });
  leds.userData.time = time;
  leds.onBeforeCompile = shader => {
    shader.uniforms.uCurbTime = time;
    shader.vertexShader = `attribute float curbPhase; varying float vCurbPhase; varying vec2 vCurbUv;\n${shader.vertexShader}`
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCurbPhase = curbPhase; vCurbUv = uv;");
    shader.fragmentShader = `uniform float uCurbTime; varying float vCurbPhase; varying vec2 vCurbUv;\n${shader.fragmentShader}`
      .replace("#include <color_fragment>", `#include <color_fragment>
        float chase = pow(.5 + .5 * sin(vCurbPhase - uCurbTime * 2.8), 12.0);
        float cells = .78 + .22 * smoothstep(.08, .22, fract(vCurbUv.x * 28.0));
        diffuseColor.rgb *= (.68 + .32 * chase) * cells;
      `);
  };
  leds.customProgramCacheKey = () => "neonkart-curb-led-v1";
  const glow = new THREE.ShaderMaterial({ name: "Cordon / luz sobre el asfalto", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexColors: true, vertexShader: `varying vec2 vUv; varying vec3 vColor;
      void main(){vUv=uv;vColor=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}`,
    fragmentShader: `varying vec2 vUv; varying vec3 vColor;
      void main(){float a=pow(max(0.0,1.0-abs(vUv.x-.5)*2.0),2.0)*smoothstep(0.0,.2,vUv.y)*(1.0-smoothstep(.8,1.0,vUv.y));gl_FragColor=vec4(vColor,a*.12);}` });
  const box = new THREE.BoxGeometry(1, 1, 1), bevel = new RoundedBoxGeometry(1, 1, 1, 1, .09);
  const batches = new Map(), transform = new THREE.Object3D();
  const add = (material, geometry, position, heading, offset, y, width, height, length, color = 0xffffff, phase = 0) => {
    if (!batches.has(material)) batches.set(material, { geometry, entries: [] });
    transform.position.set(position.x + Math.cos(heading) * offset, y, position.z - Math.sin(heading) * offset);
    transform.rotation.set(0, heading, 0); transform.scale.set(width, height, length); transform.updateMatrix();
    batches.get(material).entries.push({ matrix: transform.matrix.clone(), color: new THREE.Color(color), phase });
  };
  const count = Math.ceil(TRACK_LENGTH / 2.1);
  for (let i = 0; i < count; i++) for (const side of [-1, 1]) {
    const lane = side * (TRACK_WIDTH / 2 + .25);
    const a = sampleTrack(i / count, lane).position, b = sampleTrack((i + 1) / count, lane).position;
    const position = a.clone().add(b).multiplyScalar(.5), length = a.distanceTo(b), heading = Math.atan2(a.x - b.x, a.z - b.z);
    // Leave real openings in the raised curb for the shop entrance and exit.
    if (neonBurguerDrive(a.x, a.z, -.9) || neonBurguerDrive(b.x, b.z, -.9)) continue;
    const tint = i % 12 === 0 ? 0xff5fb3 : i % 12 === 6 ? 0xc6f568 : 0x74e5df;
    const shade = new THREE.Color().setScalar(.88 + (i * 17 % 11) * .01);
    add(concrete, bevel, position, heading, 0, .225, .72, .45, length - .025, shade);
    add(top, bevel, position, heading, 0, .445, .69, .085, length - .05);
    add(metal, box, position, heading, side * .365, .29, .045, .13, length - .1);
    add(rubber, box, position, heading, side * .392, .29, .025, .09, length - .16);
    add(leds, box, position, heading, side * .408, .3, .018, .037, length - .22, tint, i * .46);
    add(metal, box, position, heading, side * .2, .49, .13, .02, length - .12);
    add(leds, box, position, heading, side * .2, .505, .055, .012, length - .22, tint, i * .46);
    add(rubber, box, position, heading, side * .382, .12, .03, .075, length - .09);
    add(leds, box, position, heading, side * .408, .115, .018, .023, (length - .22) * .55, tint, i * .46 + .4);
    // Grounded plinth, recessed contact face and amber reflective studs.
    add(concrete, bevel, position, heading, -side * .08, .05, 1.02, .1, length - .02, 0xaab3b1);
    if (i % 3 === 0) {
      add(metal, bevel, position, heading, side * .25, .532, .18, .055, .2);
      add(amber, box, position, heading, side * .25, .562, .11, .018, .12);
    }
    add(glow, box, position, heading, side * .69, .013, .9, .003, length, tint);
  }
  for (const [material, { geometry, entries }] of batches) {
    const geo = material === leds ? geometry.clone() : geometry;
    if (material === leds) geo.setAttribute("curbPhase", new THREE.InstancedBufferAttribute(new Float32Array(entries.map(p => p.phase)), 1));
    const mesh = new THREE.InstancedMesh(geo, material, entries.length); mesh.name = material.name;
    entries.forEach((p, i) => { mesh.setMatrixAt(i, p.matrix); mesh.setColorAt(i, p.color); });
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    mesh.receiveShadow = material.isMeshStandardMaterial; mesh.computeBoundingSphere(); root.add(mesh);
  }
  return { root, update(elapsed) { time.value = elapsed; } };
}
