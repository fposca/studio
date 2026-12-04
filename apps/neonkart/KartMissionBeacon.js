import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;

function transformed(geometry, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  geometry.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
  return geometry;
}

function merged(parts) {
  const expanded = parts.map(part => part.index ? part.toNonIndexed() : part);
  const geometry = mergeGeometries(expanded);
  new Set([...parts, ...expanded]).forEach(part => part.dispose());
  return geometry;
}

// A small original sculpture for every circuit reward, built without model downloads.
function collectibleGeometry(circuit) {
  const parts = [];
  const ball = (x, y, z, sx, sy = sx, sz = sx) => parts.push(transformed(new THREE.SphereGeometry(1, 16, 12), x, y, z, sx, sy, sz));
  const bar = (x, y, z, sx, sy, sz, rz = 0) => parts.push(transformed(new THREE.BoxGeometry(1, 1, 1), x, y, z, sx, sy, sz, 0, 0, rz));
  const shape = (points, depth = .17) => {
    const outline = new THREE.Shape();
    points.forEach(([x, y], i) => i ? outline.lineTo(x, y) : outline.moveTo(x, y));
    outline.closePath();
    parts.push(new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 2, steps: 1 }).translate(0, 0, -depth / 2));
  };
  if (circuit === 'city') {
    ball(0, -.2, 0, .35, .44, .25); ball(0, .35, 0, .36, .32, .28);
    for (const side of [-1, 1]) {
      ball(side * .29, .62, 0, .14); ball(side * .37, -.12, 0, .14, .28, .14);
      ball(side * .23, -.56, .1, .19, .15, .22);
    }
    ball(0, .26, .25, .16, .11, .09);
  } else if (circuit === 'cemetery') {
    const points = [];
    for (let i = 0; i <= 36; i++) { const a = .37 * Math.PI + i / 36 * 1.26 * Math.PI; points.push([Math.cos(a) * .67, Math.sin(a) * .67]); }
    for (let i = 0; i <= 28; i++) { const a = -Math.PI / 2 - i / 28 * Math.PI; points.push([.265 + Math.cos(a) * .56, Math.sin(a) * .615]); }
    shape(points);
  } else if (circuit === 'glacier') {
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6;
      bar(Math.sin(a) * .3, Math.cos(a) * .3, 0, .075, .65, .12, -a);
      for (const side of [-1, 1]) bar(Math.sin(a) * .43 + Math.cos(a) * side * .07, Math.cos(a) * .43 - Math.sin(a) * side * .07, 0, .055, .24, .12, -a + side * .8);
    }
  } else if (circuit === 'iguazu') {
    shape([[0, -.68], [-.43, -.25], [-.49, .16], [-.2, .55], [.5, .68], [.5, .1], [.32, -.39]]);
    bar(0, -.03, .13, .035, 1.1, .04, -.5);
  } else if (circuit === 'caminito') {
    shape([[-.08, -.68], [-.42, -.54], [-.46, -.27], [-.28, -.05], [-.33, .12], [-.19, .25], [-.06, .1], [.09, .22], [.27, .17], [.21, -.05], [.36, -.26], [.29, -.52], [.08, -.68]]);
    bar(.04, .49, 0, .12, .83, .14, -.13); bar(.1, .91, 0, .23, .21, .16, -.13);
    bar(0, -.26, .14, .22, .055, .04);
  } else if (circuit === 'floralis') {
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5;
      parts.push(transformed(new THREE.SphereGeometry(1, 12, 10), Math.sin(a) * .3, Math.cos(a) * .3, 0, .2, .38, .1, 0, 0, -a));
    }
    ball(0, 0, .12, .16);
  } else if (circuit === 'sevenLakes') {
    shape(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .3 : .72; return [Math.cos(a) * r, Math.sin(a) * r]; }));
  } else if (circuit === 'puertoMadero') {
    parts.push(transformed(new THREE.TorusGeometry(.15, .055, 8, 24), 0, .53));
    bar(0, -.03, 0, .1, .95, .13); bar(0, .22, 0, .7, .1, .13);
    shape([[-.58, -.12], [-.51, -.5], [0, -.75], [.51, -.5], [.58, -.12], [.32, -.24], [.4, -.37], [.08, -.54], [-.08, -.54], [-.4, -.37], [-.32, -.24]]);
  } else if (circuit === 'puertoMadryn') {
    shape([[0, -.62], [-.17, -.31], [-.58, -.2], [-.76, .1], [-.67, .38], [-.28, .28], [0, .03], [.28, .28], [.67, .38], [.76, .1], [.58, -.2], [.17, -.31]]);
  } else if (circuit === 'marDelPlata') {
    ball(0, .04, 0, .51, .53, .23);
    for (let i = 0; i < 7; i++) {
      const a = -.95 + i * 1.9 / 6;
      parts.push(transformed(new THREE.CapsuleGeometry(.04, .77, 3, 6), Math.sin(a) * .21, -.02, .23, 1, 1, 1, 0, 0, -a));
    }
    bar(0, -.53, 0, .45, .15, .23);
  } else if (circuit === 'valleDeLaLuna') {
    parts.push(transformed(new THREE.IcosahedronGeometry(.4, 1), -.19, -.28));
    for (let i = 0; i < 3; i++) bar(.05 + i * .17, .24 + i * .09, 0, .09, .77 - i * .1, .13, -.65);
  } else if (circuit === 'space') {
    ball(0, 0, 0, .4);
    parts.push(transformed(new THREE.TorusGeometry(.65, .055, 8, 40), 0, 0, 0, 1, .8, 1, .85, .1, -.4));
  } else {
    const outline = new THREE.Shape();
    outline.moveTo(0, -.65); outline.bezierCurveTo(-1, .05, -.55, .9, 0, .43);
    outline.bezierCurveTo(.55, .9, 1, .05, 0, -.65);
    parts.push(new THREE.ExtrudeGeometry(outline, { depth: .18, bevelEnabled: true, bevelSegments: 2, bevelSize: .04, bevelThickness: .04, steps: 1 }).translate(0, 0, -.09));
  }
  const geometry = merged(parts);
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox, center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  geometry.translate(-center.x, -center.y, -center.z);
  geometry.scale(1.32 / Math.max(size.x, size.y), 1.32 / Math.max(size.x, size.y), 1.32 / Math.max(size.x, size.y));
  return geometry;
}

