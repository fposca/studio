import * as THREE from 'three';
import { BUENOS_AIRES_BUILDINGS } from '../../src/game/buenosAiresLayout.js';
import { buildingSurface, buildingWindowAtlas, variedRoomMaterial, shopfrontAtlas } from './buildingFinishes.js';

// This layer belongs to NeonKart only. The imported city and its collision
// layout stay intact; only this scene's materials and facade details change.
export function createKartArchitecture(parent, city, extensions) {
  const root=new THREE.Group();root.name='NeonKart / arquitectura de Buenos Aires';parent.add(root);
  const geometry=new THREE.BoxGeometry(1,1,1), plane=new THREE.PlaneGeometry(1,1);
  const matrix=new THREE.Object3D(), batches=new Map(), changedBodies=[], changedMaterials=[];
  const stone=buildingSurface('stone'),brick=buildingSurface('brick'),metal=buildingSurface('metal');
  const standard=(name,color,surface,roughness=.8,metalness=.08)=>new THREE.MeshStandardMaterial({name,color,...surface,roughness,metalness,emissive:color,emissiveMap:surface?.map,emissiveIntensity:.065});
  const mats={
    stone:standard('Fachada / piedra caliza',0xd9cdb9,stone),
    brick:standard('Fachada / ladrillo envejecido',0xb68b6f,brick),
    metal:standard('Fachada / paneles de aluminio',0x829aa9,metal,.54,.35),
    limestone:standard('Molduras / piedra tallada',0xbab7ab,stone),
    frame:standard('Marcos / aluminio satinado',0x4b6271,metal,.48,.45),
    dark:standard('Barandas / acero grafito',0x233642,metal,.55,.45),
    recess:new THREE.MeshStandardMaterial({name:'Ventanas / sombra del vano',color:0x0a1822,roughness:.92}),
    glass:new THREE.MeshStandardMaterial({name:'Balcones / vidrio ahumado',color:0x294b5b,metalness:.55,roughness:.27}),
    warm:new THREE.MeshBasicMaterial({name:'Luz / marquesinas ambar',color:0xf3c28e,toneMapped:false}),
    cyan:new THREE.MeshBasicMaterial({name:'Luz / perfiles cian',color:0x6eafb7,toneMapped:false}),
  };
  const roomMap=buildingWindowAtlas(),shopMap=shopfrontAtlas();
  mats.roomWarm=variedRoomMaterial(new THREE.MeshStandardMaterial({name:'Interior / departamentos calidos',color:0xc9c0ad,emissive:0xf8c896,emissiveIntensity:.72,roughness:.4}),roomMap);
  mats.roomCool=variedRoomMaterial(new THREE.MeshStandardMaterial({name:'Interior / oficinas nocturnas',color:0xa7b6c2,emissive:0x8db8d7,emissiveIntensity:.52,roughness:.35}),roomMap);
  mats.roomDark=variedRoomMaterial(new THREE.MeshStandardMaterial({name:'Interior / ventanas apagadas',color:0x304955,emissive:0x36515f,emissiveIntensity:.12,metalness:.35,roughness:.3}),roomMap);
  mats.shop=new THREE.MeshStandardMaterial({name:'Locales / vidrieras iluminadas',map:shopMap,emissiveMap:shopMap,emissive:0xf3d7b1,emissiveIntensity:.65,color:0xe7e9e3,roughness:.36});

  function box(material,x,y,z,w,h,d,angle=0){
    matrix.position.set(x,y,z);matrix.rotation.set(0,angle,0);matrix.scale.set(w,h,d);matrix.updateMatrix();
    if(!batches.has(material))batches.set(material,[]);batches.get(material).push(matrix.matrix.clone());
  }
  const original=BUENOS_AIRES_BUILDINGS.map(b=>({...b,body:city.colliders.find(m=>Math.abs(m.position.x-b.x)<.001&&Math.abs(m.position.z-b.z)<.001&&Math.abs(m.scale.y-b.height)<.001)}));
  const buildings=[...original,...extensions];
  const materialReplacement=new Map();
  city.root.traverse(mesh=>{
    const material=mesh.material;
    if(!mesh.isMesh||!material?.emissiveMap||material.map?.image?.width!==128||material.map?.image?.height!==256)return;
    if(!materialReplacement.has(material)){
      const clone=variedRoomMaterial(material.clone(),roomMap);clone.emissiveIntensity*=.85;clone.name='Ciudad / interiores variados';
      materialReplacement.set(material,clone);
    }
    changedMaterials.push([mesh,material]);mesh.material=materialReplacement.get(material);
  });

  buildings.forEach((b,index)=>{
    if(!b.body)return;
    const classic=b.style==='classic'||b.style==='theatre',masonry=classic?(index%3===1?mats.brick:mats.stone):mats.metal;
    // Repeated maps retain their scale across different building sizes.
    const surface=b.body.geometry.clone(),uv=surface.getAttribute('uv');
    for(let i=0;i<uv.count;i++){
      const face=Math.floor(i/4),w=face<2?b.hz*2:b.hx*2,h=face===2||face===3?b.hz*2:b.height;
      uv.setXY(i,uv.getX(i)*w/4,uv.getY(i)*h/4);
    }
    changedBodies.push({body:b.body,geometry:b.body.geometry,material:b.body.material,replacement:surface});
    b.body.geometry=surface;b.body.material=masonry;
    const trim=classic?mats.limestone:mats.frame;
    // Stepped roofline, parapet and plant equipment break up the box silhouette.
    box(trim,b.x,b.height+.24,b.z,b.hx*2+.8,.24,b.hz*2+.8);
    for(const side of [-1,1]){
      box(trim,b.x+side*(b.hx-.14),b.height+.72,b.z,.28,.75,b.hz*2);
      box(trim,b.x,b.height+.72,b.z+side*(b.hz-.14),b.hx*2,.75,.28);
    }
    box(mats.dark,b.x+1,b.height+1.2,b.z-2,4.5,1.5,3.5);
    box(mats.frame,b.x+1,b.height+2,b.z-2,4.7,.13,3.7);
    for(let j=0;j<6;j++)box(mats.frame,b.x+1,b.height+.65+j*.21,b.z-.22,4.15,.075,.1);
    box(mats.dark,b.x-b.hx*.45,b.height+2.2,b.z+b.hz*.35,.16,4.1,.16);
    box(mats.frame,b.x-b.hx*.45,b.height+3.2,b.z+b.hz*.35,1.8,.08,.08);

    function facade(axis,direction){
      const length=axis==='x'?b.hz*2:b.hx*2,normal=axis==='x'?b.hx:b.hz;
      const angle=axis==='x'?direction*Math.PI/2:direction<0?Math.PI:0,sin=Math.sin(angle),cos=Math.cos(angle);
      const originX=b.x+(axis==='x'?direction*normal:0),originZ=b.z+(axis==='z'?direction*normal:0);
      const part=(u,y,v,w,h,d,mat)=>box(mat,originX+u*cos+v*sin,y,originZ-u*sin+v*cos,w,h,d,angle);
      // Deep plinth, carved corner pilasters, horizontal cornices.
      part(0,.5,.14,length,1,.32,mats.dark);
      part(0,3.45,.19,length+.35,.22,.42,trim);
      for(const u of [-length/2+.27,length/2-.27]){
        part(u,b.height/2,.22,.42,b.height,.44,trim);
        if(!classic)part(u,b.height/2+2,.46,.045,b.height-5,.035,mats.cyan);
      }
      const floors=Math.floor((b.height-4.5)/3.2),cols=Math.floor((length-1.4)/2.7);
      for(let floor=0;floor<floors;floor++){
        const y=5.6+floor*3.2;
        if(floor%2===0)part(0,y-1.48,.22,length,.16,.44,trim);
        for(let col=0;col<cols;col++){
          const u=-length/2+1.65+col*((length-3.3)/Math.max(1,cols-1));
          if(b.extended){
            part(u,y,.035,1.6,2.12,.1,mats.recess);
            const lit=(floor*13+col*7+index*3+(axis==='x'?0:2))%9;
            part(u,y,.095,1.27,1.85,.035,lit<3?mats.roomWarm:lit<5?mats.roomCool:mats.roomDark);
            part(u,y,.13,.045,1.85,.035,mats.frame);
          }
          for(const side of [-1,1])part(u+side*.72,y,.19,.13,2.12,.3,trim);
          part(u,y+1.01,.21,1.58,.12,.34,trim);
          part(u,y-1.05,.3,1.78,.14,.62,trim);
          part(u,y+.2,.135,1.29,.04,.04,mats.frame);
          // Fewer projecting balconies on original blocks to retain existing ones.
          const balcony=classic&&axis==='x'&&(col===1||col===cols-2)&&(b.extended?floor%3===1:floor===4||floor===6);
          if(balcony){
            const bottom=y-1.15;
            part(u,bottom,.65,2.3,.15,1.35,trim);
            part(u,bottom+.53,1.25,2.25,.9,.06,mats.glass);
            part(u,bottom+1.02,1.26,2.35,.055,.065,mats.dark);
            for(const side of [-1,1])part(u+side*1.1,bottom+.53,.65,.055,.98,1.3,mats.dark);
            for(let k=-1;k<=1;k+=.5)part(u+k,bottom+.54,1.29,.035,.95,.045,mats.dark);
          }
          // Air-conditioning housings and deep louvres are sparse, not every window.
          if((col+floor*3+index)%17===0&&floor>0){
            part(u+.7,y-1.25,.43,.65,.42,.52,mats.frame);
            for(let k=0;k<3;k++)part(u+.7,y-1.37+k*.1,.71,.55,.035,.045,mats.dark);
          }
        }
      }
      // Ground-floor shops sit on the wall, under the projecting canopy.
      const shopWidth=length-1.65,shopGeo=plane.clone(),shopUv=shopGeo.getAttribute('uv'),shopId=index%4;
      for(let i=0;i<shopUv.count;i++)shopUv.setXY(i,shopUv.getX(i),(3-shopId+shopUv.getY(i))/4);
      const shop=new THREE.Mesh(shopGeo,mats.shop);shop.position.set(originX+.255*sin,1.72,originZ+.255*cos);shop.rotation.y=angle;shop.scale.set(shopWidth,2.55,1);shop.receiveShadow=true;root.add(shop);
      part(0,3.05,.65,shopWidth+.3,.2,1.55,classic?mats.dark:mats.frame);
      part(0,2.94,1.28,shopWidth-.2,.045,.05,classic?mats.warm:mats.cyan);
      for(const u of [-shopWidth/2,shopWidth/2,0])part(u,1.5,.3,.12,2.75,.18,mats.frame);
      // Canopy brackets read as physical supports from the driver's low camera.
      for(const u of [-length*.3,length*.3])part(u,2.82,.65,.09,.38,1.15,mats.dark);
    }
    facade('x',b.x<0?1:-1);facade('z',1);facade('z',-1);
  });

  // Shop panes use one atlas and merge into one draw. Structural details are
  // instanced by material; no added point lights or per-frame facade updates.
  const shops=root.children.filter(o=>o.isMesh);
  const positions=[],normals=[],uvs=[],indices=[];
  shops.forEach(shop=>{
    shop.updateMatrix();const geo=shop.geometry.clone().applyMatrix4(shop.matrix),offset=positions.length/3;
    positions.push(...geo.attributes.position.array);normals.push(...geo.attributes.normal.array);uvs.push(...geo.attributes.uv.array);indices.push(...Array.from(geo.index.array,n=>n+offset));
    geo.dispose();shop.geometry.dispose();shop.removeFromParent();
  });
  const shopGeometry=new THREE.BufferGeometry();shopGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));shopGeometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));shopGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));shopGeometry.setIndex(indices);
  const shopsMesh=new THREE.Mesh(shopGeometry,mats.shop);shopsMesh.receiveShadow=true;root.add(shopsMesh);
  for(const [material,matrices] of batches){
    const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);mesh.name=material.name;
    matrices.forEach((value,i)=>mesh.setMatrixAt(i,value));mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;
    mesh.computeBoundingBox();mesh.computeBoundingSphere();root.add(mesh);
  }
  return{root,buildingCount:buildings.length,dispose(){
    changedBodies.forEach(({body,geometry,material,replacement})=>{body.geometry=geometry;body.material=material;replacement.dispose();});
    changedMaterials.forEach(([mesh,material])=>{mesh.material=material;});
    const materials=new Set([...Object.values(mats),...materialReplacement.values()]),textures=new Set();
    for(const material of materials){for(const value of Object.values(material))if(value?.isTexture)textures.add(value);material.dispose();}
    textures.forEach(t=>t.dispose());geometry.dispose();plane.dispose();shopGeometry.dispose();root.removeFromParent();
  }};
}
