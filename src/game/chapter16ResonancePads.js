import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { structuralSteelUV } from "./chapter16Surfaces.js";

const TAU = Math.PI * 2;
const COLORS = { onda: 0x65dedb, surco: 0xec78ba, pulso: 0xb394f0 };
const put = (parent, geometry, material, x = 0, y = 0, z = 0) => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z); parent.add(mesh); return mesh;
};
const block = (g, m, w, h, d, x = 0, y = 0, z = 0) => put(g,
  structuralSteelUV(new RoundedBoxGeometry(w, h, d, 1, Math.min(.025, h / 3))), m, x, y, z);
const ring = (g, m, radius, tube, y) => {
  const mesh = put(g, new THREE.TorusGeometry(radius, tube, 6, 64), m, 0, y);
  mesh.rotation.x = Math.PI / 2; return mesh;
};
const disc = (g, m, radius, height, y, segments = 64) => put(g,
  structuralSteelUV(new THREE.CylinderGeometry(radius, radius, height, segments)), m, 0, y);

function faceTexture(id) {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d");
  c.fillStyle = "#020202"; c.fillRect(0, 0, 512, 512);
  c.strokeStyle = "#111111"; c.lineWidth = 1;
  for (let n = 32; n < 512; n += 32) {
    c.beginPath(); c.moveTo(n, 0); c.lineTo(n, 512); c.stroke();
    c.beginPath(); c.moveTo(0, n); c.lineTo(512, n); c.stroke();
  }
  c.strokeStyle = "#535353"; c.lineWidth = 2;
  c.beginPath(); c.arc(256, 256, 226, 0, TAU); c.stroke();
  for (let i = 0; i < 48; i++) {
    const a = i * TAU / 48, r = i % 4 ? 219 : 212;
    c.beginPath(); c.moveTo(256 + Math.sin(a) * r, 256 + Math.cos(a) * r);
    c.lineTo(256 + Math.sin(a) * 224, 256 + Math.cos(a) * 224); c.stroke();
  }
  c.strokeStyle = "#dedede"; c.lineWidth = 6;
  if (id === "onda") {
    for (const r of [48, 79, 111]) {
      c.beginPath(); c.arc(256, 226, r, -.35, Math.PI * 1.75); c.stroke();
    }
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(256, 226, 9, 0, TAU); c.fill();
  } else if (id === "surco") {
    c.lineWidth = 4;
    for (let i = 0; i < 9; i++) {
      const y = 144 + i * 20;
      c.beginPath(); c.moveTo(132, y); c.lineTo(352, y - 25); c.stroke();
    }
    c.strokeStyle = "#747474"; c.strokeRect(118, 110, 264, 229);
  } else {
    c.beginPath();
    [[124, 244], [188, 244], [215, 216], [237, 294], [265, 132], [291, 265], [316, 244], [388, 244]]
      .forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.stroke(); c.strokeStyle = "#5d5d5d"; c.lineWidth = 2;
    c.beginPath(); c.arc(256, 228, 127, .15, 2.8); c.stroke();
    c.beginPath(); c.arc(256, 228, 127, 3.3, 6.1); c.stroke();
  }
  c.textAlign = "center"; c.fillStyle = "#f5f5f5"; c.font = "bold 39px monospace";
  c.fillText(id.toUpperCase(), 256, 398);
  c.fillStyle = "#757575"; c.font = "16px monospace"; c.fillText("NEON / RESONANCIA", 256, 425);
  c.font = "15px monospace"; c.fillText("MEMORIA / 016", 256, 81);
  const map = new THREE.CanvasTexture(canvas); map.anisotropy = 4;
  // This texture is a linear luminance mask, colored in the display shader.
  map.colorSpace = THREE.NoColorSpace;
  return map;
}

function hardware(p) {
  if (p.resonanceHardware) return p.resonanceHardware;
  const shell = p.columnSteel.clone(); shell.color.setHex(0x72879b); shell.roughness = .72;
  const trim = p.columnSteel.clone(); trim.color.setHex(0xc5ced5); trim.roughness = .43; trim.metalness = .88;
  const ceramic = p.rubber.clone(); ceramic.color.setHex(0x263340); ceramic.roughness = .54;
  p.resonanceHardware = { shell, trim, ceramic, faces: new Map() };
  return p.resonanceHardware;
}

