import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const smooth = (a, b, x) => { const t = clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };

function tint(g, value) {
  const p=g.attributes.position, colors=[], c=new THREE.Color();
  for(let i=0;i<p.count;i++) { c.set(typeof value==='function'?value(p.getX(i),p.getY(i),p.getZ(i)):value); colors.push(c.r,c.g,c.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3)); return g;
}
function merge(parts) {
  const flat=parts.map(g=>g.index?g.toNonIndexed():g), result=mergeGeometries(flat);
  new Set([...parts,...flat]).forEach(g=>g.dispose()); return result;
}
function sphere(position,scale,color,segments=16) {
  const g=new THREE.SphereGeometry(1,segments,Math.max(6,Math.floor(segments*.75)));g.scale(...scale);g.translate(...position);return tint(g,color);
}
function tube(points,radius,color,segments=20,taper=false) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),g=new THREE.TubeGeometry(curve,segments,radius,6,false);
  if(taper){
    const p=g.attributes.position;
    for(let i=0;i<=segments;i++){const t=i/segments,c=curve.getPointAt(t),scale=Math.max(.025,1-t*t);for(let j=0;j<=6;j++){const n=i*7+j;p.setXYZ(n,c.x+(p.getX(n)-c.x)*scale,c.y+(p.getY(n)-c.y)*scale,c.z+(p.getZ(n)-c.z)*scale);}}
    g.computeVertexNormals();
  }
  return tint(g,color);
}
function loft(profile,rings=42,sides=28) {
  const points=[],uv=[],indices=[];
  for(let i=0;i<=rings;i++) {
    const t=i/rings*(profile.length-1),k=Math.min(profile.length-2,Math.floor(t)),f=t-k;
    const [z,cy,rx,ry]=[0,1,2,3].map(axis=>{
      const a=profile[Math.max(0,k-1)][axis],b=profile[k][axis],c=profile[k+1][axis],d=profile[Math.min(profile.length-1,k+2)][axis];
      return .5*(2*b+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f*f*f);
    });
    for(let j=0;j<=sides;j++) {
      const a=j/sides*TAU;points.push(Math.sin(a)*Math.max(.003,rx),cy+Math.cos(a)*Math.max(.003,ry),z);uv.push(j/sides,i/rings);
      if(i<rings&&j<sides){const p=i*(sides+1)+j,q=p+sides+1;indices.push(p,q,p+1,p+1,q,q+1);}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  const n=g.attributes.normal,v=new THREE.Vector3();
  for(let i=0;i<=rings;i++){const a=i*(sides+1),b=a+sides;v.fromBufferAttribute(n,a).add(new THREE.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);}
  return g;
}

// Small shared texture pairs, generated once. Normal maps preserve scales and
// leaf veins at close range without adding geometry to every creature.
function tissueMaps(kind,textures) {
  const w=256,h=256,heights=new Float32Array(w*h),color=new Uint8Array(w*h*4),normal=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h;let relief,shade;
    if(kind==='scale') {
      const row=Math.floor(v*26),a=((u*20+(row%2)*.5)%1)-.5,b=(v*26)%1;
      const curve=Math.sqrt(Math.max(0,1-a*a*3.5))*.7;
      const delta=(b-curve)*30,edge=Math.exp(-delta*delta);
      relief=.54+Math.sin(b*Math.PI)*.15-edge*.32;
      shade=.76+relief*.21-edge*.16;
    } else {
      const vein=Math.exp(-Math.abs(u-.5)*100),branch=Math.pow(Math.max(0,Math.cos((v*12-Math.abs(u-.5)*4)*TAU)),20);
      relief=.48+vein*.3+branch*.1+Math.sin(u*57+Math.sin(v*41))*Math.sin(v*83)*.045;
      shade=.7+relief*.28+vein*.12;
    }
    const grain=(Math.sin(x*127.1+y*311.7)*43758.5453)%1;
    heights[y*w+x]=relief;const c=Math.round(clamp(shade+grain*.025,0,1)*255);color.set([c,c,c,255],(y*w+x)*4);
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const at=(a,b)=>heights[((b+h)%h)*w+(a+w)%w];
    const n=new THREE.Vector3((at(x-1,y)-at(x+1,y))*1.5,(at(x,y-1)-at(x,y+1))*1.5,1).normalize();
    normal.set([Math.round((n.x*.5+.5)*255),Math.round((n.y*.5+.5)*255),Math.round((n.z*.5+.5)*255),255],(y*w+x)*4);
  }
  const make=(data,srgb)=>{const t=new THREE.DataTexture(data,w,h);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;textures.add(t);return t;};
  return {map:make(color,true),normalMap:make(normal,false)};
}

// Curved fin membrane with radial rays encoded in its color and silhouette.
function membrane(outline,origin=[0,0,0]) {
  const curve=new THREE.CatmullRomCurve3(outline.map(p=>new THREE.Vector3(...p))),p=[],uv=[],colors=[],index=[],c=new THREE.Color();
  const slices=32,rings=8;
  for(let i=0;i<=slices;i++)for(let j=0;j<=rings;j++){
    const t=i/slices,r=j/rings,edge=curve.getPoint(t),bulge=Math.sin(r*Math.PI)*Math.sin(t*Math.PI)*.055;
    p.push(origin[0]+(edge.x-origin[0])*r+bulge,origin[1]+(edge.y-origin[1])*r,origin[2]+(edge.z-origin[2])*r);
    uv.push(t,r);const ray=Math.pow(Math.max(0,Math.cos(t*TAU*15)),18);
    c.set(0x365c69).lerp(new THREE.Color(0xb0a37c),smooth(.65,1,r)*.7).multiplyScalar(.78+ray*.3);colors.push(c.r,c.g,c.b);
    if(i<slices&&j<rings){const a=i*(rings+1)+j,b=a+rings+1;index.push(a,b,a+1,a+1,b,b+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(index);g.computeVertexNormals();return g;
}

function leaf(length,width,bend) {
  const p=[],uv=[],index=[],colors=[],c=new THREE.Color();
  for(let i=0;i<=18;i++)for(let j=0;j<=8;j++){
    const t=i/18,s=j/8*2-1;const x=Math.sin(Math.PI*t)**.8*width*s;
    p.push(x,Math.sin(t*Math.PI)*bend+Math.abs(s)*.09*Math.sin(t*Math.PI),t*length);uv.push(j/8,t);
    c.set(0x2d6952).lerp(new THREE.Color(0x9bb568),Math.abs(s)*.4+t*.2);colors.push(c.r,c.g,c.b);
    if(i<18&&j<8){const a=i*9+j;index.push(a,a+9,a+1,a+1,a+9,a+10);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(index);g.computeVertexNormals();return g;
}

function trapShell(upper,inner=false) {
  const p=[],uv=[],indices=[],colors=[],c=new THREE.Color();
  for(let i=0;i<=10;i++)for(let j=0;j<=40;j++){
    const r=i/10,a=j/40*TAU,edge=1+Math.sin(a*14)*.028;
    p.push(Math.cos(a)*r*.9*edge,(upper?1:-1)*(1-r*r)*.34+(inner?(upper?-.035:.035):0),Math.sin(a)*r*.85*edge+.65);
    uv.push(.5+Math.cos(a)*r*.5,.5+Math.sin(a)*r*.5);
    c.set(inner?0x6b2441:0x285f4c).lerp(new THREE.Color(inner?0xcd667b:0x8dbe7d),smooth(.35,1,r));colors.push(c.r,c.g,c.b);
    if(i<10&&j<40){const a=i*41+j,b=a+41;indices.push(a,b,a+1,a+1,b,b+1);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}

export function createUnderwaterCreatureModels({geo,mat,textures}) {
  const scales=tissueMaps('scale',textures),veins=tissueMaps('leaf',textures);
  const skin=mat(new THREE.MeshStandardMaterial({...scales,vertexColors:true,metalness:.18,roughness:.46,normalScale:new THREE.Vector2(.55,.55)}));
  const fins=mat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.15,side:THREE.DoubleSide}));
  const flesh=mat(new THREE.MeshStandardMaterial({...veins,vertexColors:true,roughness:.42,side:THREE.DoubleSide,normalScale:new THREE.Vector2(.4,.4)}));
  const foliage=mat(new THREE.MeshStandardMaterial({...veins,vertexColors:true,roughness:.6,side:THREE.DoubleSide,normalScale:new THREE.Vector2(.6,.6)}));
  const detail=mat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42}));
  const eyes=mat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.16,metalness:.2}));
  const add=(parent,g,m,name)=>{const mesh=new THREE.Mesh(geo(g),m);mesh.name=name;mesh.receiveShadow=true;parent.add(mesh);return mesh;};

  const fish=new THREE.Group();fish.name='Pez abisal / escamas y mandibula articulada';
  const fishColor=(x,y,z)=>new THREE.Color(0x326b78).lerp(new THREE.Color(0xbecbb5),smooth(.1,-.65,y)*.88).lerp(new THREE.Color(0x153443),smooth(.15,.9,y)*.8);
  add(fish,tint(loft([[-2.05,0,.025,.04],[-1.7,0,.18,.24],[-1.05,.02,.5,.6],[-.15,.06,.76,.84],[.7,.08,.69,.65],[1.25,.17,.5,.36],[1.75,.23,.35,.13],[1.94,.24,.01,.02]]),fishColor),skin,'Cuerpo / escamas');
  add(fish,sphere([0,-.16,1.22],[.46,.34,.56],0x231729),flesh,'Cavidad bucal');
  const jaw=new THREE.Group();jaw.name='Mandibula';jaw.position.set(0,-.3,.65);fish.add(jaw);
  add(jaw,tint(loft([[0,0,.3,.08],[.35,-.04,.48,.13],[.8,-.04,.4,.12],[1.18,.02,.12,.06],[1.23,.025,.004,.005]],24,20),()=>0x98b4a5),skin,'Mandibula inferior');
  add(jaw,sphere([0,.02,.6],[.4,.04,.46],0x9d5366),flesh,'Paladar inferior');
  const upperTeeth=[],lowerTeeth=[];
  for(let i=0;i<13;i++){
    const a=-Math.PI/2+i/12*Math.PI,x=Math.sin(a)*.43,z=Math.cos(a)*.48;
    const tooth=new THREE.ConeGeometry(.055,.2+(i%3)*.05,7);tooth.rotateX(Math.PI+.18);tooth.translate(x,-.06,1.18+z);upperTeeth.push(tint(tooth,0xf4e9bd));
    const lower=new THREE.ConeGeometry(.047,.19+(i%2)*.05,7);lower.rotateX(-.2);lower.translate(x*.9,.12,.5+z);lowerTeeth.push(tint(lower,0xdfd9b3));
  }
  add(fish,merge(upperTeeth),detail,'Dientes superiores');add(jaw,merge(lowerTeeth),detail,'Dientes inferiores');
  const marks=[],eyeParts=[];
  for(const s of [-1,1]){
    for(let i=0;i<3;i++)marks.push(tube([[s*.54,.43,.52-i*.12],[s*(.7+i*.02),.12,.4-i*.12],[s*.64,-.3,.27-i*.12]],.021,0x142f3c,14));
    marks.push(tube([[s*.25,.05,-1.6],[s*.62,.12,-.65],[s*.755,.16,-.1],[s*.66,.22,.55]],.013,0x90b5b0));
    eyeParts.push(sphere([s*.55,.3,1],[.17,.18,.2],0x17333c),sphere([s*.67,.32,1.04],[.06,.115,.12],0xe1ab57),sphere([s*.715,.32,1.055],[.027,.079,.073],0x07151b),sphere([s*.74,.36,1.09],[.012,.027,.024],0xf4f9e5));
  }
  add(fish,merge(marks),detail,'Branquias y linea lateral');add(fish,merge(eyeParts),eyes,'Ojos / iris y reflejos');
  add(fish,membrane([[0,.54,-1.25],[0,.96,-.9],[0,1.55,-.45],[0,1.28,-.17],[0,.78,.4]],[0,.6,-.2]),fins,'Aleta dorsal');
  const tail=new THREE.Group();tail.name='Cola';tail.position.z=-1.9;fish.add(tail);
  add(tail,membrane([[0,.12,0],[0,.73,-.55],[0,1.12,-1.25],[0,.25,-.92],[0,0,-.65],[0,-.3,-.94],[0,-1.06,-1.25],[0,-.67,-.55],[0,-.12,0]],[0,0,-.15]),fins,'Aleta caudal');
  for(const s of [-1,1]){const fin=new THREE.Group();fin.name=s<0?'Aleta izquierda':'Aleta derecha';fin.position.set(s*.58,-.18,.05);add(fin,membrane([[0,0,0],[s*.65,-.16,-.25],[s*1.15,-.32,-.85],[s*.35,-.23,-.65],[0,0,-.3]]),fins,'Membrana pectoral');fish.add(fin);}

  const plant=new THREE.Group();plant.name='Planta abisal / trampa dentada';
  const stalkParts=[tube([[0,0,0],[-.18,.7,.04],[.24,1.6,-.12],[.45,2.55,0]],.17,0x437b58,28)];
  for(let i=0;i<6;i++){const a=i/6*TAU;stalkParts.push(tube([[0,.3,0],[Math.cos(a)*.48,.12,Math.sin(a)*.48],[Math.cos(a)*1.05,-.04,Math.sin(a)*1.05]],.085,0x345849,14));}
  add(plant,merge(stalkParts),foliage,'Tallo y raices');
  const leaves=new THREE.Group();leaves.name='Hojas';plant.add(leaves);
  for(let i=0;i<6;i++){const g=leaf(1.2+(i%2)*.55,.32,.27);g.rotateX(-.2+(i%3)*.12);g.rotateY(i*2.4);g.translate(i%2?.18:0,.35+(i%3)*.5,0);add(leaves,g,foliage,'Hoja con nervaduras').userData.stemHeight=.35+(i%3)*.5;}
  const head=new THREE.Group();head.name='Cabeza';head.position.set(.45,2.55,0);plant.add(head);
  const upper=new THREE.Group();upper.name='Trampa superior';upper.position.set(0,.08,-.65);head.add(upper);
  const lower=new THREE.Group();lower.position.set(0,-.12,-.65);head.add(lower);
  for(const [group,top] of [[upper,true],[lower,false]]){
    add(group,trapShell(top),foliage,'Valva exterior');add(group,trapShell(top,true),flesh,'Interior carnoso');
    const rim=[],barbs=[];
    for(let i=0;i<18;i++){
      const a=i/18*TAU,x=Math.cos(a)*.86,z=Math.sin(a)*.82+.65,sign=top?-1:1;
      barbs.push(tube([[x,0,z],[x*1.05,sign*.19,z+(z-.65)*.05],[x*.86,sign*.38,z-(z-.65)*.14]],.035,0xe8d5a2,6,true));
      rim.push(sphere([x,0,z],[.06,.055,.065],0xa3c78c,8));
    }
    add(group,merge([...rim,...barbs]),detail,'Borde / espinas curvadas');
  }
  const tendrils=[];
  for(let i=0;i<5;i++){const a=i/5*TAU;tendrils.push(tube([[Math.cos(a)*.5,-.35,Math.sin(a)*.5],[Math.cos(a)*1.02,-.5,Math.sin(a)*1.02],[Math.cos(a)*1.25,-.14,Math.sin(a)*1.25]],.035,0x93b78e,16));}
  add(head,merge(tendrils),foliage,'Filamentos sensoriales');

  return {
    fish(){
      const root=fish.clone(true),tail=root.getObjectByName('Cola'),jaw=root.getObjectByName('Mandibula'),left=root.getObjectByName('Aleta izquierda'),right=root.getObjectByName('Aleta derecha');
      return {root,tail,jaw,animate(time,attack){tail.rotation.y=Math.sin(time*(attack?17:9))*.34;jaw.rotation.x=attack?.32+Math.sin(time*14)*.14:.09+Math.sin(time*3)*.04;left.rotation.z=Math.sin(time*5)*.1;right.rotation.z=-left.rotation.z;root.rotation.z=Math.sin(time*3)*.055;}};
    },
    plant(){
      const root=plant.clone(true),head=root.getObjectByName('Cabeza'),upper=root.getObjectByName('Trampa superior'),leaves=root.getObjectByName('Hojas'),stalk=root.getObjectByName('Tallo y raices');
      // Only the flexible stalk needs private vertices. Teeth, leaves, skin
      // maps and the rest of the model remain shared between every plant.
      stalk.geometry=geo(stalk.geometry.clone());
      const rest=stalk.geometry.attributes.position.array.slice(),restNormals=stalk.geometry.attributes.normal.array.slice();
      stalk.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);stalk.geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
      stalk.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),9);
      let lastX=Infinity,lastZ=Infinity,lastY=Infinity;
      return {root,head,upper,stalk,animate(time,charge,reach){
        const elapsed=2.2-charge,active=charge>0&&elapsed>.55&&elapsed<1.55;
        const x=reach?.x||0,z=reach?.z||0,length=Math.hypot(x,z),stretch=Math.min(1,length/3);
        head.position.set(.45+x,2.55-stretch*.95-(active?Math.sin((elapsed-.55)*Math.PI)*.2:0),z);
        head.rotation.x=length>.3?.18:Math.sin(time*2)*.1;
        head.rotation.y=length>.05?Math.atan2(x,z):0;
        const scaleY=head.position.y/2.55;
        if(Math.abs(x-lastX)+Math.abs(z-lastZ)+Math.abs(scaleY-lastY)>1e-5){
          const positions=stalk.geometry.attributes.position,normals=stalk.geometry.attributes.normal;
          for(let i=0;i<positions.count;i++){
            const k=i*3,t=clamp(rest[k+1]/2.55,0,1),bend=t*t*(3-2*t),derivative=6*t*(1-t)/2.55;
            positions.setXYZ(i,rest[k]+x*bend,rest[k+1]*scaleY,rest[k+2]+z*bend);
            const nx=restNormals[k],ny=(restNormals[k+1]-derivative*(x*restNormals[k]+z*restNormals[k+2]))/scaleY,nz=restNormals[k+2],n=Math.hypot(nx,ny,nz)||1;
            normals.setXYZ(i,nx/n,ny/n,nz/n);
          }
          positions.needsUpdate=normals.needsUpdate=true;lastX=x;lastZ=z;lastY=scaleY;
        }
        for(const leaf of leaves.children){const height=leaf.userData.stemHeight,t=height/2.55,bend=t*t*(3-2*t);leaf.position.set(x*bend,height*(scaleY-1),z*bend);}
        const open=charge>0?(elapsed<.55?.85:elapsed<.82?.06:.42):.38;
        upper.rotation.x=-open+Math.sin(time*3)*.035;leaves.rotation.y=Math.sin(time*.9)*.06;
      }};
    },
  };
}

