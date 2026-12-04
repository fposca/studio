import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { nearestTrack, TRACK_WIDTH } from './track.js';

function detailBatch(root, box, cylinder) {
  const groups = new Map(), dummy = new THREE.Object3D(), up = new THREE.Vector3(0,1,0);
  function add(g,m,position,scale,quaternion) {
    const key=g.uuid+'/'+m.uuid;if(!groups.has(key))groups.set(key,{g,m,transforms:[]});
    dummy.position.copy(position);dummy.scale.copy(scale);dummy.quaternion.copy(quaternion);dummy.updateMatrix();groups.get(key).transforms.push(dummy.matrix.clone());
  }
  const identity=new THREE.Quaternion();
  return {
    box(m,x,y,z,w,h,d){add(box,m,new THREE.Vector3(x,y,z),new THREE.Vector3(w,h,d),identity);},
    beam(m,a,b,r){const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),delta=to.clone().sub(from);
      add(cylinder,m,from.add(to).multiplyScalar(.5),new THREE.Vector3(r,delta.length(),r),new THREE.Quaternion().setFromUnitVectors(up,delta.normalize()));},
    flush(){for(const {g,m,transforms} of groups.values()){
      const mesh=new THREE.InstancedMesh(g,m,transforms.length);mesh.name='Puerto / estructura y detalles agrupados';mesh.castShadow=true;mesh.receiveShadow=true;
      transforms.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);
    }groups.clear();},
  };
}

function deckHeight(x) { const t=THREE.MathUtils.clamp((108-Math.abs(x))/21,0,1);return .1+3.1*t*t*(3-2*t); }

