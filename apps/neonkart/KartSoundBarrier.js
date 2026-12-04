import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Two shared-material LED curtains, batched speakers and a ground projection.
// All animation stays on the GPU; no lights, image downloads or audio contexts.
const vertexShader = /* glsl */`
  varying vec2 vUv;
  #include <fog_pars_vertex>
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const panelShader = /* glsl */`
  uniform float uTime;
  uniform float uHit;
  uniform float uHealth;
  uniform float uColumns;
  varying vec2 vUv;
  #include <fog_pars_fragment>

  float segment(vec2 p, vec2 a, vec2 b, float radius) {
    vec2 pa = p - a, ba = b - a;
    float d = length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
    return 1.0 - smoothstep(radius, radius + 0.035, d);
  }
  float note(vec2 p, float paired) {
    float head = 1.0 - smoothstep(0.87, 1.08, length((p - vec2(-0.14, -0.18)) / vec2(0.20, 0.12)));
    float stem = segment(p, vec2(0.02, -0.18), vec2(0.02, 0.52), 0.028);
    float flag = segment(p, vec2(0.02, 0.51), vec2(0.35, 0.30 + paired * 0.28), 0.047);
    float secondHead = 1.0 - smoothstep(0.87, 1.08, length((p - vec2(0.19, -0.10)) / vec2(0.20, 0.12)));
    float secondStem = segment(p, vec2(0.35, -0.10), vec2(0.35, 0.58), 0.028);
    return max(max(head, stem), max(flag, paired * max(secondHead, secondStem)));
  }

  void main() {
    vec2 uv = vUv;
    float beat = pow(0.5 + 0.5 * sin(uTime * 7.6), 3.0);
    vec3 cyan = vec3(0.035, 0.85, 1.0);
    vec3 violet = vec3(0.58, 0.14, 1.0);
    vec3 gold = vec3(1.0, 0.68, 0.17);
    vec3 tint = mix(cyan, violet, smoothstep(0.22, 0.82, uv.y));

    // Discrete luminous cells with a softer halo, rather than solid rectangles.
    vec2 matrix = vec2(uv.x * uColumns, (uv.y - 0.09) * 21.0);
    vec2 cell = fract(matrix) - 0.5;
    float column = floor(matrix.x);
    float level = 0.18 + 0.31 * pow(0.5 + 0.5 * sin(column * 0.46 - uTime * 3.1), 1.3)
      + 0.14 * sin(column * 1.71 + uTime * 4.2) + beat * 0.12;
    float row = (floor(matrix.y) + 0.5) / 21.0;
    float enabled = step(row, level) * step(0.0, matrix.y) * step(uv.y, 0.80);
    float led = (1.0 - smoothstep(0.25, 0.41, abs(cell.x)))
      * (1.0 - smoothstep(0.17, 0.35, abs(cell.y)));
    float halo = exp(-dot(cell * vec2(1.0, 1.2), cell * vec2(1.0, 1.2)) * 5.5);
    float peak = step(abs(row - level - 0.052), 0.026) * step(0.0, matrix.y);
    float bars = enabled * led;
    tint = mix(tint, gold, peak * led);

    // Wavefronts travel away from the speakers across the entire blocked lane.
    float wavePhase = fract(uv.x * 2.5 - uTime * 0.58 + sin(uv.y * 3.14159) * 0.10);
    float wave = pow(1.0 - abs(wavePhase * 2.0 - 1.0), 18.0);
    float line = 1.0 - smoothstep(0.004, 0.019, abs(uv.y - (0.105 + sin(uv.x * 21.0 - uTime * 5.2) * 0.025)));
    float borderDistance = min(min(uv.x, 1.0 - uv.x) * 3.0, min(uv.y, 1.0 - uv.y));
    float border = 1.0 - smoothstep(0.003, 0.014, borderDistance);
    float corners = step(0.94, uv.x) + step(uv.x, 0.06);
    float edgeGlow = exp(-borderDistance * 65.0);
    float grid = (1.0 - smoothstep(0.04, 0.07, length(cell))) * 0.08;

    float notes = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float travel = fract(uTime * 0.095 + fi / 3.0);
      vec2 center = vec2(0.10 + travel * 0.80, 0.77 + sin(travel * 6.283 + fi) * 0.065);
      vec2 p = (uv - center) * vec2(uColumns * 0.33, 4.6);
      float angle = sin(uTime * 1.5 + fi * 2.0) * 0.10;
      p = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * p;
      float fade = smoothstep(0.0, 0.12, travel) * (1.0 - smoothstep(0.83, 1.0, travel));
      notes = max(notes, note(p, mod(fi, 2.0)) * fade);
    }

    float strength = 0.78 + uHealth * 0.22;
    float alpha = 0.035 + grid + bars * 0.66 + enabled * halo * 0.10 + peak * led * 0.62;
    alpha += wave * 0.10 + line * 0.48 + border * (0.42 + corners * 0.24) + edgeGlow * 0.08;
    vec3 color = tint * (0.64 + enabled * halo * 0.36);
    color = mix(color, cyan, max(line, border * 0.65));
    color = mix(color, vec3(0.82, 0.98, 1.0), notes);
    alpha = max(alpha, notes * 0.93);
    // A brief amber impact ripple, followed by the normal readable animation.
    float impact = uHit * (0.3 + 0.7 * wave);
    color = mix(color, vec3(1.0, 0.42, 0.12), impact * 0.78);
    alpha = clamp(alpha * strength + impact * 0.18, 0.0, 0.94);
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

