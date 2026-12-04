import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const COLORS = { ready: '#8cecf7', locked: '#f5c56b', done: '#9bf2c1' };

function outline(c, w, h, inset = 0) {
  const cut = h * .09;
  c.beginPath();
  [[inset, cut + inset], [cut + inset, inset], [w - cut - inset, inset],
    [w - inset, cut + inset], [w - inset, h - cut - inset],
    [w - cut - inset, h - inset], [cut + inset, h - inset], [inset, h - cut - inset]]
    .forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
  c.closePath();
}

// 9 de Julio's cut-corner displays, etched circuitry and radial instruments,
// adapted to room navigation. The text is baked only when its state changes.
function paint(canvas, spec, state) {
  const c = canvas.getContext('2d'), h = 320, w = h * spec.width / spec.height;
  canvas.width = 1536; canvas.height = Math.round(1536 * h / w);
  c.scale(canvas.width / w, canvas.height / h);
  const accent = COLORS[state] || spec.accent || COLORS.ready;
  outline(c, w, h, 5); c.save(); c.clip();
  const glass = c.createLinearGradient(0, 0, w, h);
  glass.addColorStop(0, '#182e3c'); glass.addColorStop(.5, '#07151f'); glass.addColorStop(1, '#17333d');
  c.fillStyle = glass; c.fillRect(0, 0, w, h);
  const glow = c.createRadialGradient(w - 156, 154, 5, w - 156, 154, 280);
  glow.addColorStop(0, accent + '24'); glow.addColorStop(1, accent + '00');
  c.fillStyle = glow; c.fillRect(0, 0, w, h);
  // Deterministic fine metal grain and honeycomb, with no per-frame canvas work.
  let seed = 632;
  for (let i = 0; i < 5000; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = seed / 4294967296 * w;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    c.fillStyle = i % 2 ? '#ffffff06' : '#00000012'; c.fillRect(x, seed / 4294967296 * h, 4, .7);
  }
  c.strokeStyle = accent; c.lineWidth = 1; c.globalAlpha = .11;
  for (let y = 10, row = 0; y < h; y += 28, row++) for (let x = w - 340 + row % 2 * 16; x < w; x += 32) {
    c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(x + Math.cos(i * Math.PI / 3) * 18, y + Math.sin(i * Math.PI / 3) * 18); c.stroke();
  }
  c.globalAlpha = .22;
  for (let i = 0; i < 4; i++) {
    c.beginPath(); c.moveTo(34, 290 - i * 5); c.lineTo(180 + i * 20, 290 - i * 5);
    c.lineTo(205 + i * 20, 265 - i * 5); c.lineTo(w - 340, 265 - i * 5); c.stroke();
  }
  c.globalAlpha = 1;
  const right = w - 292, textWidth = right - 54;
  c.fillStyle = accent; c.font = '700 22px Arial, sans-serif';
  c.textBaseline = 'middle'; c.fillText('NEONBLOOM  /  ' + spec.category, 48, 45, textWidth);
  c.fillStyle = '#f2fbff';
  let size = spec.interactive ? 82 : 76;
  do { c.font = `900 ${size--}px Arial, sans-serif`; } while (c.measureText(spec.title).width > textWidth && size > 30);
  c.shadowColor = accent; c.shadowBlur = 3; c.fillText(spec.title, 46, 130); c.shadowBlur = 0;
  c.strokeStyle = accent + '45'; c.beginPath(); c.moveTo(48, 184); c.lineTo(right, 184); c.stroke();
  const action = spec.interactive ? state === 'done' ? 'ACTIVADO' : state === 'ready' ? spec.action : 'DESPEJ\u00c1 EL SECTOR' : spec.subtitle;
  let textX = 48;
  if (spec.interactive && state === 'ready') {
    c.fillStyle = accent; c.beginPath(); c.roundRect(48, 204, 49, 46, 6); c.fill();
    c.fillStyle = '#071923'; c.font = '900 32px Arial'; c.textAlign = 'center'; c.fillText('E', 72.5, 228); c.textAlign = 'left'; textX = 115;
  }
  c.fillStyle = spec.interactive ? accent : '#ccdde3';
  c.font = '700 30px Arial, sans-serif'; c.fillText(action, textX, 227, right - textX);
  for (let i = 0; i < 22; i++) { c.fillStyle = i % 5 ? accent + '45' : accent; c.fillRect(48 + i * (textWidth / 22), 278, textWidth / 28, 4); }
  const cx = w - 152, cy = 140;
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24, r = i % 4 ? 89 : 82;
    c.globalAlpha = i % 4 ? .28 : .85; c.strokeStyle = accent; c.lineWidth = i % 4 ? 1.5 : 2.5;
    c.beginPath(); c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.lineTo(cx + Math.cos(a) * 96, cy + Math.sin(a) * 96); c.stroke();
  }
  c.globalAlpha = .7; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 73, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
  c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = accent;
  if (state === 'done') {
    c.beginPath(); c.moveTo(cx - 29, cy); c.lineTo(cx - 7, cy + 23); c.lineTo(cx + 33, cy - 22); c.stroke();
  } else if (state === 'locked') {
    c.beginPath(); c.roundRect(cx - 28, cy - 8, 56, 43, 5); c.stroke();
    c.beginPath(); c.arc(cx, cy - 11, 18, Math.PI, 0); c.lineTo(cx + 18, cy - 6); c.stroke();
    c.beginPath(); c.moveTo(cx, cy + 7); c.lineTo(cx, cy + 19); c.stroke();
  } else if (spec.icon === 'power') {
    c.beginPath(); c.moveTo(cx + 9, cy - 39); c.lineTo(cx - 24, cy + 6); c.lineTo(cx + 3, cy + 6); c.lineTo(cx - 9, cy + 39); c.lineTo(cx + 26, cy - 9); c.lineTo(cx, cy - 9); c.closePath(); c.stroke();
  } else {
    c.beginPath(); c.moveTo(cx - 35, cy); c.lineTo(cx + 34, cy); c.moveTo(cx + 6, cy - 28); c.lineTo(cx + 34, cy); c.lineTo(cx + 6, cy + 28); c.stroke();
  }
  c.textAlign = 'center'; c.fillStyle = accent; c.font = '700 20px Arial';
  c.fillText(spec.interactive ? state === 'ready' ? 'LISTO PARA USAR' : state === 'done' ? 'COMPLETADO' : 'BLOQUEADO' : spec.code, cx, 272, 235);
  c.restore(); outline(c, w, h, 8); c.strokeStyle = accent + '70'; c.lineWidth = 2; c.stroke();
}

