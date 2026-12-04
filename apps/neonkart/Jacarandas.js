import * as THREE from 'three';
import { nearestTrack, TRACK_WIDTH } from './track.js';

function randomGenerator(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function canvasTexture(canvas, color = true) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function barkSurface() {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 512;
  const c = canvas.getContext('2d'), random = randomGenerator(572), pixels = c.createImageData(256, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 256; x++) {
    const grain = Math.sin(x * .32 + Math.sin(y * .016) * 2) * 15 + Math.sin(x * .93 + y * .013) * 7;
    const v = 74 + grain + random() * 24;
    pixels.data.set([v + 8, v + 3, v - 1, 255], (y * 256 + x) * 4);
  }
  c.putImageData(pixels, 0, 0);
  for (let i = 0; i < 145; i++) {
    const x = random() * 256, y = random() * 512, length = 12 + random() * 95;
    c.strokeStyle = i % 3 ? '#211e1b99' : '#cdc4ac70'; c.lineWidth = .5 + random() * 2;
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 4, y + length * .3, x - 6, y + length * .7, x - 2, y + length); c.stroke();
  }
  const map = canvasTexture(canvas), bumpMap = canvasTexture(canvas, false);
  map.wrapS = map.wrapT = bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap, bumpScale: .065 };
}