const floorShader = /* glsl */`
  uniform float uTime;
  uniform float uHit;
  varying vec2 vUv;
  #include <fog_pars_fragment>
  void main() {
    float y = abs(vUv.y - 0.5) * 2.0;
    float line = exp(-y * 38.0);
    float halo = exp(-y * 5.5) * 0.24;
    float pulse = 0.72 + 0.28 * sin(abs(vUv.x - 0.5) * 36.0 - uTime * 5.0);
    float ends = smoothstep(0.0, 0.035, vUv.x) * (1.0 - smoothstep(0.965, 1.0, vUv.x));
    vec3 color = mix(vec3(0.02, 0.68, 0.85), vec3(0.6, 0.13, 0.9), abs(vUv.x - 0.5) * 1.4);
    color = mix(color, vec3(1.0, 0.4, 0.1), uHit);
    gl_FragColor = vec4(color, (line * 0.8 + halo) * pulse * ends);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export class KartSoundBarrier {
  constructor(halfWidth, fillCenter = false) {
    this.root = new THREE.Group();
    this.root.name = 'Barrera de sonido LED';
    this.time = 0;
    this.geometries = [];
    this.materials = [];
    this.uniforms = {
      uTime: { value: 0 }, uHit: { value: 0 }, uHealth: { value: 1 },
      uColumns: { value: Math.round((halfWidth - 1.8) * 5.2) },
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    };
    const ownGeometry = geometry => { this.geometries.push(geometry); return geometry; };
    const ownMaterial = material => { this.materials.push(material); return material; };
    const metal = ownMaterial(new THREE.MeshStandardMaterial({ color: 0x15212d, metalness: 0.76, roughness: 0.32 }));
    const rubber = ownMaterial(new THREE.MeshStandardMaterial({ color: 0x080d14, metalness: 0.15, roughness: 0.64 }));
    const silver = ownMaterial(new THREE.MeshStandardMaterial({ color: 0x899ba9, metalness: 0.82, roughness: 0.26 }));
    this.lightMaterial = ownMaterial(new THREE.MeshBasicMaterial({ color: 0x64ecff, toneMapped: false }));

    // Merge every repeated speaker part by material (four draw calls in total).
    const batches = [[], [], [], []];
    const part = (geometry, batch, x, y, z, rotationX = 0) => {
      geometry.rotateX(rotationX); geometry.translate(x, y, z); batches[batch].push(geometry);
    };
    for (const side of [-1, 1]) {
      const x = side * 1.78;
      part(new THREE.BoxGeometry(0.68, 2.04, 0.48), 0, x, 1.38, -2.53);
      part(new THREE.BoxGeometry(0.57, 1.90, 0.035), 1, x, 1.38, -2.79);
      for (const edge of [-1, 1]) {
        part(new THREE.BoxGeometry(0.045, 2.06, 0.055), 2, x + edge * 0.32, 1.38, -2.80);
        part(new THREE.BoxGeometry(0.022, 1.62, 0.025), 3, x + edge * 0.27, 1.38, -2.83);
        for (const y of [0.47, 2.29]) {
          part(new THREE.CylinderGeometry(0.027, 0.027, 0.025, 6), 2, x + edge * 0.23, y, -2.825, Math.PI / 2);
        }
      }
      for (const y of [0.86, 1.55]) {
        part(new THREE.TorusGeometry(0.23, 0.035, 6, 24), 1, x, y, -2.84);
        part(new THREE.CylinderGeometry(0.205, 0.075, 0.09, 24), 0, x, y, -2.84, Math.PI / 2);
        part(new THREE.SphereGeometry(0.073, 12, 8), 1, x, y, -2.88);
        part(new THREE.TorusGeometry(0.25, 0.011, 4, 24), 3, x, y, -2.86);
      }
      part(new THREE.CylinderGeometry(0.105, 0.105, 0.06, 16), 2, x, 2.10, -2.84, Math.PI / 2);
      part(new THREE.CircleGeometry(0.082, 16), 1, x, 2.10, -2.88, Math.PI);
      part(new THREE.BoxGeometry(0.82, 0.12, 0.65), 0, x, 0.31, -2.50);
    }
    for (const [index, mat] of [metal, rubber, silver, this.lightMaterial].entries()) {
      const merged = ownGeometry(mergeGeometries(batches[index]));
      batches[index].forEach(geometry => geometry.dispose());
      const mesh = new THREE.Mesh(merged, mat);
      mesh.name = 'Parlantes / detalles';
      this.root.add(mesh);
    }

    const panelMaterial = ownMaterial(new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader, fragmentShader: panelShader,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      forceSinglePass: true, toneMapped: false, fog: true,
    }));
    const panels = [];
    for (const side of [-1, 1]) {
      const width = halfWidth - 1.8;
      const panel = new THREE.PlaneGeometry(width, 2.25);
      // UV x always runs from the van towards the roadside, on both sides.
      if (side < 0) {
        const uv = panel.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      }
      panel.translate(side * (1.8 + width / 2), 1.50, -4.12);
      panels.push(panel);
    }
    if (fillCenter) {
      const middle = new THREE.PlaneGeometry(3.56, 2.25);
      middle.translate(0, 1.50, -4.12);
      panels.push(middle);
    }
    const curtain = new THREE.Mesh(ownGeometry(mergeGeometries(panels)), panelMaterial);
    panels.forEach(geometry => geometry.dispose());
    curtain.name = 'Ecualizador LED / notas musicales';
    curtain.renderOrder = 2;
    this.root.add(curtain);

    const floor = new THREE.Mesh(ownGeometry(new THREE.PlaneGeometry(halfWidth * 2, 2.7)),
      ownMaterial(new THREE.ShaderMaterial({
        uniforms: this.uniforms, vertexShader, fragmentShader: floorShader,
        transparent: true, depthWrite: false, toneMapped: false, fog: true,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      })));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0.045, -4.12);
    floor.name = 'Proyección de sonido sobre el asfalto';
    this.root.add(floor);
  }

  reset() {
    this.root.visible = true;
    this.time = 0;
    this.uniforms.uTime.value = 0;
    this.uniforms.uHit.value = 0;
    this.uniforms.uHealth.value = 1;
    this.lightMaterial.color.setHex(0x64ecff);
  }

  hit(health, maxHealth) {
    this.uniforms.uHit.value = 1;
    this.uniforms.uHealth.value = health / maxHealth;
  }

  update(dt) {
    this.time += dt;
    this.uniforms.uTime.value = this.time;
    this.uniforms.uHit.value = Math.max(0, this.uniforms.uHit.value - dt * 2.6);
    this.lightMaterial.color.setRGB(0.24 + this.uniforms.uHit.value * 0.76,
      0.72 - this.uniforms.uHit.value * 0.36, 0.90 - this.uniforms.uHit.value * 0.72);
  }

  dispose() {
    this.geometries.forEach(geometry => geometry.dispose());
    this.materials.forEach(material => material.dispose());
    this.root.removeFromParent();
  }
}