// A separate silhouette and skin for the great white: long fusiform body,
// countershaded belly, small black eyes, five gill slits and swept pectorals.
export function createGreatWhiteShark({geo,mat}) {
  const root=new THREE.Group();root.name='Tiburon blanco / depredador del abismo';
  const skin=mat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.08,emissive:0x629dba,emissiveIntensity:0}));
  const finMat=mat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,side:THREE.DoubleSide}));
  const details=mat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4}));
  const eyes=mat(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.13}));
  const color=(x,y,z)=>{
    const boundary=-.22+Math.sin(z*4+x*3)*.045;
    const white=1-smooth(boundary-.14,boundary+.1,y);
    const c=new THREE.Color(0x576b76).lerp(new THREE.Color(0xe3e9df),white);
    return c.multiplyScalar(.93+Math.sin(x*91+y*73+z*119)*.035);
  };
  const add=(parent,g,m,name)=>{const mesh=new THREE.Mesh(geo(g),m);mesh.name=name;mesh.receiveShadow=true;parent.add(mesh);return mesh;};
  add(root,tint(loft([[-4.5,0,.06,.09],[-3.7,0,.27,.4],[-2.5,.03,.67,.83],[-1,.02,1.11,1.14],[.7,0,1.22,1.1],[1.8,-.04,.98,.8],[2.8,-.02,.66,.38],[3.5,-.01,.3,.14],[3.78,-.02,.005,.006]],64,36),color),skin,'Lomo gris y vientre blanco');
  add(root,sphere([0,-.43,2.45],[.64,.39,.72],0x251c25),details,'Interior bucal');
  const jaw=new THREE.Group();jaw.position.set(0,-.48,1.6);root.add(jaw);
  add(jaw,tint(loft([[0,0,.48,.12],[.45,-.08,.72,.2],[1.1,-.06,.6,.15],[1.62,.03,.28,.07],[1.75,.04,.005,.004]],28,24),()=>0xd6ded2),skin,'Mandibula blanca');
  add(jaw,sphere([0,.08,.82],[.6,.045,.64],0x805664),details,'Enc?a inferior');
  const top=[],bottom=[];
  for(let row=0;row<2;row++)for(let i=0;i<15;i++){
    const a=-Math.PI/2+i/14*Math.PI,r=.66-row*.13,x=Math.sin(a)*r,z=Math.cos(a)*(.65-row*.13);
    const fang=new THREE.ConeGeometry(.095,.31+(i%3)*.035,3);fang.scale(1,1,.4);fang.rotateX(Math.PI+.15);fang.translate(x,-.4,2.35+z);top.push(tint(fang,0xf1ecda));
    const lower=new THREE.ConeGeometry(.08,.27,3);lower.scale(1,1,.4);lower.rotateX(-.12);lower.translate(x*.95,.18,.69+z);bottom.push(tint(lower,0xe8e2cd));
  }
  add(root,merge(top),details,'Doble hilera superior');add(jaw,merge(bottom),details,'Doble hilera inferior');
  const marks=[],eyeParts=[];
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){const z=.95-i*.2;marks.push(tube([[side*1.02,.58,z],[side*1.2,.12,z-.06],[side*1.05,-.5,z-.14]],.023,0x243a41,16));}
    marks.push(tube([[side*.32,-.17,3.4],[side*.62,-.28,3],[side*.85,-.37,2.4],[side*.9,-.31,1.8]],.016,0x3e4647));
    eyeParts.push(sphere([side*.83,.11,2.25],[.085,.11,.125],0x080f15),sphere([side*.89,.145,2.29],[.014,.025,.027],0xc7d8d9,8));
    marks.push(sphere([side*.36,-.075,3.35],[.08,.025,.045],0x2e4247,8));
  }
  add(root,merge(marks),details,'Cinco branquias y linea bucal');add(root,merge(eyeParts),eyes,'Ojos negros');
  const fin=(outline,origin)=>{const g=membrane(outline,origin);return tint(g,(x,y,z)=>new THREE.Color(y<-.4?0xbac9c8:0x536c79).multiplyScalar(.94+Math.sin(z*22+y*13)*.025));};
  add(root,fin([[0,.8,-1.7],[0,1.45,-1.05],[0,2.8,-.55],[0,2.63,-.17],[0,1.1,.65]],[0,.95,-.3]),finMat,'Aleta dorsal alta');
  add(root,fin([[0,.37,-3.5],[0,.9,-3.18],[0,.45,-2.7]],[0,.34,-3.1]),finMat,'Segunda dorsal');
  const pectorals=[];
  for(const side of [-1,1]){
    const group=new THREE.Group();group.position.set(side*.9,-.37,.55);root.add(group);pectorals.push(group);
    add(group,fin([[0,0,.35],[side*1.25,-.18,-.12],[side*2.55,-.63,-1.4],[side*2.7,-.75,-1.8],[side*1.2,-.32,-1.12],[0,0,-.55]],[0,0,-.15]),finMat,'Aleta pectoral');
    add(root,fin([[side*.35,-.45,-2.3],[side*1.1,-.7,-3.05],[side*.35,-.4,-2.85]],[side*.3,-.4,-2.5]),finMat,'Aleta pelvica');
  }
  const tail=new THREE.Group();tail.position.z=-4.25;root.add(tail);
  add(tail,fin([[0,.16,0],[0,1.05,-.48],[0,1.95,-1.7],[0,1.45,-1.55],[0,.2,-.82],[0,0,-.56],[0,-.22,-.83],[0,-1.42,-1.5],[0,-1.27,-1.03],[0,-.17,0]],[0,0,-.16]),finMat,'Cola asimetrica');
  return {root,skin,animate(time,attacking,flash=0){tail.rotation.y=Math.sin(time*(attacking?13:6))*.24;jaw.rotation.x=attacking?.32+Math.sin(time*15)*.07:.055+Math.sin(time*2)*.025;pectorals.forEach((p,i)=>p.rotation.z=Math.sin(time*3)*.035*(i?1:-1));skin.emissiveIntensity=flash*.55;}};
}
