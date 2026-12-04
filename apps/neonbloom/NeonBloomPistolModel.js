import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { combatBuilder } from '../neonkart/kartCombatGeometry.js';

// Small, deterministic PBR surfaces. Both maps belong to the weapon's resource set.
function surface(keep, polymer = false) {
  const size = 512, color = new Uint8Array(size * size * 4), height = new Uint8Array(size * size * 4);
  let seed = polymer ? 3901 : 1409;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4, noise = random();
    const brush = Math.sin(y * 2.8) * 3 + Math.sin(y * .39) * 2;
    const v = polymer ? 169 + noise * 38 : 178 + brush + noise * 10;
    color[i] = v; color[i + 1] = v + 2; color[i + 2] = v + 3; color[i + 3] = 255;
    const h = polymer ? 85 + noise * 125 : 188 + brush + noise * 6;
    height[i] = height[i + 1] = height[i + 2] = h; height[i + 3] = 255;
  }
  if (polymer) {
    // Small irregular pits read as molded stippling instead of wide decorative ribs.
    for (let n = 0; n < 9500; n++) {
      const x = random() * size | 0, y = random() * size | 0, r = 1 + (random() > .75 ? 1 : 0);
      for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
        if (dx * dx + dy * dy > r * r) continue;
        const i = (((y + dy + size) % size) * size + (x + dx + size) % size) * 4;
        color[i] = color[i + 1] = color[i + 2] = dx + dy < 0 ? 205 : 132;
        height[i] = height[i + 1] = height[i + 2] = 75;
      }
    }
  } else {
    for (let n = 0; n < 80; n++) {
      const x = random() * size | 0, y = random() * size | 0, length = 3 + (random() * 28 | 0);
      for (let k = 0; k < length; k++) {
        const i = (y * size + (x + k) % size) * 4;
        color[i] = color[i + 1] = color[i + 2] = 195 + random() * 20;
        height[i] = height[i + 1] = height[i + 2] = 220;
      }
    }
  }
  const texture = (pixels, srgb) => {
    const t = keep(new THREE.DataTexture(pixels, size, size));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  return { map: polymer ? texture(color, true) : null, height: texture(height, false) };
}

function geometry(points, uvs, indices) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(indices); g.computeVertexNormals(); return g;
}

// A hollow, chamfered slide. The top/right port is omitted from the shell, so the
// recessed barrel hood and interior stay visible when the slide cycles.
function slideShell(builder, material) {
  const sections = [[-.364,.043,.057,.123],[-.353,.048,.048,.135],[-.187,.049,.048,.135],
    [-.079,.049,.048,.135],[.055,.048,.048,.135],[.069,.044,.052,.128]];
  const verts = [], uv = [], indices = [], count = 11;
  for (const [z,w,lo,hi] of sections) {
    const ring = [[w,lo+.007],[w,.075],[w,hi-.012],[w-.012,hi],[-.012,hi],[-w+.012,hi],
      [-w,hi-.012],[-w,lo+.007],[-w+.007,lo],[w-.007,lo],[w,lo+.007]];
    for (let j=0;j<count;j++) { verts.push(ring[j][0],ring[j][1],z); uv.push((z+.364)/.433,j/(count-1)); }
  }
  for(let s=0;s<sections.length-1;s++)for(let j=0;j<count-1;j++){
    if(s===2&&j>=1&&j<=3)continue;
    const a=s*count+j,b=a+count;indices.push(a,a+1,b,a+1,b+1,b);
  }
  builder.part(geometry(verts,uv,indices),material);
  // End plates have actual barrel/guide-rod holes, not dark disks on solid boxes.
  for (const front of [true,false]) {
    const shape=new THREE.Shape();const ring=front?[[.043,.064],[.043,.111],[.031,.123],[-.031,.123],[-.043,.111],[-.043,.064],[-.036,.057],[.036,.057]]:
      [[.044,.059],[.044,.116],[.032,.128],[-.032,.128],[-.044,.116],[-.044,.059],[-.037,.052],[.037,.052]];
    ring.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
    if(front)for(const [y,r] of [[.096,.0195],[.066,.0068]]){const hole=new THREE.Path();hole.absellipse(0,y,r,r,0,Math.PI*2,true);shape.holes.push(hole);}
    const g=new THREE.ExtrudeGeometry(shape,{depth:.003,steps:1,bevelEnabled:false,curveSegments:28});g.translate(0,0,front?-.365:.066);builder.part(g,material);
  }
}