export function createBloomWayfinding({ renderer, resources }) {
  const keep = value => (resources.add(value), value), time = { value: 0 };
  const metal = keep(new THREE.MeshStandardMaterial({ color: 0x31444f, metalness: .8, roughness: .34 }));
  const trim = keep(new THREE.MeshStandardMaterial({ color: 0x8a9eaa, metalness: .83, roughness: .32 }));
  const faceGeometry = keep(new THREE.PlaneGeometry(1, 1));
  function mount(parent, options) {
    const spec = { width: 6, height: 1.3, rotation: 0, category: 'ORIENTACI\u00d3N', code: 'RED / EN L\u00cdNEA', ...options };
    const { width: w, height: h } = spec;
    const root = new THREE.Group(); root.name = 'NeonBloom display / ' + spec.title;
    root.position.set(spec.x || 0, spec.y || 0, spec.z || 0); root.rotation.y = spec.rotation; parent.add(root);
    root.userData.wayfinding = true;
    // Shallow, solid aluminium housing: no coincident transparent glass planes.
    const cut = h * .09, shape = new THREE.Shape();
    [[-w/2,-h/2+cut],[-w/2+cut,-h/2],[w/2-cut,-h/2],[w/2,-h/2+cut],
      [w/2,h/2-cut],[w/2-cut,h/2],[-w/2+cut,h/2],[-w/2,h/2-cut]]
      .forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y)); shape.closePath();
    const housing = keep(new THREE.ExtrudeGeometry(shape,{depth:.075,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.014,bevelThickness:.014}));
    housing.translate(0,0,-.11);
    const body = new THREE.Mesh(housing,metal); body.receiveShadow=true; root.add(body);
    const pieces = [], rails = [];
    const part = (list,x,y,z,bw,bh,bd) => list.push(new THREE.BoxGeometry(bw,bh,bd).translate(x,y,z));
    for (const side of [-1,1]) {
      part(pieces,side*(w/2-.07),0,-.01,.023,h*.56,.035);
      part(pieces,side*(spec.interactive?Math.min(.28,w*.12):w*.32),spec.interactive?-h/2-.12:h/2+.045,-.09,.055,spec.interactive?.29:.12,.09);
      part(rails,side*w*.32,side*h*.493,-.012,w*.27,.012,.026);
      part(rails,side*(w/2-.012),side*h*.21,-.012,.012,h*.27,.026);
    }
    function merged(parts,material) {
      const geometry=keep(mergeGeometries(parts));parts.forEach(p=>p.dispose());
      const mesh=new THREE.Mesh(geometry,material);root.add(mesh);return mesh;
    }
    merged(pieces,trim);
    const light=keep(new THREE.MeshBasicMaterial({color:spec.accent||COLORS.ready,toneMapped:false}));
    merged(rails,light);
    const canvas=document.createElement('canvas'), map=keep(new THREE.CanvasTexture(canvas));
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const material=keep(new THREE.MeshBasicMaterial({map,transparent:true,alphaTest:.1,toneMapped:false}));
    const uniforms={time,accent:{value:new THREE.Color(spec.accent||COLORS.ready)},active:{value:1}};
    material.onBeforeCompile=shader=>{
      shader.uniforms.uBloomSignTime=uniforms.time;shader.uniforms.uBloomSignAccent=uniforms.accent;shader.uniforms.uBloomSignActive=uniforms.active;
      shader.fragmentShader='uniform float uBloomSignTime; uniform vec3 uBloomSignAccent; uniform float uBloomSignActive;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float rail=(1.0-smoothstep(.007,.017,abs(vMapUv.y-.126)))*step(.04,vMapUv.x)*(1.0-step(.7,vMapUv.x));
        float travel=pow(.5+.5*cos(vMapUv.x*24.0-uBloomSignTime*1.8),12.0);
        float scan=exp(-pow((vMapUv.y-fract(uBloomSignTime*.075))*60.0,2.0));
        float dark=1.0-smoothstep(.1,.5,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
        diffuseColor.rgb+=uBloomSignAccent*(rail*travel*.12*uBloomSignActive+scan*dark*.018);
      `);
    };
    material.customProgramCacheKey=()=> 'bloom-wayfinding-v1';
    const face=new THREE.Mesh(faceGeometry,material);face.position.z=-.012;face.scale.set(w-.03,h-.03,1);root.add(face);
    let current;
    function setState(state) {
      if(current===state)return;current=state;root.userData.state=state;
      paint(canvas,spec,state);map.needsUpdate=true;
      const accent=COLORS[state]||spec.accent||COLORS.ready;
      uniforms.accent.value.set(accent);uniforms.active.value=state==='locked'?.2:1;light.color.set(accent);
    }
    setState(spec.interactive?'locked':'static');
    return {root,setState};
  }
  return {mount,update(seconds){time.value=seconds;}};
}