// Each card is a cutout of small trumpet flowers and fine fern-like leaves.
// Crossed, individually rotated sprays build a fully volumetric crown.
function flowerSpray() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d'), random = randomGenerator(9301);
  c.lineCap = 'round';
  for (let b = 0; b < 12; b++) {
    const angle = b / 12 * Math.PI * 2 + random() * .3, length = 88 + random() * 105;
    const x = 256 + Math.cos(angle) * length, y = 274 + Math.sin(angle) * length;
    c.strokeStyle = '#514a3c'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(256, 322); c.quadraticCurveTo(256, 260, x, y); c.stroke();
    for (let k = 2; k < 10; k++) for (const side of [-1, 1]) {
      const t = k / 11, lx = 256 + (x - 256) * t, ly = 274 + (y - 274) * t;
      c.fillStyle = k % 2 ? '#425f3c' : '#60744a';
      c.beginPath(); c.ellipse(lx + Math.sin(angle) * side * 7, ly - Math.cos(angle) * side * 7, 4, 12 - k * .6, angle + side * .8, 0, Math.PI * 2); c.fill();
    }
  }
  const blooms = Array.from({length: 210}, () => {
    const angle = random() * Math.PI * 2, radius = Math.sqrt(random()) * 202;
    return {x:256 + Math.cos(angle) * radius, y:247 + Math.sin(angle) * radius * .88, r:5 + random() * 8, shade:random(), tilt:random() * 6.28};
  }).sort((a,b)=>a.y-b.y);
  for (const flower of blooms) {
    c.save(); c.translate(flower.x, flower.y); c.rotate(flower.tilt);
    const {r, shade} = flower;
    const gradient = c.createLinearGradient(0, -r * .5, 0, r * 1.9);
    gradient.addColorStop(0, shade > .45 ? '#d9b9fa' : '#b48bdd');
    gradient.addColorStop(.45, shade > .45 ? '#a97de2' : '#8755c4'); gradient.addColorStop(1, '#55378b');
    c.fillStyle = gradient;
    c.beginPath(); c.moveTo(-r * .75, 0); c.quadraticCurveTo(-r * .5, r * 1.5, 0, r * 1.8);
    c.quadraticCurveTo(r * .45, r * 1.3, r * .8, 0); c.closePath(); c.fill();
    for (let k = 0; k < 5; k++) {
      const a = k / 5 * Math.PI * 2;
      c.fillStyle = ['#c6a1ef','#b691e6','#d4b5f4','#a97bde','#b98eeb'][k];
      c.beginPath(); c.ellipse(Math.cos(a) * r * .52, Math.sin(a) * r * .32, r * .48, r * .37, a, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = '#694099'; c.beginPath(); c.ellipse(0, 0, r * .22, r * .16, 0, 0, 6.29); c.fill();
    c.fillStyle = '#e2c6ee'; c.fillRect(-1, -1, 2, 2); c.restore();
  }
  return canvasTexture(canvas);
}

export function createJacarandas(parent, customPlacements = null, options = {}) {
  const root = new THREE.Group(); root.name = options.name || 'NeonKart / Jacarandas de la 9 de Julio'; parent.add(root);
  const random = randomGenerator(19301949), temp = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  const windTime = { value: 0 }, flowerMap = options.foliageMap || flowerSpray();
  const bark = new THREE.MeshStandardMaterial({ name:'Jacaranda / corteza fisurada', color:options.barkColor ?? 0xb1a394, ...barkSurface(), roughness:.97 });
  const flowers = new THREE.MeshStandardMaterial({ name:options.foliageMap ? 'Plaza / follaje verde' : 'Jacaranda / racimos violetas', map:flowerMap,
    color:0xffffff, roughness:.87, alphaTest:.36, alphaToCoverage:true, side:THREE.DoubleSide,
    emissive:options.foliageMap ? 0x83966c : 0xb6a4d1, emissiveMap:flowerMap, emissiveIntensity:options.foliageMap ? .08 : .16 });
  flowers.onBeforeCompile = shader => {
    shader.uniforms.jacarandaTime = windTime;
    shader.vertexShader = 'uniform float jacarandaTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float phase = instanceMatrix[3].x * .73 + instanceMatrix[3].z * .41;
        transformed.x += sin(jacarandaTime * .85 + phase) * .045 * uv.y;
        transformed.z += cos(jacarandaTime * .64 + phase) * .025 * uv.y;
      #endif`);
  };
  flowers.customProgramCacheKey = () => 'neonkart-jacaranda-wind-v1';
  const soil = new THREE.MeshStandardMaterial({name:'Jacaranda / tierra',color:0x28251f,roughness:1});
  const stone = new THREE.MeshStandardMaterial({name:'Jacaranda / borde de alcorque',color:0x808582,roughness:.83,metalness:.12});
  const iron = new THREE.MeshStandardMaterial({name:'Jacaranda / reja de arbolado',color:0x273539,roughness:.72,metalness:.6});
  const fallen = flowers.clone(); fallen.name = 'Jacaranda / flores caidas'; fallen.emissiveIntensity=.04;
  const cylinder = new THREE.CylinderGeometry(.65, 1, 1, options.radialSegments || 9, 3), plane = new THREE.PlaneGeometry(1, 1), box = new THREE.BoxGeometry(1, 1, 1);
  const soilGeo = new THREE.CylinderGeometry(1, 1, 1, 20);
  const batches = new Map(), solids = [], trees = [];
  function instance(geometry, material, position, scale, rotation, color) {
    let batch = batches.get(material);
    if (!batch) { batch = {geometry, matrices:[], colors:[]}; batches.set(material,batch); }
    temp.position.copy(position); temp.scale.copy(scale); temp.rotation.set(0,0,0);
    if (rotation?.isQuaternion) temp.quaternion.copy(rotation); else if (rotation) temp.rotation.copy(rotation);
    temp.updateMatrix(); batch.matrices.push(temp.matrix.clone()); batch.colors.push(color || new THREE.Color(0xffffff));
  }
  const v = (x,y,z) => new THREE.Vector3(x,y,z);
  function branch(from, to, radius) {
    const direction = to.clone().sub(from), length = direction.length();
    instance(cylinder, bark, from.clone().add(to).multiplyScalar(.5), v(radius,length,radius), new THREE.Quaternion().setFromUnitVectors(up,direction.normalize()));
  }
  const placements = customPlacements || [];
  if (!customPlacements) for (const side of [-1,1]) {
    for (const z of [-67,-49,-12,12,55,72]) placements.push([side*35.6,z,.92+random()*.16]);
    for (const z of [-115,115]) placements.push([side*43.6,side === 1 && z === 115 ? 124 : z,.93]);
    for (const z of [-64,45]) placements.push([side*6.7,z,.83]);
  }
  for (const [index, [x,z,scale]] of placements.entries()) {
    // All planting pits sit outside the drivable ribbon, including the bends.
    if (options.avoidTrack !== false && nearestTrack(x,z).distance < TRACK_WIDTH/2 + 2) continue;
    const origin = v(x,.12,z), yaw = random()*6.28;
    const at = (a,b,c) => v(x+(a*Math.cos(yaw)-c*Math.sin(yaw))*scale,.12+b*scale,z+(a*Math.sin(yaw)+c*Math.cos(yaw))*scale);
    trees.push({x,z,scale});
    const trunk = [at(0,0,0),at(.12,1.6,.08),at(-.12,3.2,.13),at(.15,4.5,0)];
    for (let i=0;i<trunk.length-1;i++) branch(trunk[i],trunk[i+1],(.32-i*.055)*scale);
    for (let i=0;i<5;i++) {
      const angle=i/5*6.28;
      const spread = options.rootSpread ?? .72;
      const rootTip = options.rootFlareHeight ? at(0,options.rootFlareHeight,0) : trunk[1];
      branch(at(Math.cos(angle)*spread,.04,Math.sin(angle)*spread),rootTip,.13*scale);
    }
    const crownBranches=options.simple?4:7;
    for (let b=0;b<crownBranches;b++) {
      const angle=b/crownBranches*6.28+random()*.35, extent=2.5+random()*.9;
      const fork=at(Math.cos(angle)*1.05,4.9+random()*.35,Math.sin(angle)*1.05);
      const tip=at(Math.cos(angle)*extent,5.9+random()*.65,Math.sin(angle)*extent);
      branch(trunk[2+b%2],fork,.16*scale); branch(fork,tip,.09*scale);
      for (let k=0;k<(options.simple?1:3);k++) {
        const a=angle+(k-1)*.55;
        branch(fork,at(Math.cos(a)*(extent+.1),6.2+random(),Math.sin(a)*(extent+.1)),.038*scale);
      }
    }
    // An uneven umbrella crown with small overlapping sprays, never a solid sphere.
    const lobes = [{x:0,y:7.0,z:0,r:1.35}];
    const crownLobes=options.simple?5:9;
    for (let i=0;i<crownLobes;i++) {
      const a=i/crownLobes*6.28, radius=2.0+random()*.65;
      lobes.push({x:Math.cos(a)*radius,y:6.25+random()*.7,z:Math.sin(a)*radius,r:1.1+random()*.32});
    }
    for (const lobe of lobes) for (let i=0;i<(options.simple?8:24);i++) {
      const a=random()*6.28, h=random()*2-1, radius=lobe.r*Math.cbrt(.2+random()*.8);
      const edge=Math.sqrt(1-h*h);
      const position=at(lobe.x+Math.cos(a)*edge*radius,lobe.y+h*radius*.65,lobe.z+Math.sin(a)*edge*radius);
      const size=(1.05+random()*.7)*scale;
      const color=new THREE.Color().setHSL((options.foliageMap ? .26 : .73)+random()*.025,.1+random()*.08,.8+random()*.17);
      instance(plane,flowers,position,v(size,size,1),new THREE.Euler((random()-.5)*2.6,random()*6.28,random()*6.28),color);
    }
    instance(soilGeo,soil,origin,v(1.03,.12,1.03));
    if (options.treeGrates !== false) for (const side of [-1,1]) {
      instance(box,stone,v(x+side*1.15,.16,z),v(.16,.24,2.46));
      instance(box,stone,v(x,.16,z+side*1.15),v(2.14,.24,.16));
      for (let i=-4;i<=4;i++) instance(box,iron,v(x+side*.74,.21,z+i*.22),v(.72,.045,.035));
    }
    for (let i=0;i<(options.fallenLeaves === false ? 0 : 16);i++) {
      const a=random()*6.28, r=1.2+random()*1.55, size=.22+random()*.28;
      instance(plane,fallen,v(x+Math.cos(a)*r,.03+i*.0002,z+Math.sin(a)*r),v(size,size,1),new THREE.Euler(-Math.PI/2,0,random()*6.28));
    }
    // Only the trunk blocks an orbiting camera; foliage remains visually porous.
    const collider = new THREE.Mesh(new THREE.CylinderGeometry(.3*scale,.45*scale,4*scale,6),iron);
    collider.name='Jacaranda / tronco '+index; collider.position.set(x,2*scale,z); collider.visible=false; root.add(collider); solids.push(collider);
  }
  for (const [material,batch] of batches) {
    const mesh = new THREE.InstancedMesh(batch.geometry,material,batch.matrices.length);
    mesh.name=material.name;
    batch.matrices.forEach((matrix,i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,batch.colors[i]);});
    mesh.instanceMatrix.needsUpdate=true; mesh.instanceColor.needsUpdate=true;
    mesh.receiveShadow=true; mesh.castShadow=material===bark;
    mesh.computeBoundingSphere(); root.add(mesh);
  }
  root.userData.treeCount=trees.length;
  return {root,solids,trees,update(time){windTime.value=time;}};
}