function panelTexture(color, circuitName, reward, objective, state) {
  const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 236;
  const ctx = canvas.getContext('2d'), accent = `#${color.getHexString(THREE.SRGBColorSpace)}`;
  ctx.fillStyle = '#071722'; ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(768, 0); ctx.lineTo(768, 212); ctx.lineTo(744, 236); ctx.lineTo(0, 236); ctx.lineTo(0, 24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = accent; ctx.fillRect(0, 25, 7, 60); ctx.fillRect(38, 28, 48, 5);
  ctx.font = 'bold 21px Arial'; ctx.fillText(`NEONKART / ${circuitName}`, 101, 38);
  ctx.fillStyle = '#f0fcff'; ctx.font = '900 52px Arial'; ctx.fillText('DESAF\u00cdO OPCIONAL', 37, 102);
  ctx.fillStyle = '#ffdb9a'; ctx.font = 'bold 24px Arial'; ctx.fillText(objective, 39, 144, 690);
  ctx.fillStyle = '#a6c3c6'; ctx.font = 'bold 15px Arial'; ctx.fillText('PREMIO / ' + reward, 39, 164, 690);
  ctx.fillStyle = '#142e3b'; ctx.fillRect(24, 170, 720, 48);
  if (state === 'ready') {
    ctx.fillStyle = '#ffd473'; ctx.fillRect(34, 178, 47, 31);
    ctx.fillStyle = '#0b1822'; ctx.font = '900 25px Arial'; ctx.fillText('G', 48, 202);
    ctx.fillStyle = accent; ctx.font = 'bold 24px Arial'; ctx.fillText('PULS\u00c1 G / INICIAR AHORA', 94, 202, 620);
  } else {
    ctx.fillStyle = accent; ctx.font = 'bold 23px Arial';
    ctx.fillText(state === 'charging' ? 'ACTIVANDO...' : state === 'walking' ? 'ACERCATE CAMINANDO' : 'BAJ\u00c1 DEL VEH\u00cdCULO PARA ACTIVAR', 40, 202, 680);
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export class KartMissionBeacon {
  constructor({ color, circuit, name, reward, objective }) {
    this.root = new THREE.Group(); this.root.name = 'Baliza / proyector de coleccionables';
    this.color = new THREE.Color(color);
    this.geometries = new Set(); this.materials = new Set(); this.textures = new Set();
    const material = options => { const m = new THREE.MeshStandardMaterial(options); this.materials.add(m); return m; };
    const basic = options => { const m = new THREE.MeshBasicMaterial(options); this.materials.add(m); return m; };
    const mesh = (geometry, mat, parent = this.root) => { this.geometries.add(geometry); const m = new THREE.Mesh(geometry, mat); parent.add(m); return m; };
    const metal = material({ color: 0x33414e, metalness: .78, roughness: .32 });
    const trim = material({ color: 0x8a9fa9, metalness: .82, roughness: .25 });
    const dark = material({ color: 0x07131b, metalness: .55, roughness: .42 });
    this.light = basic({ color, toneMapped: false });
    const white = basic({ color: 0xd9fff5, toneMapped: false });
    const amber = basic({ color: 0xffca6a, toneMapped: false });
    const body = [], details = [], recess = [], leds = [], markings = [];
    body.push(transformed(new THREE.CylinderGeometry(1.12, 1.27, .17, 6), 0, .11));
    body.push(transformed(new THREE.CylinderGeometry(.92, 1.1, .19, 6), 0, .3));
    recess.push(transformed(new THREE.CylinderGeometry(.79, .83, .09, 48), 0, .42));
    details.push(transformed(new THREE.TorusGeometry(.73, .025, 6, 48), 0, .47, 0, 1, 1, 1, Math.PI / 2));
    leds.push(transformed(new THREE.TorusGeometry(.46, .028, 6, 48), 0, .48, 0, 1, 1, 1, Math.PI / 2));
    recess.push(transformed(new THREE.CylinderGeometry(.25, .39, .11, 24), 0, .49));
    leds.push(transformed(new THREE.CylinderGeometry(.2, .2, .015, 24), 0, .555));
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + Math.PI / 6, x = Math.sin(a), z = Math.cos(a);
      details.push(transformed(new THREE.BoxGeometry(.3, .13, .25), x * 1.03, .21, z * 1.03, 1, 1, 1, 0, a));
      recess.push(transformed(new THREE.BoxGeometry(.28, .035, .07), x * .91, .4, z * .91, 1, 1, 1, 0, a));
      leds.push(transformed(new THREE.BoxGeometry(.24, .025, .035), x * .94, .423, z * .94, 1, 1, 1, 0, a));
      details.push(transformed(new THREE.CylinderGeometry(.035, .035, .022, 6), x * 1.12, .207, z * 1.12));
      markings.push(transformed(new THREE.BoxGeometry(.13, .008, .05), x * .6, .475, z * .6, 1, 1, 1, 0, a));
    }
    for (const a of [-Math.PI / 2, Math.PI / 2]) {
      const x = Math.sin(a) * .97;
      body.push(transformed(new THREE.BoxGeometry(.15, .63, .22), x, .66, 0));
      details.push(transformed(new THREE.BoxGeometry(.2, .08, .27), x, .98, 0));
      leds.push(transformed(new THREE.BoxGeometry(.035, .37, .025), x, .7, .12));
      for (let i = 0; i < 4; i++) recess.push(transformed(new THREE.BoxGeometry(.1, .025, .025), x, .55 + i * .075, -.12));
    }
    for (const [parts, mat] of [[body, metal], [details, trim], [recess, dark], [leds, this.light], [markings, amber]]) mesh(merged(parts), mat);

    const reticleParts = [];
    for (let i = 0; i < 12; i++) reticleParts.push(transformed(new THREE.RingGeometry(1.36, 1.4, 5, 1, i * TAU / 12 + .035, TAU / 12 - .07), 0, .018, 0, 1, 1, 1, -Math.PI / 2));
    this.reticleMaterial = basic({ color, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    this.reticle = mesh(merged(reticleParts), this.reticleMaterial);
    this.chargeRing = mesh(new THREE.RingGeometry(1.45, 1.53, 96, 1, Math.PI / 2), amber);
    this.chargeRing.rotation.x = -Math.PI / 2; this.chargeRing.position.y = .024; this.chargeRing.geometry.setDrawRange(0, 0);

    const glowCanvas = document.createElement('canvas'); glowCanvas.width = glowCanvas.height = 128;
    const glowContext = glowCanvas.getContext('2d'), glow = glowContext.createRadialGradient(64, 64, 4, 64, 64, 64);
    glow.addColorStop(0, '#fff'); glow.addColorStop(.22, '#ffffffb0'); glow.addColorStop(1, '#ffffff00');
    glowContext.fillStyle = glow; glowContext.fillRect(0, 0, 128, 128);
    const glowTexture = new THREE.CanvasTexture(glowCanvas); this.textures.add(glowTexture);
    this.poolMaterial = basic({ map: glowTexture, color, transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const pool = mesh(new THREE.PlaneGeometry(4.2, 4.2), this.poolMaterial); pool.rotation.x = -Math.PI / 2; pool.position.y = .012;

    this.holoUniforms = { uColor: { value: this.color }, uTime: { value: 0 }, uPower: { value: 0 } };
    const holoMaterial = new THREE.ShaderMaterial({ uniforms: this.holoUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `varying vec3 vNormal; varying vec3 vView; varying vec3 vLocal;
        void main(){ vec4 view=modelViewMatrix*vec4(position,1.);vView=-view.xyz;vNormal=normalize(normalMatrix*normal);vLocal=position;gl_Position=projectionMatrix*view; }`,
      fragmentShader: `uniform vec3 uColor;uniform float uTime;uniform float uPower;varying vec3 vNormal;varying vec3 vView;varying vec3 vLocal;
        void main(){float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vView))),1.5);float scan=.5+.5*sin(vLocal.y*115.-uTime*6.);
          float band=pow(.5+.5*sin(vLocal.y*5.-uTime*1.8),18.);float alpha=.28+rim*.55+band*.13;
          gl_FragColor=vec4(uColor*(.65+rim*.8+scan*.2+band*.5+uPower*.3),alpha);}` });
    this.materials.add(holoMaterial);
    this.sculpture = new THREE.Group(); this.sculpture.position.y = 1.87; this.root.add(this.sculpture);
    const sculptureGeometry = collectibleGeometry(circuit); mesh(sculptureGeometry, holoMaterial, this.sculpture);
    const edgeGeometry = new THREE.EdgesGeometry(sculptureGeometry, 34); this.geometries.add(edgeGeometry);
    const edgeMaterial = new THREE.LineBasicMaterial({ color, transparent: true, opacity: .6, toneMapped: false }); this.materials.add(edgeMaterial);
    this.sculpture.add(new THREE.LineSegments(edgeGeometry, edgeMaterial));
    if (circuit === 'city') {
      const eyes = merged([-1, 1].map(side => transformed(new THREE.SphereGeometry(.035, 8, 6), side * .115, .37, .275)));
      mesh(eyes, white, this.sculpture);
    }

    const beamMaterial = new THREE.ShaderMaterial({ uniforms: this.holoUniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 uColor;uniform float uTime;uniform float uPower;varying vec2 vUv;
        void main(){float ray=pow(.5+.5*sin(vUv.x*100.+uTime*.5),16.);float fade=pow(1.-vUv.y,2.);gl_FragColor=vec4(uColor,(.045+ray*.11+uPower*.035)*fade);}` });
    this.materials.add(beamMaterial);
    this.beam = mesh(new THREE.CylinderGeometry(.8, .19, 1.95, 32, 1, true), beamMaterial); this.beam.position.y = 1.53;
    this.orbit = new THREE.Group(); this.orbit.position.y = 1.87; this.root.add(this.orbit);
    this.orbitMaterial = basic({ color, transparent: true, opacity: .65, depthWrite: false, toneMapped: false });
    const arcs = [];
    for (let i = 0; i < 3; i++) arcs.push(transformed(new THREE.TorusGeometry(.86, .014, 5, 24, TAU / 3 - .3), 0, 0, 0, 1, 1, 1, 0, 0, i * TAU / 3));
    mesh(merged(arcs), this.orbitMaterial, this.orbit);
    this.scan = mesh(new THREE.TorusGeometry(.65, .008, 5, 48), this.orbitMaterial); this.scan.rotation.x = Math.PI / 2;

    const particleGeometry = new THREE.BufferGeometry(), positions = new Float32Array(32 * 3);
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3)); this.geometries.add(particleGeometry);
    this.particleMaterial = new THREE.PointsMaterial({ color, size: .055, map: glowTexture, transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    this.materials.add(this.particleMaterial);
    this.particles = new THREE.Points(particleGeometry, this.particleMaterial); this.particles.frustumCulled = false; this.root.add(this.particles);

    this.panelTextures = Object.fromEntries(['idle', 'walking', 'ready', 'charging'].map(state => {
      const texture = panelTexture(this.color, name, reward, objective, state); this.textures.add(texture); return [state, texture];
    }));
    this.panelMaterial = new THREE.SpriteMaterial({ map: this.panelTextures.idle, transparent: true, depthWrite: false, toneMapped: false }); this.materials.add(this.panelMaterial);
    this.panel = new THREE.Sprite(this.panelMaterial); this.panel.scale.set(3.45, 1.06, 1); this.panel.position.y = 3.34; this.root.add(this.panel);
    this.burstMaterial = basic({ color: 0xffd592, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    this.burst = mesh(new THREE.RingGeometry(1.25, 1.36, 48), this.burstMaterial); this.burst.rotation.x = -Math.PI / 2; this.burst.position.y = .03;
    this.reset();
  }

  reset() {
    this.time = 0; this.power = 0; this.finished = false; this.finishAge = 0;
    this.root.scale.setScalar(1); this.panel.visible = true; this.sculpture.scale.setScalar(1); this.burstMaterial.opacity = 0;
    this.chargeRing.geometry.setDrawRange(0, 0);
  }

  complete() { this.finished = true; this.finishAge = 0; }

  update(dt, { near, onFoot, channeling, progress, distance, camera }) {
    this.time += dt;
    this.power = THREE.MathUtils.damp(this.power, channeling ? 1 : near && onFoot ? .65 : 0, 5, dt);
    this.holoUniforms.uTime.value = this.time; this.holoUniforms.uPower.value = this.power;
    // Face the reward toward the player; the orbit provides movement without hiding the silhouette.
    const world = this.root.position;
    this.sculpture.rotation.y = Math.atan2(camera.position.x - world.x, camera.position.z - world.z) + Math.sin(this.time * .65) * .14;
    this.sculpture.position.y = 1.87 + Math.sin(this.time * 1.9) * .075;
    this.orbit.rotation.set(.18 + Math.sin(this.time * .5) * .18, this.sculpture.rotation.y + .25, this.time * .38);
    this.scan.position.y = 1.84 + Math.sin(this.time * 1.5) * .55;
    this.reticle.rotation.y = this.time * .12;
    this.reticleMaterial.opacity = .3 + this.power * .45 + Math.sin(this.time * 2.5) * .06;
    this.poolMaterial.opacity = .14 + this.power * .18;
    this.orbitMaterial.opacity = .45 + this.power * .45;
    this.chargeRing.geometry.setDrawRange(0, Math.floor(THREE.MathUtils.clamp(progress, 0, 1) * 96) * 6);
    const positions = this.particles.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const age = (this.time * (.18 + (i % 3) * .035) + i * .618) % 1, a = i * 2.399 + this.time * .22;
      const radius = .32 + age * .5;
      positions.setXYZ(i, Math.cos(a) * radius, .55 + age * 2.15, Math.sin(a) * radius);
    }
    positions.needsUpdate = true;
    const state = channeling ? 'charging' : onFoot ? near ? 'ready' : 'walking' : 'idle';
    if (this.panelMaterial.map !== this.panelTextures[state]) this.panelMaterial.map = this.panelTextures[state];
    this.panelMaterial.opacity = THREE.MathUtils.clamp((88 - distance) / 25, 0, 1);
    if (this.finished) {
      this.finishAge += dt;
      const t = Math.min(1, this.finishAge / .85);
      this.panel.visible = false;
      this.sculpture.scale.setScalar(Math.max(.001, 1 - t * t));
      this.sculpture.position.y += t * .8;
      this.burst.scale.setScalar(1 + t * 1.9); this.burstMaterial.opacity = (1 - t) * .8;
      this.root.scale.setScalar(1 - Math.max(0, t - .5) * 2);
      return t < 1;
    }
    this.root.scale.setScalar(1);
    return true;
  }

  dispose() {
    this.root.removeFromParent();
    this.geometries.forEach(geometry => geometry.dispose());
    this.materials.forEach(material => material.dispose());
    this.textures.forEach(texture => texture.dispose());
  }
}