export function buildHarborBridge({root,geo,mat,maps,boxGeo,cylinderGeo}) {
  const group=new THREE.Group();group.name='Puente de la Mujer / mástil esculpido y pasarela';group.position.set(0,0,-86);root.add(group);
  const steel=mat(new THREE.MeshStandardMaterial({color:0xe9eee9,map:maps.metal,bumpMap:maps.metal,bumpScale:.013,roughness:.32,metalness:.52}));
  const cable=mat(new THREE.MeshStandardMaterial({color:0xb6c6ca,roughness:.4,metalness:.8}));
  const trim=mat(new THREE.MeshStandardMaterial({color:0x46606b,roughness:.52,metalness:.6}));
  const walkway=mat(new THREE.MeshStandardMaterial({color:0x9b9f98,map:maps.stone,bumpMap:maps.stone,bumpScale:.018,roughness:.76}));
  const concrete=mat(new THREE.MeshStandardMaterial({color:0xb3bdb4,map:maps.stone,bumpMap:maps.stone,bumpScale:.04,roughness:.87}));
  const batch=detailBatch(group,boxGeo,cylinderGeo);
  const positions=[],uv=[],indices=[],segments=108;
  for(let i=0;i<=segments;i++){
    const x=-108+i*2,y=deckHeight(x),half=3.35+Math.exp(-(((x+43)/13)**2))*1.8;
    const section=[[-half,y-.1],[-half+.18,y+.12],[half-.18,y+.12],[half,y-.1],[half-.35,y-.55],[-half+.35,y-.55]];
    section.forEach(([z,yy],j)=>{positions.push(x,yy,z);uv.push(i/10,j/6);});
    if(i<segments)for(let j=0;j<6;j++){const a=i*6+j,b=i*6+(j+1)%6;indices.push(a,b,a+6,b,b+6,a+6);}
  }
  const deck=new THREE.BufferGeometry();deck.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));deck.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));deck.setIndex(indices);deck.computeVertexNormals();
  const deckMesh=new THREE.Mesh(geo(deck),steel);deckMesh.name='Tablero curvo / accesos inclinados';deckMesh.castShadow=true;deckMesh.receiveShadow=true;group.add(deckMesh);
  const top=[],topUv=[],topIndex=[];
  for(let i=0;i<=108;i++){const x=-108+i*2;top.push(x,deckHeight(x)+.145,-2.9,x,deckHeight(x)+.145,2.9);topUv.push(i/3,0,i/3,1);if(i<108){const a=i*2;topIndex.push(a,a+1,a+2,a+1,a+3,a+2);}}
  const topGeo=new THREE.BufferGeometry();topGeo.setAttribute('position',new THREE.Float32BufferAttribute(top,3));topGeo.setAttribute('uv',new THREE.Float32BufferAttribute(topUv,2));topGeo.setIndex(topIndex);topGeo.computeVertexNormals();
  group.add(new THREE.Mesh(geo(topGeo),walkway));
  const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-52,3.3,0),new THREE.Vector3(-43,6.4,0),new THREE.Vector3(-35,16,0),new THREE.Vector3(-18,35,0),new THREE.Vector3(3,53,0),new THREE.Vector3(25,68,0)]);
  const mastPositions=[],mastUv=[],mastIndices=[],rings=64,sides=20;
  for(let i=0;i<=rings;i++){
    const t=i/rings,p=curve.getPoint(t),tangent=curve.getTangent(t).normalize(),cross=new THREE.Vector3(-tangent.y,tangent.x,0);
    const width=.13+3.4*Math.pow(1-t,.82),depth=.09+1.55*Math.pow(1-t,.68);
    for(let j=0;j<=sides;j++){const a=j/sides*Math.PI*2,v=p.clone().addScaledVector(cross,Math.cos(a)*width);v.z+=Math.sin(a)*depth;
      mastPositions.push(v.x,v.y,v.z);mastUv.push(j/sides,t*8);
      if(i<rings&&j<sides){const k=i*(sides+1)+j;mastIndices.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1);}
    }
  }
  const mastGeo=new THREE.BufferGeometry();mastGeo.setAttribute('position',new THREE.Float32BufferAttribute(mastPositions,3));mastGeo.setAttribute('uv',new THREE.Float32BufferAttribute(mastUv,2));mastGeo.setIndex(mastIndices);mastGeo.computeVertexNormals();
  const mast=new THREE.Mesh(geo(mastGeo),steel);mast.name='Mástil inclinado / acero blanco afinado';mast.castShadow=true;group.add(mast);
  for(let i=0;i<19;i++){
    const p=curve.getPoint(.3+i/18*.68),x=-18+i*6.3;
    for(const side of [-1,1])batch.beam(cable,[p.x,p.y,side*.45],[x,deckHeight(x)+.35,side*1.1],.046);
  }
  for(let x=-106;x<=106;x+=2.65)for(const side of [-1,1]){
    const y=deckHeight(x),next=Math.min(108,x+2.65);
    batch.beam(steel,[x,y+.18,side*3.17],[x,y+1.23,side*3.17],.042);
    batch.beam(steel,[x,y+1.23,side*3.17],[next,deckHeight(next)+1.23,side*3.17],.064);
    for(const yy of [.46,.73,.98])batch.beam(cable,[x,y+yy,side*3.17],[next,deckHeight(next)+yy,side*3.17],.013);
  }
  for(let x=-100;x<105;x+=8)batch.box(trim,x,deckHeight(x)+.16,0,.045,.015,5.75);
  const pivot=new THREE.Mesh(geo(new THREE.CylinderGeometry(5.8,4.4,3.6,32)),concrete);pivot.position.set(-43,1.05,0);pivot.name='Apoyo central giratorio';group.add(pivot);
  const collar=new THREE.Mesh(geo(new THREE.CylinderGeometry(6,6,.28,32)),trim);collar.position.set(-43,2.9,0);group.add(collar);
  for(const x of [-89,90])batch.box(concrete,x,.75,0,3.5,2.8,6);
  batch.flush();
  return group;
}

function metricBox(w,h,d,tile=4) {
  const g=new THREE.BoxGeometry(w,h,d),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    uv.setXY(i,Math.abs(n.getX(i))>.5?z/tile:x/tile,Math.abs(n.getY(i))>.5?z/tile:y/tile);
  }return g;
}

function archShape(inset=0) {
  const s=new THREE.Shape(),r=1.16-inset,bottom=-1.6+inset,shoulder=.5;
  s.moveTo(-r,bottom);s.lineTo(r,bottom);s.lineTo(r,shoulder);s.absarc(0,shoulder,r,0,Math.PI,false);s.lineTo(-r,bottom);return s;
}

