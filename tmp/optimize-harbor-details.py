from pathlib import Path
p=Path('apps/neonkart/PuertoMaderoStructures.js')
s=p.read_text(encoding='utf-8')
s=s.replace('rand,inst,boxGeo,cylinderGeo}) {', 'rand,boxGeo,cylinderGeo}) {')
start=s.index('  const brick=mat',s.index('export function buildHarborArchitecture'))
s=s[:start]+'''  // Keep fine facade details in local batches; distant silhouettes retain
  // their textured bodies without submitting every railing and window arch.
  const localBatches=new Map(), details=[], dummy=new THREE.Object3D();
  let detailRadius=240;
  function inst(g,m,x,y,z,sx,sy,sz,angle=0){
    const cx=Math.floor(x/96),cz=Math.floor(z/96),key=g.uuid+'/'+m.uuid+'/'+cx+'/'+cz;
    if(!localBatches.has(key))localBatches.set(key,{g,m,matrices:[],cx:(cx+.5)*96,cz:(cz+.5)*96});
    dummy.position.set(x,y,z);dummy.rotation.set(0,angle,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
    localBatches.get(key).matrices.push(dummy.matrix.clone());
  }
''' +s[start:]
s=s.replace('depth:.32,bevelEnabled:true,bevelSize:.035,bevelThickness:.025,bevelSegments:1,steps:1','depth:.32,bevelEnabled:false,curveSegments:6,steps:1')
s=s.replace('const paneGeo=geo(new THREE.ShapeGeometry(archShape(.18),18));','const paneGeo=geo(new THREE.ShapeGeometry(archShape(.18),8));')
s=s.replace('const shadeGeo=geo(new THREE.ShapeGeometry(archShape(),18));','const shadeGeo=geo(new THREE.ShapeGeometry(archShape(),8));')
s=s.replace("rg.setIndex([0,3,2,2,3,5,2,5,1,1,5,4,0,2,1,3,4,5]);", "rg.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,1,0,3,1,3,.5,4],2));rg.setIndex([0,3,2,2,3,5,2,5,1,1,5,4,0,2,1,3,4,5]);")
s=s.replace('  return { solids };', '''  for(const {g,m,matrices,cx,cz} of localBatches.values()){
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
  };''')
p.write_text(s,encoding='utf-8')
p=Path('apps/neonkart/KartSceneryChunks.js');s=p.read_text(encoding='utf-8');s=s.replace('mesh.count >= 128 && !mesh.morphTexture', 'mesh.count >= 128 && !mesh.userData.sceneryManaged && !mesh.morphTexture');p.write_text(s,encoding='utf-8')
p=Path('apps/neonkart/PuertoMaderoTrackScenery.js');s=p.read_text(encoding='utf-8');s=s.replace('  buildHarborArchitecture({', '  const harborArchitecture=buildHarborArchitecture({').replace('setQuality(tier){harborWater.setQuality(tier);}', 'setQuality(tier){harborWater.setQuality(tier);harborArchitecture.setQuality(tier);}')
s=s.replace('harborWater.update(time);','harborWater.update(time);harborArchitecture.update(position);')
p.write_text(s,encoding='utf-8')
