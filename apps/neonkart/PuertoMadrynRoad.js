import * as THREE from 'three';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { madrynAsphaltMaterial, madrynShoreX } from './PuertoMadrynSurfaces.js';
import { harborAssembly, placeHarborProp } from './HarborStreetGeometry.js';

export function madrynBeachHeight(x,z) {
  const u=THREE.MathUtils.clamp((x-194)/(madrynShoreX(z)-194),0,1);
  return -.22-u*.1-Math.pow(Math.max(0,(u-.7)/.3),1.8)*.91;
}

export function buildMadrynRoad({root,geo,mat,maps,canvas,rand}) {
  const road=mat(madrynAsphaltMaterial(maps.asphalt));
  const stone=mat(new THREE.MeshStandardMaterial({color:0xd5d2bd,map:maps.stone,bumpMap:maps.stone,bumpScale:.025,roughness:.88}));
  const pavers=mat(new THREE.MeshStandardMaterial({map:maps.paving,bumpMap:maps.paving,bumpScale:.025,roughness:.9}));
  const white=mat(new THREE.MeshStandardMaterial({map:maps.paint,color:0xf2efdc,roughness:.86,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  const yellow=mat(new THREE.MeshStandardMaterial({map:maps.paint,color:0xf2c36b,roughness:.86,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  const steel=mat(new THREE.MeshStandardMaterial({color:0x293f46,map:maps.metal,metalness:.6,roughness:.53}));
  const pale=mat(new THREE.MeshStandardMaterial({color:0xdce4d9,metalness:.28,roughness:.59}));
  const dark=mat(new THREE.MeshStandardMaterial({color:0x15232b,roughness:.87}));
  const reflector=mat(new THREE.MeshStandardMaterial({color:0xf0cc7e,emissive:0xb88e36,emissiveIntensity:.18,roughness:.42}));
  const box=geo(new THREE.BoxGeometry(1,1,1));
  const flat=geo(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2));
  const dummy=new THREE.Object3D(),batches=new Map(),details=new THREE.Group();details.name='Detalles finos de la costanera';root.add(details);
  function inst(geometry,material,x,y,z,sx,sy,sz,heading=0,detail=false,color=null){
    const key=geometry.uuid+'/'+material.uuid+'/'+detail;
    if(!batches.has(key))batches.set(key,{geometry,material,detail,matrices:[],colors:[]});
    const b=batches.get(key);dummy.position.set(x,y,z);dummy.rotation.set(0,heading,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
    b.matrices.push(dummy.matrix.clone());b.colors.push(color);
  }
  function ribbon(offset,width,y,material,name,tile=4){
    const vertices=[],uv=[],indices=[],segments=560;
    for(let i=0;i<=segments;i++){
      const at=sampleTrack(i/segments);
      for(const side of [-1,1]){const lane=offset+side*width/2;vertices.push(at.position.x+at.tangent.z*lane,y,at.position.z-at.tangent.x*lane);uv.push(side<0?0:width/tile,i/segments*TRACK_LENGTH/tile);}
      if(i<segments){const a=i*2;indices.push(a,a+2,a+1,a+1,a+2,a+3);}
    }
    const geometry=geo(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.receiveShadow=true;root.add(mesh);return mesh;
  }
  ribbon(0,TRACK_WIDTH+11,-.18,stone,'Base de la ruta y veredas');
  ribbon(0,TRACK_WIDTH,.02,road,'Asfalto costero / árido, desgaste y huellas');
  for(const side of [-1,1]){
    ribbon(side*(TRACK_WIDTH/2+2.9),5,.12,pavers,'Vereda de adoquines junto a la ruta',4);
    ribbon(side*(TRACK_WIDTH/2-.68),.16,.043,white,'Pintura de borde desgastada');
    ribbon(side*.15,.115,.046,yellow,'Doble línea central amarilla');
  }
  for(let i=0;i<160;i++)for(const side of [-1,1]){
    const at=sampleTrack(i/160,side*TRACK_WIDTH*.25);
    inst(flat,white,at.position.x,.048,at.position.z,.16,1,3.5,at.heading);
  }
  // Individual kerbstones have joints, varied tone and bevel-like top strips.
  const curbCount=Math.ceil(TRACK_LENGTH/2.2);
  for(let i=0;i<curbCount;i++)for(const side of [-1,1]){
    const at=sampleTrack(i/curbCount,side*(TRACK_WIDTH/2+.23));
    const tint=new THREE.Color().setScalar(.87+rand()*.13);
    inst(box,stone,at.position.x,.045,at.position.z,.46,.27,2.12,at.heading,false,tint);
    const top=sampleTrack(i/curbCount,side*(TRACK_WIDTH/2+.27));
    inst(box,pale,top.position.x,.183,top.position.z,.35,.016,2.06,at.heading,true);
    if(i%15===0){
      const drain=sampleTrack(i/curbCount,side*(TRACK_WIDTH/2-.45));
      inst(box,stone,drain.position.x,.038,drain.position.z,.82,.025,1.46,drain.heading);
      inst(box,dark,drain.position.x,.055,drain.position.z,.67,.02,1.3,drain.heading);
      for(let slit=-4;slit<=4;slit++){
        const q=sampleTrack(i/curbCount+slit*.13/TRACK_LENGTH,side*(TRACK_WIDTH/2-.45));
        inst(box,steel,q.position.x,.072,q.position.z,.6,.012,.045,q.heading,true);
      }
    }
    if(i%9===0){const stud=sampleTrack(i/curbCount,side*.42);inst(box,steel,stud.position.x,.053,stud.position.z,.16,.035,.22,stud.heading,true);inst(box,reflector,stud.position.x,.075,stud.position.z,.12,.014,.08,stud.heading,true);}
  }
  const lid=canvas(512,512,(c,w,h)=>{
    c.fillStyle='#485455';c.fillRect(0,0,w,h);c.strokeStyle='#1d3036';
    for(let r=52;r<249;r+=23){c.lineWidth=7;c.beginPath();c.arc(w/2,h/2,r,0,Math.PI*2);c.stroke();}
    c.lineWidth=4;for(let i=0;i<20;i++){const a=i*Math.PI/10;c.beginPath();c.moveTo(256+Math.cos(a)*65,256+Math.sin(a)*65);c.lineTo(256+Math.cos(a)*242,256+Math.sin(a)*242);c.stroke();}
    c.fillStyle='#a0a79d';c.font='bold 38px Arial';c.textAlign='center';c.fillText('PM',256,270);
  });
  const lidMaterial=mat(new THREE.MeshStandardMaterial({map:lid,bumpMap:lid,bumpScale:.022,metalness:.48,roughness:.75}));
  const lidGeometry=geo(new THREE.CircleGeometry(.64,36).rotateX(-Math.PI/2));
  for(const t of [.032,.146,.31,.45,.61,.78,.93]){const p=sampleTrack(t,9.4);inst(lidGeometry,lidMaterial,p.position.x,.05,p.position.z,1,1,1,p.heading);}
  const rubber=mat(new THREE.MeshBasicMaterial({color:0x14232a,transparent:true,opacity:.17,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  for(const t of [.12,.27,.45,.62,.81,.96])for(const lane of [-3.3,-4.7])for(let j=0;j<26;j++){
    const p=sampleTrack(t+j*.58/TRACK_LENGTH,lane+Math.sin(j*.07)*.2);inst(flat,rubber,p.position.x,.054,p.position.z,.18+rand()*.07,1,.61,p.heading,true);
  }
  const seamVertices=[];
  for(let i=0;i<40;i++){
    const t=(i*.618034)%1,lane=(rand()-.5)*23;let p=sampleTrack(t,lane).position;
    for(let j=0;j<6;j++){const q=sampleTrack(t+(j+1)*.37/TRACK_LENGTH,lane+Math.sin(j*1.8+i)*.35).position;seamVertices.push(p.x,.052,p.z,q.x,.052,q.z);p=q;}
  }
  const seamGeometry=geo(new THREE.BufferGeometry());seamGeometry.setAttribute('position',new THREE.Float32BufferAttribute(seamVertices,3));
  const seams=new THREE.LineSegments(seamGeometry,mat(new THREE.LineBasicMaterial({color:0x202d30,transparent:true,opacity:.4})));seams.name='Sellado y grietas del asfalto';details.add(seams);
  // Grid boxes, direction arrows and a numbered starting grid set the scale.
  for(let row=0;row<6;row++)for(const side of [-1,1]){
    const t=1-(10+row*7)/TRACK_LENGTH,lane=side*3.8,p=sampleTrack(t,lane);
    inst(flat,white,p.position.x,.056,p.position.z,2.9,1,.12,p.heading);
    for(const edge of [-1,1]){const q=sampleTrack(t-1.2/TRACK_LENGTH,lane+edge*1.4);inst(flat,white,q.position.x,.056,q.position.z,.1,1,2.4,q.heading);}
  }
  const arrow=new THREE.Shape();arrow.moveTo(-.22,-2);arrow.lineTo(.22,-2);arrow.lineTo(.22,.35);arrow.lineTo(.85,.35);arrow.lineTo(0,1.55);arrow.lineTo(-.85,.35);arrow.lineTo(-.22,.35);arrow.closePath();
  const arrowGeometry=geo(new THREE.ShapeGeometry(arrow).rotateX(-Math.PI/2));
  for(const t of [.07,.23,.39,.57,.74,.88])for(const lane of [-4.4,4.4]){const p=sampleTrack(t,lane);inst(arrowGeometry,white,p.position.x,.057,p.position.z,1,1,1,p.heading);}

  // The rail follows the actual outside edge; no fixed chord crosses a bend.
  const railLane=-TRACK_WIDTH/2-5.05,railPoints=[];
  for(let i=0;i<340;i++){
    const p=sampleTrack(i/340,railLane);
    inst(box,pale,p.position.x,.67,p.position.z,.16,1.13,.16,p.heading);
    inst(box,stone,p.position.x,.17,p.position.z,.43,.18,.43,p.heading);
    railPoints.push(new THREE.Vector3(p.position.x,1.21,p.position.z));
  }
  for(const height of [.64,1.21]){
    const points=railPoints.map(p=>new THREE.Vector3(p.x,height,p.z));
    const geometry=geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),680,.053,5,true));
    const tube=new THREE.Mesh(geometry,height>1?steel:pale);tube.name='Baranda costera tubular';tube.receiveShadow=true;root.add(tube);
  }
  // A connected, gently sloping pebble shore replaces the rectangular slab.
  const beachVertices=[],beachUv=[],beachColors=[],beachIndices=[],bands=[0,.35,.7,.84,.94,1],segments=260;
  for(let i=0;i<=segments;i++){
    const z=-650+i/segments*1300,coast=madrynShoreX(z);
    for(const u of bands){
      const x=194+(coast-194)*u,y=madrynBeachHeight(x,z);
      beachVertices.push(x,y,z);beachUv.push(x/3,z/3);
      const wet=1-THREE.MathUtils.smoothstep(u,.83,1)*.43;
      beachColors.push(wet,wet,wet);
    }
    if(i<segments)for(let j=0;j<bands.length-1;j++){const a=i*bands.length+j,b=a+bands.length;beachIndices.push(a,b,a+1,a+1,b,b+1);}
  }
  const beachGeo=geo(new THREE.BufferGeometry());beachGeo.setAttribute('position',new THREE.Float32BufferAttribute(beachVertices,3));beachGeo.setAttribute('uv',new THREE.Float32BufferAttribute(beachUv,2));beachGeo.setAttribute('color',new THREE.Float32BufferAttribute(beachColors,3));beachGeo.setIndex(beachIndices);beachGeo.computeVertexNormals();
  const beachMat=mat(new THREE.MeshStandardMaterial({map:maps.gravel,bumpMap:maps.gravel,bumpScale:.045,vertexColors:true,roughness:.9}));
  const beach=new THREE.Mesh(beachGeo,beachMat);beach.name='Costa de canto rodado / orilla húmeda';beach.receiveShadow=true;root.add(beach);
  const boulder=geo(new THREE.IcosahedronGeometry(1,1));
  for(let i=0;i<135;i++){
    const z=-270+rand()*550,x=madrynShoreX(z)-.5-rand()*4.5,size=.35+rand()*1.1;
    inst(boulder,stone,x,madrynBeachHeight(x,z)+size*.23,z,size*1.3,size*.52,size,rand()*6.28,false,new THREE.Color().setScalar(.62+rand()*.3));
  }
  for(const batch of batches.values()){
    const mesh=new THREE.InstancedMesh(batch.geometry,batch.material,batch.matrices.length);mesh.name=batch.detail?'Ruta / detalles próximos':'Ruta / elementos agrupados';
    batch.matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);if(batch.colors[i])mesh.setColorAt(i,batch.colors[i]);});
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;(batch.detail?details:root).add(mesh);
  }
  batches.clear();
  // Slim, marine-style street lights are assembled once and instanced.
  const a=harborAssembly(geo),lens=mat(new THREE.MeshStandardMaterial({color:0xf8e5b3,emissive:0xf1d899,emissiveIntensity:.25,roughness:.36}));
  a.box(stone,0,.09,0,.78,.18,.78);a.cylinder(steel,0,.25,0,.23,.31,.35,10);
  a.cylinder(steel,0,3.1,0,.075,.15,5.6,10);
  a.curve(steel,[[0,5.7,0],[0,6.1,0],[-.55,6.35,0],[-1.6,6.34,0]],.075,10);
  a.box(steel,-1.52,6.29,0,1.1,.18,.45);a.box(lens,-1.52,6.19,0,.92,.035,.33);
  const placements=[];for(let z=-145;z<=92;z+=23)placements.push({position:new THREE.Vector3(198.3,.04,z),heading:0});
  const lights=placeHarborProp(root,a.finish(),placements,'Farola de la costanera');
  let radius=180;
  return {setQuality(tier){const low=tier==='low';details.visible=!low;radius=low?105:180;},update(position){lights.update(position,radius);}};
}