function displayMaterial(map, tint) {
  const material = new THREE.ShaderMaterial({
    name: "Capitulo 16 / superficie de resonancia", toneMapped: false,
    uniforms: { face: { value: map }, tint: { value: new THREE.Color(tint) }, time: { value: 0 }, level: { value: 0 }, complete: { value: 0 } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv;uniform sampler2D face;uniform vec3 tint;uniform float time;uniform float level;uniform float complete;
      void main(){
        vec2 q=vUv-.5;float r=length(q);
        float ink=texture2D(face,vUv).r;
        vec3 light=mix(tint,vec3(.42,.91,.69),complete*.55);
        float sweep=exp(-pow((vUv.y-fract(time*.16))*36.,2.));
        float arc=pow(max(0.,cos(atan(q.y,q.x)-time*.8)),24.)*(1.-smoothstep(.004,.013,abs(r-.443)));
        float reflection=pow(max(0.,1.-abs(vUv.x+vUv.y-1.18)),9.);
        vec3 color=vec3(.012,.022,.032)+light*ink*(.53+level*.40);
        color+=light*(sweep*.055+arc*(.16+level*.35))+vec3(.035,.045,.055)*reflection;
        color*=.97+.03*sin(vUv.y*780.);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  material.map = map; // Included in the chapter's normal texture disposal.
  return material;
}

// Art stays inside radius 1.15 and world height .48, within the existing
// colliders. Only display/light uniforms animate; the hardware never scales.
export function buildChapter16ResonancePad(group, id, p) {
  const h = hardware(p), tint = COLORS[id];
  const body = new THREE.Group(); body.name = `chapter16-pad-hardware:${id}`; group.add(body);
  const emitter = new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: .4, roughness: .32, metalness: .3 });
  const glass = id === "pulso" ? new THREE.MeshStandardMaterial({ color: new THREE.Color(tint).multiplyScalar(.48), emissive: tint, emissiveIntensity: .045, roughness: .22, metalness: .48,
    normalMap: p.silver.normalMap, normalScale: new THREE.Vector2(.07, .07) }) : null;
  if (!h.faces.has(id)) h.faces.set(id, faceTexture(id));
  const screen = displayMaterial(h.faces.get(id), tint);

  const profile = [[0,-.085],[.98,-.085],[1.09,-.06],[1.12,-.01],[1.12,.045],[1.07,.075],[1.035,.15],[.99,.19],[0,.19]];
  put(body, structuralSteelUV(new THREE.LatheGeometry(profile.map(v => new THREE.Vector2(...v)), 64)), h.shell);
  ring(body, h.trim, 1.08, .022, -.025);
  ring(body, p.rubber, 1.075, .023, .072);
  ring(body, emitter, 1.067, .011, .083);
  disc(body, h.trim, 1.005, .025, .187);
  disc(body, p.rubber, .825, .014, .209);
  ring(body, h.trim, .814, .016, .22);

  // Indexed collar, captive bolts, extraction clamps and ventilated side bays.
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24;
    const tick = block(body, i % 3 ? h.ceramic : p.brass, .018, .009, i % 3 ? .045 : .085,
      Math.sin(a) * .947, .208, Math.cos(a) * .947); tick.rotation.y = a;
    if (i % 3 === 0) put(body, new THREE.CylinderGeometry(.027, .027, .018, 6), h.trim,
      Math.sin(a + .09) * .91, .215, Math.cos(a + .09) * .91);
    if (i % 6 === 0) {
      const bay = new THREE.Group(); bay.rotation.y = a + Math.PI / 4; body.add(bay);
      block(bay, p.rubber, .26, .075, .018, 0, .012, 1.111);
      for (let n = 0; n < 5; n++) block(bay, h.trim, .013, .056, .012, -.09 + n * .045, .012, 1.123);
      block(bay, h.ceramic, .14, .022, .19, 0, .218, .876);
      block(bay, emitter, .065, .008, .043, 0, .234, .897);
    }
  }

  let face;
  if (id === "onda") {
    disc(body, h.shell, .73, .055, .253);
    ring(body, h.trim, .706, .019, .285);
    ring(body, emitter, .666, .012, .291);
    for (const r of [.625, .608]) ring(body, p.rubber, r, .008, .287);
    face = put(body, new THREE.CircleGeometry(.588, 64), screen, 0, .292);
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3;
      const clip = block(body, h.trim, .11, .035, .14, Math.sin(a) * .715, .286, Math.cos(a) * .715);
      clip.rotation.y = a;
    }
  } else if (id === "surco") {
    block(body, h.shell, 1.25, .085, 1.23, 0, .261);
    block(body, h.trim, 1.15, .026, 1.13, 0, .316);
    block(body, p.rubber, .99, .017, .99, 0, .337);
    face = put(body, new THREE.PlaneGeometry(.91, .91), screen, 0, .348);
    for (const x of [-.565, .565]) {
      block(body, emitter, .018, .012, .86, x, .335);
      for (const z of [-.50, .50]) put(body, new THREE.CylinderGeometry(.026, .026, .019, 6), p.brass, x, .341, z);
    }
  } else {
    disc(body, h.shell, .735, .08, .256, 8);
    disc(body, h.trim, .69, .024, .309, 8);
    const crystal = put(body, new THREE.CylinderGeometry(.55, .66, .065, 8), glass, 0, .345);
    crystal.rotation.y = Math.PI / 8;
    face = put(body, new THREE.CircleGeometry(.52, 8), screen, 0, .379);
    face.rotation.z = Math.PI / 8;
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8;
      const clamp = block(body, h.ceramic, .09, .04, .14, Math.sin(a) * .67, .32, Math.cos(a) * .67); clamp.rotation.y = a;
      put(body, new THREE.SphereGeometry(.022, 8, 6), emitter, Math.sin(a) * .67, .348, Math.cos(a) * .67);
    }
  }
  face.rotation.x = -Math.PI / 2;
  // Keep the identity of the three inputs readable in Matrix mode.
  face.userData.invasionVisionPreserve = true;
  face.userData.chapter16KeepGroup = true;
  return { body, update(time, highlighted, complete) {
    const level = complete ? .7 : highlighted ? .7 + .3 * Math.sin(time * 3) ** 2 : .12;
    screen.uniforms.time.value = time;
    screen.uniforms.level.value = level;
    screen.uniforms.complete.value = complete ? 1 : 0;
    emitter.emissiveIntensity = .22 + level * .8;
    if (glass) glass.emissiveIntensity = .035 + level * .07;
  } };
}