// Elliptical cross sections make the backstrap, palm swell and grip heel one
// continuous surface. Insets follow that surface instead of sitting on boxes.
function grip(builder, material, inset) {
  const sections=[[.037,.032,.02,.043],[.017,.034,.027,.041],[-.013,.037,.035,.043],[-.041,.039,.041,.048],
    [-.063,.042,.046,.05],[-.106,.044,.056,.052],[-.158,.045,.07,.054],[-.211,.043,.085,.056],[-.233,.041,.089,.054]];
  const points=[],uv=[],idx=[],steps=32,power=.57;
  for(const [y,w,z,d]of sections)for(let j=0;j<=steps;j++){
    const a=j/steps*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    points.push(Math.sign(c)*Math.abs(c)**power*w,y,z+Math.sign(s)*Math.abs(s)**power*d);uv.push(j/steps,(y+.233)/.27);
  }
  for(let s=0;s<sections.length-1;s++)for(let j=0;j<steps;j++){
    const a=s*(steps+1)+j,b=a+steps+1;idx.push(a,a+1,b,a+1,b+1,b);
  }
  for(const [s,reverse]of[[0,true],[sections.length-1,false]]){
    const [y,,z]=sections[s],center=points.length/3;points.push(0,y,z);uv.push(.5,.5);
    for(let j=0;j<=steps;j++){
      const k=(s*(steps+1)+j)*3;points.push(...points.slice(k,k+3));uv.push(j/steps,0);
      if(j)reverse?idx.push(center,center+j+1,center+j):idx.push(center,center+j,center+j+1);
    }
  }
  builder.part(geometry(points,uv,idx),material);
  for(const side of[-1,1]){
    const p=[],u=[],ix=[],rows=sections.slice(3),n=16;
    rows.forEach(([y,w,z,d],row)=>{
      const extent=row===0?.36:row===rows.length-1?.4:.73;
      for(let j=0;j<=n;j++){
        const a=(-1+j/n*2)*extent;
        p.push(side*(Math.cos(a)**power*w+.0012),y,z+Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**power*d);
        u.push(j/n,(y+.233)/.19);
      }
    });
    for(let r=0;r<rows.length-1;r++)for(let j=0;j<n;j++){
      const a=r*(n+1)+j,b=a+n+1;side>0?ix.push(a,a+1,b,a+1,b+1,b):ix.push(a,b,a+1,a+1,b,b+1);
    }
    builder.part(geometry(p,u,ix),inset);
  }
  const back=[],backUV=[],backIndices=[],rows=sections.slice(3),columns=16;
  rows.forEach(([y,w,z,d],row)=>{
    const extent=row===0?.25:row===rows.length-1?.32:.49;
    for(let j=0;j<=columns;j++){
      const a=Math.PI/2+(-1+j/columns*2)*extent,c=Math.cos(a);
      back.push(Math.sign(c)*Math.abs(c)**power*w,y,z+Math.sin(a)**power*d+.0012);
      backUV.push(j/columns,(y+.233)/.19);
    }
  });
  for(let row=0;row<rows.length-1;row++)for(let col=0;col<columns;col++){
    const a=row*(columns+1)+col,b=a+columns+1;backIndices.push(a,a+1,b,a+1,b+1,b);
  }
  builder.part(geometry(back,backUV,backIndices),inset);
}

function profile(builder, shape, width, material, bevel=.002) {
  const g=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelThickness:.0012,bevelSize:bevel,bevelSegments:4,curveSegments:20,steps:1});
  g.rotateY(Math.PI/2);g.translate(-width/2,0,0);builder.part(toCreasedNormals(g,Math.PI/4),material);
}

