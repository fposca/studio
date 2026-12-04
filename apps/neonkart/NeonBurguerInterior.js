import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createNeonBurguerSurface } from './NeonBurguerSurfaces.js';
import { createNeonBurguerDiningProps } from './NeonBurguerDiningProps.js';
import { createNeonBurguerLogoMaterial } from './NeonBurguerLogo.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createMenuBoardCanvas, createBrandCanvas } from './NeonBurguerArt.js';
import { createDepartmentSignCanvas, createCounterGuideCanvas, createDepartmentTickerCanvas } from './NeonBurguerSigns.js';

function random(seed) { return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; }; }

function surface(kind, renderer, resources) {
  const detailed = createNeonBurguerSurface(kind, renderer, resources);
  if (detailed) return detailed;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const height=document.createElement('canvas');height.width=height.height=512;
  const c=canvas.getContext('2d'),h=height.getContext('2d'),rnd=random(kind.length*717+41);
  const base=kind==='tile'?'#c9cbbd':'#34434b';
  c.fillStyle=base;c.fillRect(0,0,512,512);h.fillStyle='#b4b4b4';h.fillRect(0,0,512,512);
  for(let i=0;i<21000;i++){
    const x=rnd()*512,y=rnd()*512,v=rnd(),size=.4+rnd()*1.1;
    c.fillStyle=v>.5?`rgba(237,229,207,${.03+rnd()*.15})`:`rgba(8,20,25,${.025+rnd()*.12})`;c.fillRect(x,y,size,size);
    h.fillStyle=v>.5?'#c4c4c4':'#a3a3a3';h.fillRect(x,y,size,size);
  }
  if(kind==='tile') {
    const tw=128,th=64;
    for(let y=0;y<512;y+=th)for(let x=-(y/th%2)*tw/2;x<512;x+=tw){
      c.fillStyle=`rgba(${rnd()>.5?'245,242,222':'36,45,50'},${rnd()*.07})`;c.fillRect(x+3,y+3,tw-6,th-6);
      c.strokeStyle='#768382';c.lineWidth=4;c.strokeRect(x,y,tw,th);
      c.strokeStyle='#e4e3cb66';c.lineWidth=1;c.strokeRect(x+3,y+3,tw-6,th-6);
      h.strokeStyle='#292929';h.lineWidth=4;h.strokeRect(x,y,tw,th);h.strokeStyle='#dedede';h.lineWidth=1;h.strokeRect(x+3,y+3,tw-6,th-6);
    }
  }

  const textures=[canvas,height].map((image,i)=>{const t=new THREE.CanvasTexture(image);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(i===0)t.colorSpace=THREE.SRGBColorSpace;resources.add(t);return t;});
  const m=new THREE.MeshStandardMaterial({map:textures[0],bumpMap:textures[1],bumpScale:kind==='tile'?.011:.003,roughness:kind==='tile'?.37:.93,metalness:0});resources.add(m);return m;
}

// Meter-based UVs prevent the wood and stone from stretching across long panels.
function mapSurface(g,density=1){
  const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
    const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
    if(ay>=ax&&ay>=az)uv.setXY(i,p.getX(i)*density,p.getZ(i)*density);
    else if(ax>=az)uv.setXY(i,p.getZ(i)*density,p.getY(i)*density);
    else uv.setXY(i,p.getX(i)*density,p.getY(i)*density);
  }
  return g;
}