export function buildHarborArchitecture({root,geo,mat,canvas,maps,rand,boxGeo,cylinderGeo}) {
  // Keep fine facade details in local batches; distant silhouettes retain
  // their textured bodies without submitting every railing and window arch.
  const localBatches=new Map(), details=[], dummy=new THREE.Object3D();
  let detailRadius=240;
  function inst(g,m,x,y,z,sx,sy,sz,angle=0){
    const cx=Math.floor(x/96),cz=Math.floor(z/96),key=g.uuid+'/'+m.uuid+'/'+cx+'/'+cz;
    if(!localBatches.has(key))localBatches.set(key,{g,m,matrices:[],cx:(cx+.5)*96,cz:(cz+.5)*96});
    dummy.position.set(x,y,z);dummy.rotation.set(0,angle,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
    localBatches.get(key).matrices.push(dummy.matrix.clone());
  }
  const brick=mat(new THREE.MeshStandardMaterial({map:maps.brick,bumpMap:maps.brick,bumpScale:.08,roughness:.87}));
  const sandstone=mat(new THREE.MeshStandardMaterial({color:0xc6b69b,map:maps.stone,bumpMap:maps.stone,bumpScale:.028,roughness:.82}));
  const trim=mat(new THREE.MeshStandardMaterial({color:0xa3b4b9,metalness:.62,roughness:.39}));
  const dark=mat(new THREE.MeshStandardMaterial({color:0x26393e,roughness:.55,metalness:.6}));
  const roof=mat(new THREE.MeshStandardMaterial({color:0x394b4e,map:maps.metal,metalness:.5,roughness:.6,side:THREE.DoubleSide}));
  const recess=mat(new THREE.MeshStandardMaterial({color:0x142c35,metalness:.3,roughness:.28,side:THREE.DoubleSide}));
  const windowMap=canvas(256,512,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,w,h);gradient.addColorStop(0,'#a4c8ce');gradient.addColorStop(.32,'#68939c');gradient.addColorStop(.52,'#2b4a52');gradient.addColorStop(.57,'#7c9698');gradient.addColorStop(1,'#263d45');c.fillStyle=gradient;c.fillRect(0,0,w,h);
    c.fillStyle='#d0c2a544';c.fillRect(25,30,68,h-40);c.fillStyle='#cce5e522';c.beginPath();c.moveTo(0,0);c.lineTo(155,0);c.lineTo(60,h);c.lineTo(0,h);c.fill();
  });
  const glass=mat(new THREE.MeshStandardMaterial({map:windowMap,color:0xa9cbd0,roughness:.24,metalness:.5,side:THREE.DoubleSide}));
  const litGlass=mat(new THREE.MeshStandardMaterial({map:windowMap,color:0xf1d6ac,emissive:0x9f703e,emissiveIntensity:.5,roughness:.3,metalness:.24,side:THREE.DoubleSide}));
  const outer=archShape(),hole=archShape(.19);outer.holes.push(new THREE.Path(hole.getPoints(24)));
  const frameGeo=geo(new THREE.ExtrudeGeometry(outer,{depth:.32,bevelEnabled:false,curveSegments:6,steps:1}));
  const paneGeo=geo(new THREE.ShapeGeometry(archShape(.18),8));
  const shadeGeo=geo(new THREE.ShapeGeometry(archShape(),8));
  const batch=detailBatch(root,boxGeo,cylinderGeo);
  const solids=[];
  function block(m,x,y,z,w,h,d,name,tile=4){const mesh=new THREE.Mesh(geo(metricBox(w,h,d,tile)),m);mesh.position.set(x,y,z);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);solids.push(mesh);return mesh;}
  const signs=['PASEO DEL PUERTO','DIQUE 03','ALMACÉN DEL MUELLE','PUERTO MADERO'];
  for(const side of [-1,1])for(let row=0;row<10;row++){
    const z=-178+row*38,x=side*(187+(row%3)*5),w=27+(row%3)*2,d=31,h=17+(row%3)*3.4,front=x-side*w/2;
    if(nearestTrack(x,z).distance<TRACK_WIDTH/2+w/2+5)continue;
    block(brick,x,h/2-1.8,z,w,h,d,'Depósito histórico / ladrillo con relieve',3.8);
    for(const yy of [.3,4.3,h-2.6,h-1.6]){
      batch.box(sandstone,x,yy,z,w+1,.26,d+.8);
    }
    // Ground-floor stone piers, recessed entries and awnings face the racing road.
    for(let col=-3;col<=3;col++){
      const zz=z+col*4.35;
      inst(boxGeo,recess,front-side*.04,1.25,zz,.2,3.5,3.4);
      inst(boxGeo,sandstone,front-side*.35,1.25,zz+1.83,.48,3.6,.38);
      inst(boxGeo,glass,front-side*.17,1.5,zz,.15,2.8,2.65);
      inst(boxGeo,dark,front-side*1.25,3.15,zz,2.7,.18,3.7);
      inst(boxGeo,trim,front-side*2.5,3.04,zz,.16,.38,3.7);
    }
    const floors=Math.floor((h-5)/3.8);
    for(let floor=0;floor<floors;floor++)for(let col=-3;col<=3;col++){
      const y=6.1+floor*3.65,zz=z+col*4.3,angle=-side*Math.PI/2;
      inst(shadeGeo,recess,front-side*.06,y,zz,1.1,1.04,1,angle);
      inst(paneGeo,(row+floor+col)%4===0?litGlass:glass,front-side*.1,y,zz,.88,.92,1,angle);
      inst(frameGeo,sandstone,front-side*.22,y,zz,1,1,1,angle);
      inst(boxGeo,dark,front-side*.13,y-.15,zz,.13,2.75,.08);
      inst(boxGeo,dark,front-side*.14,y-.25,zz,.14,.08,1.8);
      inst(boxGeo,sandstone,front-side*.4,y-1.58,zz,.65,.21,2.6);
      if(floor===0&&col%2===0){
        inst(boxGeo,sandstone,front-side*1.1,y-1.6,zz,2.1,.21,3.3);
        inst(boxGeo,dark,front-side*2,y-.65,zz,.09,.09,3.1);
        for(let k=-3;k<=3;k++)inst(boxGeo,dark,front-side*2,y-1.1,zz+k*.48,.07,1,.055);
      }
    }
    // Real masonry joints continue on both end walls, with deep rectangular openings.
    for(const end of [-1,1])for(let floor=0;floor<floors;floor++)for(let col=-2;col<=2;col++){
      const xx=x+col*4.5,yy=6+floor*3.65,zz=z+end*(d/2+.05);
      inst(boxGeo,dark,xx,yy,zz,2.3,2.8,.15);inst(boxGeo,glass,xx,yy,zz+end*.08,1.9,2.4,.08);
      inst(boxGeo,sandstone,xx,yy-1.5,zz+end*.24,2.6,.22,.5);
    }
    // Gabled sheet-metal roof, raised ridge, coping and chimneys.
    const roofPoints=[-w/2-1,h-1.3,-d/2-1,w/2+1,h-1.3,-d/2-1,0,h+2,-d/2-1,-w/2-1,h-1.3,d/2+1,w/2+1,h-1.3,d/2+1,0,h+2,d/2+1];
    const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(roofPoints,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,1,0,3,1,3,.5,4],2));rg.setIndex([0,3,2,2,3,5,2,5,1,1,5,4,0,2,1,3,4,5]);rg.computeVertexNormals();
    const rm=new THREE.Mesh(geo(rg),roof);rm.position.set(x,0,z);rm.castShadow=true;root.add(rm);
    batch.beam(trim,[x,h+2.08,z-d/2-1],[x,h+2.08,z+d/2+1],.15);
    for(let k=-7;k<=7;k++)for(const direction of [-1,1])batch.beam(trim,[x,h+2.05,z+k*2.2],[x+direction*(w/2+1),h-1.25,z+k*2.2],.035);
    for(const offset of [-8,8])block(brick,x+4,h+.1,z+offset,1.7,4,1.7,'Chimenea de ladrillo',3.8);
    const signMap=canvas(1024,128,(c,ww,hh)=>{c.fillStyle='#183036';c.fillRect(0,0,ww,hh);c.strokeStyle='#bcb395';c.lineWidth=5;c.strokeRect(10,10,ww-20,hh-20);c.font='bold 45px Arial';c.fillStyle='#e8dcc3';c.textAlign='center';c.fillText(signs[row%4],ww/2,80);});
    const sign=new THREE.Mesh(geo(new THREE.PlaneGeometry(d*.78,2.15)),mat(new THREE.MeshStandardMaterial({map:signMap,roughness:.64})));
    sign.position.set(front-side*.65,4.3,z);sign.rotation.y=-side*Math.PI/2;root.add(sign);
  }
  const towerMaps=[0,1,2].map(style=>canvas(512,512,(c,w,h)=>{
    c.fillStyle=['#7d9ca5','#98a9af','#536e82'][style];c.fillRect(0,0,w,h);
    for(let row=0;row<8;row++)for(let col=0;col<8;col++){
      const x=col*64,y=row*64,v=rand();const g=c.createLinearGradient(x,y,x+58,y+61);
      g.addColorStop(0,v>.17?'#a5c7ce':'#344a55');g.addColorStop(.42,v>.17?'#739eae':'#59615d');g.addColorStop(.47,'#567786');g.addColorStop(1,'#36576b');
      c.fillStyle=g;c.fillRect(x+3,y+3,58,58);c.fillStyle='#d9e4df60';c.fillRect(x+3,y+3,1,58);c.fillRect(x+3,y+3,58,1);
      if(v>.7){c.fillStyle='#d9d5c04a';c.fillRect(x+7,y+7,15+v*16,50);}
    }
  }));
  const towerMats=towerMaps.map((map,i)=>mat(new THREE.MeshStandardMaterial({map,color:[0xc3e0e5,0xe7e4da,0x95bacd][i],metalness:.48,roughness:.29})));
  const pale=mat(new THREE.MeshStandardMaterial({color:0xc9ccc4,map:maps.stone,roughness:.73}));
  for(let i=0;i<30;i++){
    const side=i%2?1:-1,x=side*(251+(i%4)*24),z=-275+Math.floor(i/2)*40,h=54+(i*37%71),w=20+(i%4)*3.5,d=w*.8;
    const material=towerMats[i%3];
    block(pale,x,4,z,w+8,11,d+8,'Basamento de torre',5);
    for(const direction of [-1,1]){
      inst(boxGeo,glass,x+direction*(w/2+4.08),3.4,z,.1,5.2,d+5);
      inst(boxGeo,dark,x,7,z+direction*(d/2+4.12),w+8,.3,.18);
    }
    block(material,x,h/2+5,z,w,h,d,'Torre / vidrio y paneles de fachada',17);
    const floors=Math.floor(h/3.6);
    for(let f=1;f<=floors;f++){
      const y=5+f*3.6;
      for(const face of [-1,1]){
        inst(boxGeo,i%3===0?pale:trim,x,y,z+face*(d/2+.11),w+.3,.14,.3);
        inst(boxGeo,trim,x+face*(w/2+.1),y,z,.22,.13,d);
        if(i%3===0&&f%2===0){
          inst(boxGeo,pale,x+face*(w/2+1.2),y,z,2.5,.2,d*.78);
          inst(boxGeo,dark,x+face*(w/2+2.36),y+.8,z,.09,.08,d*.78);
          for(let j=-2;j<=2;j++)inst(boxGeo,trim,x+face*(w/2+2.36),y+.4,z+j*d*.15,.07,.8,.08);
        }
      }
    }
    for(const a of [-1,1])for(const b of [-1,1])inst(boxGeo,pale,x+a*(w/2+.12),h/2+5,z+b*(d/2+.12),.48,h,.48);
    if(i%3===1){
      block(material,x,h+9,z,w*.7,8,d*.72,'Remate escalonado de vidrio',17);
      inst(boxGeo,trim,x,h+13.2,z,w*.73,.4,d*.76);
      inst(cylinderGeo,dark,x,h+18,z,.11,10,.11);
    }else{
      inst(boxGeo,pale,x,h+5.2,z,w+1.5,.6,d+1.4);
      inst(boxGeo,dark,x,h+7.1,z,6,3,5);
      for(let k=0;k<4;k++)inst(boxGeo,trim,x-2+k*1.3,h+8.7,z,1,.25,4.7);
    }
  }
  batch.flush();
  const bodyBatches=new Map();
  for(const body of solids){
    const key=body.material.uuid+'/'+Math.floor(body.position.x/110)+'/'+Math.floor(body.position.z/110);
    if(!bodyBatches.has(key))bodyBatches.set(key,[]);bodyBatches.get(key).push(body);
  }
  for(const bodies of bodyBatches.values()){
    if(bodies.length<2)continue;
    const parts=bodies.map(body=>{body.updateMatrix();return body.geometry.clone().applyMatrix4(body.matrix);});
    const combined=new THREE.Mesh(geo(mergeGeometries(parts)),bodies[0].material);
    combined.name='Puerto / edificios de un sector';combined.castShadow=combined.receiveShadow=true;root.add(combined);
    bodies.forEach(body=>body.removeFromParent());parts.forEach(g=>g.dispose());
  }
  bodyBatches.clear();
  for(const {g,m,matrices,cx,cz} of localBatches.values()){
    const mesh=new THREE.InstancedMesh(g,m,matrices.length);
    mesh.name='Puerto / detalle de fachada por distancia';mesh.userData.sceneryManaged=true;
    mesh.receiveShadow=true;
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);
    details.push({mesh,cx,cz});
  }
  localBatches.clear();
  return { solids,
    setQuality(tier){detailRadius=({low:145,medium:190,high:240,ultra:300})[tier]||240;},
    update(position){if(!position)return;for(const {mesh,cx,cz} of details){
      mesh.visible=(position.x-cx)**2+(position.z-cz)**2<(detailRadius+68)**2;
    }},
  };
}