export function createBloomPistolModel(keep, shared) {
  const metal=surface(keep),texture=surface(keep,true);
  const finish=(base,color,roughness,metalness)=>{const m=keep(base.clone());m.color.setHex(color);m.roughness=roughness;m.metalness=metalness;return m;};
  const coat=finish(shared.steel,0xd4dadc,.28,1),steel=finish(shared.edge,0xe2e5e3,.16,1);
  const edge=finish(shared.dark,0x9ca6a9,.38,.95);
  for(const m of[coat,steel,edge]){
    m.name=m===coat?'NB-09 / brushed chrome slide':m===steel?'NB-09 / polished stainless barrel':'NB-09 / satin steel controls';
    m.map=null;m.bumpMap=metal.height;m.roughnessMap=metal.height;m.bumpScale=.00003;
    m.envMap=shared.chromeEnvMap;m.envMapIntensity=1.12;
  }
  const frame=finish(shared.grip,0x252b2e,.87,.02);frame.bumpScale=.00016;
  const rubber=finish(frame,0x30373a,.92,0);rubber.map=texture.map;rubber.bumpMap=texture.height;rubber.bumpScale=.00036;
  const black=shared.black;
  const sight=finish(shared.amber,0xe5d4a5,.55,.04);sight.emissive.setHex(0xc5ddab);sight.emissiveIntensity=.12;
  const b=combatBuilder(keep);
  // Curved polymer dust cover, undercut trigger area and beavertail.
  const body=new THREE.Shape();body.moveTo(.345,.04);body.lineTo(-.062,.04);body.quadraticCurveTo(-.097,.043,-.096,.021);
  body.quadraticCurveTo(-.079,.007,-.05,.012);body.lineTo(.02,.007);body.lineTo(.078,-.009);
  body.quadraticCurveTo(.104,-.035,.147,-.027);body.lineTo(.327,-.014);body.quadraticCurveTo(.35,-.013,.345,.04);body.closePath();
  profile(b,body,.082,frame,.005);
  b.box([.08,.007,.23],black,[0,.046,-.202],undefined,.002);
  // Accessory rail: fine, short lugs molded into the dust cover.
  for(let i=0;i<3;i++)b.box([.084,.008,.012],frame,[0,-.017,-.268+i*.026],undefined,.0015);
  grip(b,frame,rubber);
  b.box([.092,.015,.124],rubber,[0,-.241,.087],[-.12,0,0],.006);
  b.box([.055,.0015,.063],frame,[0,-.251,.085],undefined,.001);
  // Broad trigger guard with an open D-shaped interior and a separate curved trigger.
  const guard=new THREE.Shape();guard.moveTo(.159,.006);guard.quadraticCurveTo(.181,-.022,.17,-.072);
  guard.quadraticCurveTo(.161,-.094,.119,-.094);guard.lineTo(.064,-.091);guard.quadraticCurveTo(.035,-.082,.034,-.014);
  guard.lineTo(.047,.008);guard.closePath();
  const hole=new THREE.Path();hole.moveTo(.146,-.014);hole.lineTo(.055,-.014);hole.quadraticCurveTo(.05,-.065,.071,-.075);
  hole.lineTo(.121,-.077);hole.quadraticCurveTo(.153,-.076,.155,-.061);hole.quadraticCurveTo(.159,-.029,.146,-.014);guard.holes.push(hole);
  profile(b,guard,.025,frame,.0025);
  const trigger=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.006,-.086),new THREE.Vector3(0,-.025,-.105),new THREE.Vector3(0,-.058,-.097)]);
  b.part(new THREE.TubeGeometry(trigger,18,.0044,10),steel);
  b.box([.005,.025,.005],black,[0,-.031,-.108],[.12,0,0],.001);
  // Flush pins, slide catch, takedown latch and checkered magazine release.
  for(const side of[-1,1]){
    for(const [z,y]of[[-.014,.017],[-.105,.02]])b.tube(.0042,.002,steel,[side*.043,y,z],[0,0,Math.PI/2]);
    b.box([.004,.009,.036],edge,[side*.045,.035,-.089],undefined,.002);
    for(let j=0;j<4;j++)b.part(new THREE.BoxGeometry(.0015,.006,.0015),black,[side*.048,.035,-.099+j*.007]);
    b.box([.004,.014,.017],rubber,[side*.041,-.022,-.006],[.2,0,0],.002);
    for(let j=0;j<3;j++)b.part(new THREE.BoxGeometry(.0015,.0015,.012),frame,[side*.044,-.017-j*.004,-.005]);
  }
  b.box([.005,.012,.047],edge,[-.045,.025,-.007],undefined,.003);
  b.box([.004,.014,.019],edge,[-.049,.023,.009],undefined,.002);
  for(let i=0;i<4;i++)b.part(new THREE.BoxGeometry(.0015,.001,.013),black,[-.052,.019+i*.003,.009]);
  // Steel chassis seen through the frame/slide seam.
  b.box([.076,.007,.17],edge,[0,.043,-.02],undefined,.0015);
  const root=b.finish('NB-09 / two-tone chrome pistol');

  const barrel=combatBuilder(keep);
  barrel.part(new THREE.CylinderGeometry(.0178,.019,.28,32,1,true),steel,[0,.096,-.226],[Math.PI/2,0,0]);
  barrel.part(new THREE.LatheGeometry([new THREE.Vector2(.0128,-.02),new THREE.Vector2(.0128,.006),new THREE.Vector2(.0178,.006),new THREE.Vector2(.0178,-.02)].reverse(),32),steel,[0,.096,-.361],[Math.PI/2,0,0]);
  barrel.tube(.0127,.002,black,[0,.096,-.337]);
  barrel.box([.069,.048,.104],steel,[.01,.105,-.133],undefined,.003);
  barrel.box([.053,.001,.079],edge,[.01,.13,-.135],undefined,.0006);
  const movingBarrel=barrel.finish('NB-09 / tilting barrel');root.add(movingBarrel);
  const rod=combatBuilder(keep);rod.tube(.006,.23,edge,[0,.066,-.252]);rod.tube(.0055,.002,black,[0,.066,-.368]);
  root.add(rod.finish('NB-09 / recoil guide'));

  const s=combatBuilder(keep);slideShell(s,coat);
  // Port wall thickness and the spring extractor on its lower lip.
  s.box([.031,.003,.109],edge,[-.025,.13,-.133],undefined,.001);
  s.box([.004,.008,.068],edge,[.05,.077,-.12],undefined,.0015);
  s.box([.006,.017,.023],coat,[.05,.095,-.066],undefined,.002);
  for(const side of[-1,1]){
    // Shallow front and rear cocking serrations; separated shoulders catch light.
    for(const [start,count]of[[.038,7],[-.257,5]])for(let i=0;i<count;i++){
      const z=start-i*.011;
      s.box([.0015,.055,.004],black,[side*.0497,.086,z],[.12,0,0],.0005);
      s.part(new THREE.BoxGeometry(.001,.051,.0008),edge,[side*.0502,.086,z+.003],[.12,0,0]);
    }
    // Broken edge wear, kept fine enough to avoid a chrome outline.
    for(let i=0;i<5;i++)s.part(new THREE.BoxGeometry(.001,.001,.015+i*.001),edge,[side*.0495,.052,-.23+i*.046]);
  }
  // A compact rear plate and low, three-dot iron sights replace the bolted block.
  s.box([.048,.052,.003],black,[0,.087,.071],undefined,.005);
  s.box([.039,.041,.002],steel,[0,.087,.073],undefined,.004);
  for(let i=0;i<5;i++)s.part(new THREE.BoxGeometry(.031,.0013,.001),black,[0,.077+i*.004,.0745]);
  s.box([.058,.009,.027],black,[0,.139,.025],undefined,.002);
  for(const x of[-.019,.019]){
    s.box([.014,.012,.024],black,[x,.149,.025],undefined,.002);
    s.tube(.0026,.0015,sight,[x,.151,.038]);
  }
  s.box([.009,.012,.026],black,[0,.141,-.328],undefined,.0015);
  s.tube(.0027,.001,sight,[0,.145,-.313]);
  const slide=s.finish('NB-09 / reciprocating slide');root.add(slide);

  // Shared decal atlas for understated serial stamps and grip badges.
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const c=canvas.getContext('2d');
  c.fillStyle='#667279';c.font='500 46px Arial';c.strokeStyle='#c7cdce';c.lineWidth=.8;c.strokeText('NB-09',24,62);c.fillText('NB-09',24,62);c.font='22px monospace';c.fillText('NEON INDUSTRIES',25,99);
  c.fillStyle='#78838b';c.font='20px monospace';c.fillText('9 x 19   /   N 02419',25,133);
  c.font='22px monospace';c.fillText('9 x 19',571,53);c.fillText('N 02419',571,85);
  c.strokeStyle='#697678';c.lineWidth=4;c.beginPath();c.roundRect(810,24,120,98,17);c.stroke();c.font='bold 48px Arial';c.fillText('NB',836,89);
  const atlas=keep(new THREE.CanvasTexture(canvas));atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;
  const ink=keep(new THREE.MeshStandardMaterial({map:atlas,transparent:true,depthWrite:false,roughness:.6,metalness:.35,polygonOffset:true,polygonOffsetFactor:-1}));
  function decal(parent,region,size,pos,rotation){
    const g=keep(new THREE.PlaneGeometry(...size)),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(region[0]+uv.getX(i)*region[2])/1024,1-(region[1]+(1-uv.getY(i))*region[3])/256);
    const mesh=new THREE.Mesh(g,ink);mesh.position.fromArray(pos);mesh.rotation.set(...rotation);parent.add(mesh);
  }
  decal(slide,[0,0,450,144],[.132,.042],[-.0505,.088,-.154],[0,-Math.PI/2,0]);
  decal(movingBarrel,[555,16,180,90],[.064,.03],[.048,.107,-.133],[0,Math.PI/2,0]);
  for(const side of[-1,1])decal(root,[798,13,146,125],[.021,.019],[side*.0465,-.127,.061],[0,side*Math.PI/2,0]);
  root.userData.muzzle=[0,.096,-.37];
  root.userData.slide=slide;
  root.userData.animate=age=>{
    const stroke=THREE.MathUtils.smoothstep(age,0,.028)*(1-THREE.MathUtils.smoothstep(age,.045,.14));
    slide.position.z=stroke*.052;movingBarrel.position.z=stroke*.009;movingBarrel.rotation.x=-stroke*.018;
  };
  return root;
}