export function createNeonBurguerInterior(root,scene,renderer,resources,artwork={}) {
  const mats={};for(const kind of ['floor','tile','cement','wood','stone','steel','fabric'])mats[kind]=surface(kind,renderer,resources);
  const plain=(color,roughness=.6,metalness=.1,emissive=0,intensity=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:intensity});resources.add(m);return m;};
  mats.dark=plain(0x111d28,.51,.3);mats.brass=plain(0xb39558,.32,.74);mats.paper=plain(0xe8e6cc,.8,0);
  mats.gold=plain(0xffcc7b,.3,.1,0xffbb59,1.2);mats.pink=plain(0xff6bb5,.4,.1,0xff4389,.9);mats.cyan=plain(0x71decc,.3,.1,0x37d9c6,.8);
  mats.piping=plain(0x518e85,.73,0);mats.stitch=plain(0x53877d,.92,0);
  mats.rubber=plain(0x101819,.94,0);
  mats.glass=plain(0x294b5b,.15,.45,0x4b9ca6,.12);
  const geometryCache=new Map(), staticParts=[];
  const block=(material,x,y,z,w,h,d,bevel=0,density=1)=>{
    const key=[w,h,d,bevel,density].join('/');let geometry=geometryCache.get(key);
    if(!geometry){geometry=mapSurface(bevel?new RoundedBoxGeometry(w,h,d,Math.min(w,h,d)<.04?1:2,Math.min(bevel,w/4,h/4,d/4)):new THREE.BoxGeometry(w,h,d),density);geometryCache.set(key,geometry);resources.add(geometry);}
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);root.add(mesh);staticParts.push(mesh);return mesh;
  };
  const screen=(canvas,x,y,z,w,h,rotation=0)=>{
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());resources.add(texture);
    const material=new THREE.MeshBasicMaterial({map:texture,toneMapped:false});resources.add(material);
    const geometry=new THREE.PlaneGeometry(w,h);resources.add(geometry);const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.rotation.y=rotation;root.add(mesh);return mesh;
  };
  const logoMaterial=createNeonBurguerLogoMaterial(resources);
  const logoScreen=(x,y,z,w,h,rotation=0)=>{
    const geometry=new THREE.PlaneGeometry(w,h);resources.add(geometry);
    const mesh=new THREE.Mesh(geometry,logoMaterial);
    mesh.name='NeonBurguer / golden arches logo';
    mesh.position.set(x,y,z);mesh.rotation.y=rotation;root.add(mesh);return mesh;
  };
  const cylinder=(material,x,y,z,r,h,topRadius=r)=>{
    const key=['cylinder',r,h,topRadius].join('/');let geometry=geometryCache.get(key);
    if(!geometry){geometry=new THREE.CylinderGeometry(topRadius,r,h,32);geometryCache.set(key,geometry);resources.add(geometry);}
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);root.add(mesh);staticParts.push(mesh);return mesh;
  };
  const piping=(x,y,z,w,h,plane='xy')=>{
    const radius=.07,points=[];
    for(const [cx,cy,angle] of [[w/2-radius,h/2-radius,0],[-w/2+radius,h/2-radius,Math.PI/2],[-w/2+radius,-h/2+radius,Math.PI],[w/2-radius,-h/2+radius,Math.PI*1.5]]){
      for(let i=0;i<=6;i++){
        const a=angle+i*Math.PI/12,px=cx+Math.cos(a)*radius,py=cy+Math.sin(a)*radius;
        points.push(plane==='xy'?new THREE.Vector3(px,py,0):new THREE.Vector3(0,py,px));
      }
    }
    const curve=new THREE.CatmullRomCurve3(points,true);
    const geometry=new THREE.TubeGeometry(curve,48,.006,5,true);resources.add(geometry);
    const mesh=new THREE.Mesh(geometry,mats.piping);mesh.position.set(x,y,z);root.add(mesh);staticParts.push(mesh);
  };


  const dining=createNeonBurguerDiningProps(root,renderer,resources,staticParts,mats);

  // Four subtly varied one-meter slabs per texture, with recessed grout and fine aggregate.
  block(mats.floor,0,-.13,0,16,.24,12,0,.25);
  // Dark stone dining bays and a thin brass reveal frame the lighter walking aisle.
  for(const side of [-1,1]){
    block(mats.stone,side*6.12,-.006,2.6,3.1,.008,5.15,0,.38);
    block(mats.brass,side*4.56,.001,2.6,.018,.01,5.16);
    for(const z of [.02,5.18])block(mats.brass,side*6.12,.001,z,3.14,.01,.018);
  }
  // Inlaid metal lines and directional markers guide visitors toward the counter.
  for(const side of [-1,1]){
    block(mats.stone,side*2.54,.002,2.15,.11,.008,6.9);
    block(mats.brass,side*2.54,.009,2.15,.025,.008,6.88);
    for(let i=0;i<8;i++)block(i%2?mats.cyan:mats.brass,side*2.36,.013,-.75+i*.77,.11,.009,.045);
  }
  block(mats.cement,0,3,-6,16,6,.3,0,.55);
  block(mats.tile,0,1.5,-5.8,15.6,2.9,.06,0,.7);
  for(const side of [-1,1]){
    block(mats.cement,side*8,3,0,.3,6,12,0,.65);
    block(mats.tile,side*7.8,1.03,0,.09,2.05,11.8,0,.75);
    block(mats.brass,side*7.73,2.06,0,.035,.035,11.8);
    block(mats.dark,side*7.7,.12,0,.1,.24,11.8);
    block(mats.brass,side*7.42,.003,0,.035,.016,11.6);
    block(mats.brass,side*2.8,.006,1.7,.025,.017,6.8);
    // Three separate wall bays. The old central sign extended into the next
    // department at the same depth, making both meshes and artwork z-fight.
    const wallSign=(canvas,z,width,height,accent,id,artHeight=height)=>{
      block(mats.brass,side*7.77,3.75,z,.055,height+.17,width+.17,.012);
      block(mats.dark,side*7.68,3.75,z,.12,height+.07,width+.07,.035);
      // Artwork stands 2 cm clear of the inward frame face, on both walls.
      const face=canvas?screen(canvas,side*7.60,3.75,z,width,artHeight,-side*Math.PI/2):logoScreen(side*7.60,3.75,z,width,artHeight,-side*Math.PI/2);
      face.name='neonburguer-wall-sign-'+(side<0?'left-':'right-')+id;
      block(accent,side*7.596,3.75-height/2-.045,z,.025,.024,width-.12);
    };
    wallSign(null,0,3.08,1.72,mats.gold,'brand',1.05);
    for(const [index,z] of [[side<0?0:1,-3.7],[side<0?2:3,3.7]]){
      wallSign(createDepartmentSignCanvas(index),z,3.04,1.71,index===2?mats.pink:index===3?mats.gold:mats.cyan,String(index));
    }
  }

  // Floating stone countertop, fluted timber frontage and brushed brass details.
  block(mats.dark,0,.51,-1.9,9.65,1.02,1.6,.07);
  block(mats.wood,0,.54,-1.055,9.38,.84,.12,.025,.8);
  const fluteGeometry=mapSurface(new RoundedBoxGeometry(.11,.82,.09,1,.018),.8);resources.add(fluteGeometry);
  const flutes=new THREE.InstancedMesh(fluteGeometry,mats.wood,58),matrix=new THREE.Matrix4();
  for(let i=0;i<58;i++){matrix.makeTranslation(-4.54+i*.159,.55,-.962);flutes.setMatrixAt(i,matrix);flutes.setColorAt(i,new THREE.Color().setScalar(.78+(i*17%11)*.022));}root.add(flutes);
  block(mats.brass,0,.12,-1.015,9.4,.16,.06,.012);
  block(mats.stone,0,1.12,-1.9,10,.21,1.95,.075,.42);
  // A recessed reveal and wrapped stone ends give the counter a solid slab profile.
  block(mats.dark,0,1.006,-1.9,9.76,.035,1.79,.014);
  for(const side of [-1,1]){
    block(mats.stone,side*4.89,.58,-1.87,.16,.94,1.86,.035,.42);
    block(mats.brass,side*4.795,.59,-.968,.018,.86,.035);
  }
  block(mats.brass,0,1.065,-.93,9.85,.035,.045,.01);
  block(mats.gold,0,.984,-.97,9.55,.025,.04);
  block(mats.dark,0,.53,-.88,3.65,.91,.06,.035);
  logoScreen(0,.53,-.835,2.65,.903);
  for(const side of [-1,1]){
    block(mats.dark,side*3.25,.58,-.85,2.84,.47,.07,.03);
    screen(artwork.counterGuide?.(side)??createCounterGuideCanvas(side),side*3.25,.58,-.805,2.72,.42).name='neonburguer-counter-guide-'+side;
    block(mats.cyan,side*3.25,.84,-.81,2.67,.018,.035);
  }

  // Kitchen cabinets, a tiled backsplash and compact equipment behind the seller.
  block(mats.steel,0,.57,-5.05,14.3,1.13,1.22,.03,.8);
  block(mats.stone,0,1.17,-5.03,14.5,.12,1.38,.03,.42);
  for(let i=0;i<10;i++){
    const x=-6.42+i*1.43;block(mats.dark,x,.55,-4.42,1.36,.98,.025,.015);
    block(mats.steel,x,.56,-4.39,1.31,.92,.035,.015,.9);
    // Recessed drawer, inset door and a raised metal handle.
    block(mats.dark,x,.84,-4.365,1.24,.012,.008);
    block(mats.dark,x,.695,-4.365,1.24,.014,.008);
    block(mats.steel,x,.75,-4.35,.48,.026,.055,.008);
    for(const y of [.42,.62])block(mats.dark,x+.43,y,-4.343,.032,.025,.045,.006);
    block(mats.brass,x+.43,.52,-4.305,.03,.22,.038,.009);
  }
  for(const side of [-1,1]){
    const x=side*5.8;
    dining.coffeeMachine(x,1.23,-5);
    block(mats.wood,side*3.8,1.27,-4.93,1.3,.07,.7,.025);
  }

  // Shelves and color-coded supplies make the prep station feel used.
  for(const y of [1.92,2.25])block(mats.steel,0,y,-5.38,4.6,.045,.35,.012);
  for(let i=0;i<13;i++){
    const x=-2.04+i*.34,material=i%4===0?mats.pink:i%3===0?mats.gold:mats.cyan;
    cylinder(material,x,2.035,-5.32,.07,.18);
    cylinder(mats.dark,x,2.14,-5.32,.072,.026);
  }

  for(let i=0;i<3;i++){
    const x=(i-1)*4.42;
    block(mats.dark,x,3.8,-5.61,4.24,2.71,.18,.055);
    block(mats.steel,x,3.8,-5.6,4.15,2.62,.19,.04);
    block(mats.dark,x,3.8,-5.48,4.1,2.57,.025,.025);
    screen(artwork.menuBoard?.(i)??createMenuBoardCanvas(i),x,3.8,-5.458,4.04,2.525).name='neonburguer-menu-board-'+i;
    block(i===0?mats.gold:i===1?mats.cyan:mats.pink,x,2.46,-5.48,3.78,.025,.04);
  }
  // A fourth, horizontal menu names the departments beyond the three main boards.
  block(mats.dark,0,2.255,-5.48,13.6,.36,.1,.02);
  screen(artwork.ticker?.()??createDepartmentTickerCanvas(),0,2.255,-5.405,13.45,.29).name='neonburguer-menu-ticker';
  block(mats.brass,0,2.07,-5.455,13.6,.02,.07);

  block(mats.wood,0,5.61,-5.63,15,.3,.2,.025,.7);
  block(mats.gold,0,5.43,-5.6,14.7,.025,.08);

  // Tableware and a checkout terminal ground the space as a real diner.
  cylinder(mats.dark,3.25,1.34,-1.85,.12,.38);
  block(mats.dark,3.25,1.61,-1.85,.86,.52,.11,.045);
  screen(artwork.checkout?.()??createBrandCanvas('AUTO NEON','HABLÁ CON EL EMPLEADO'),3.25,1.61,-1.785,.77,.4).name='neonburguer-checkout-screen';
  block(mats.brass,3.25,1.225,-1.85,.58,.035,.4,.015);
  for(let i=0;i<3;i++)dining.drink(-3.45+i*.32,1.226,-1.7+i*.05,-.18+i*.25);
  dining.meal(-1.65,1.226,-1.85,.12);

  // Upholstered dining booths: individual cushions, piped borders and timber end caps.
  for(const side of [-1,1]){
    block(mats.rubber,side*7.18,.08,2.65,1.04,.15,4.12,.025);
    block(mats.wood,side*7.18,.36,2.65,1.2,.5,4.2,.055,.65);
    block(mats.dark,side*6.57,.37,2.65,.025,.28,4.02,.008);
    block(mats.brass,side*6.55,.18,2.65,.024,.035,4.06,.008);
    block(mats.dark,side*7.67,1.26,2.65,.22,1.35,4.19,.05);
    for(let i=0;i<8;i++){
      const z=.85+i*.514;
      block(mats.fabric,side*7.18,.73,z,1.16,.25,.496,.095,1.7);
      // Soft convex back panels catch the light instead of a flat painted rectangle.
      const cushion=block(mats.fabric,side*7.55,1.34,z,.27,1.13,.496,.105,1.7);
      cushion.rotation.z=-side*.055;
      piping(side*7.387,1.34,z,.439,1.06,'yz');
      block(mats.piping,side*6.603,.744,z,.014,.012,.414,.004);
      // Short stitch marks along the front hem are merged with the furniture.
      for(let j=0;j<9;j++)block(mats.stitch,side*6.596,.68,z-.19+j*.047,.009,.014,.017);
    }
    block(mats.brass,side*7.56,1.94,2.65,.18,.035,4.18,.012);
    for(const z of [.52,4.78]){
      block(mats.wood,side*7.18,.53,z,1.22,.84,.11,.045,.65);
      block(mats.fabric,side*7.18,.97,z,1.16,.12,.16,.055,1.7);
    }
    for(const z of [1.55,3.85]){
      const x=side*6.21;
      // Honed dark terrazzo, a rounded bullnose, brass reveal and cast pedestal.
      block(mats.stone,x,1.045,z,1.66,.155,1.56,.066,.48);
      block(mats.brass,x,.973,z,1.57,.025,1.47,.012);
      block(mats.dark,x,.941,z,1.38,.05,1.28,.024);
      cylinder(mats.steel,x,.51,z,.085,.82,.105);
      cylinder(mats.brass,x,.9,z,.112,.045);
      cylinder(mats.brass,x,.17,z,.112,.045);
      cylinder(mats.rubber,x,.027,z,.425,.035);
      cylinder(mats.dark,x,.075,z,.42,.075,.34);
      cylinder(mats.steel,x,.118,z,.34,.018,.29);
      for(const [dx,dz] of [[-.24,0],[.24,0],[0,-.24],[0,.24]]){
        cylinder(mats.brass,x+dx,.131,z+dz,.018,.012);
      }
      // Metal napkin caddy, folded paper, ceramic cup and a shallow saucer.
      block(mats.steel,x,1.2,z-.24,.23,.16,.14,.018);
      block(mats.dark,x,1.283,z-.24,.17,.009,.074,.004);
      block(mats.paper,x,1.31,z-.24,.16,.07,.03,.006);
      dining.coffeeCup(x+side*.48,1.123,z-.43,-side*.4);
      dining.drink(x-side*.49,1.123,z-.43,side*.35);
      dining.meal(x-side*.08,1.123,z+.19,side*.07);
    }
  }

  // Ceiling coffers and warm strip luminaires; only two local lights are needed.
  block(mats.dark,0,6.05,0,16,.23,12);
  for(const x of [-6,-3,0,3,6])block(mats.cement,x,5.9,0,.09,.18,11.7);
  for(const z of [-4.6,-1.1,2.5]){
    block(mats.dark,0,5.77,z,12.4,.15,.37,.035);
    block(mats.gold,0,5.675,z,11.9,.025,.16,.01);
  }
  for(const x of [-4,0,4]){
    cylinder(mats.brass,x,5.41,-2.2,.035,.57);
    cylinder(mats.dark,x,5.08,-2.2,.25,.17);
    cylinder(mats.gold,x,4.97,-2.2,.19,.018);
  }
  for(const side of [-1,1])block(mats.cyan,side*7.68,5.76,0,.035,.04,11.4);
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;const sc=shadowCanvas.getContext('2d');const shade=sc.createRadialGradient(64,64,10,64,64,64);shade.addColorStop(0,'#0000008a');shade.addColorStop(1,'#00000000');sc.fillStyle=shade;sc.fillRect(0,0,128,128);
  const shadowTexture=new THREE.CanvasTexture(shadowCanvas);resources.add(shadowTexture);const shadowMaterial=new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false});resources.add(shadowMaterial);
  const shadowGeometry=new THREE.PlaneGeometry(1,1);resources.add(shadowGeometry);
  for(const [x,z,w,d] of [[0,-1.85,10.7,2.7],[-7.1,2.65,1.7,4.85],[7.1,2.65,1.7,4.85],...[-1,1].flatMap(side=>[1.55,3.85].map(z=>[side*6.21,z,1.65,1.65]))]){const mesh=new THREE.Mesh(shadowGeometry,shadowMaterial);mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.002,z);mesh.scale.set(w,d,1);root.add(mesh);}

  // The shop is static. Batch solid furnishings by material so added seams, cushions
  // and cabinet details do not add hundreds of draw calls on mobile GPUs.
  const batches=new Map();
  for(const mesh of staticParts){
    mesh.updateMatrix();
    const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrix);
    if(!batches.has(mesh.material))batches.set(mesh.material,[]);
    batches.get(mesh.material).push(geometry);
    root.remove(mesh);
  }
  for(const [material,parts] of batches){
    const geometry=mergeGeometries(parts,false);
    parts.forEach(part=>part.dispose());
    resources.add(geometry);
    root.add(new THREE.Mesh(geometry,material));
  }

  // Only merged geometry is uploaded; discard the intermediate furniture buffers.
  for(const geometry of new Set(staticParts.map(mesh=>mesh.geometry))){
    resources.delete(geometry);geometry.dispose();
  }

  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
  const environment=pmrem.fromScene(room,.04);resources.add(environment);scene.environment=environment.texture;scene.environmentIntensity=.42;room.dispose();pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xd6e7ee,0x534034,1.65));
  const key=new THREE.PointLight(0xffd6a6,72,16,2);key.position.set(0,4.2,-1.2);scene.add(key);
  const fill=new THREE.PointLight(0x83dce7,34,13,2);fill.position.set(-5,4,3);scene.add(fill);
  return { dark:mats.dark, materials:mats };
}
