from pathlib import Path
p=Path('apps/neonkart/HarborStreetGeometry.js');s=p.read_text(encoding='utf-8')
start=s.index('export function placeHarborProp(')
s=s[:start]+'''export function placeHarborProp(root, parts, placements, name, { distant=false }={}) {
  const dummy=new THREE.Object3D(), meshes=[];
  const matrices=placements.map(({position,heading})=>{
    dummy.position.copy(position);dummy.rotation.set(0,heading,0);dummy.updateMatrix();return dummy.matrix.clone();
  });
  for(const {geometry,material} of parts) {
    const mesh=new THREE.InstancedMesh(geometry,material,placements.length);
    mesh.name=name;mesh.castShadow=!distant&&!material.emissive?.getHex();mesh.receiveShadow=!distant;
    mesh.userData.sceneryManaged=true;mesh.visible=!distant;
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();root.add(mesh);meshes.push(mesh);
  }
  let lastRadius=-1,lastMinimum=-1;
  const lastPosition=new THREE.Vector3(Infinity,0,Infinity);
  return { update(position,radius,minimum=0) {
    if(!position)return;
    if(radius===lastRadius&&minimum===lastMinimum&&lastPosition.distanceToSquared(position)<36)return;
    lastPosition.copy(position);lastRadius=radius;lastMinimum=minimum;
    const selected=[];
    placements.forEach((at,i)=>{
      const d=(at.position.x-position.x)**2+(at.position.z-position.z)**2;
      if(d<radius*radius&&d>=minimum*minimum)selected.push(i);
    });
    for(const mesh of meshes){
      mesh.count=selected.length;mesh.visible=mesh.count>0;
      selected.forEach((index,i)=>mesh.setMatrixAt(i,matrices[index]));
      mesh.instanceMatrix.needsUpdate=true;if(mesh.count)mesh.computeBoundingSphere();
    }
  }};
}
'''
p.write_text(s,encoding='utf-8')
p=Path('apps/neonkart/PuertoMaderoPromenade.js');s=p.read_text(encoding='utf-8')
s=s.replace("  placeHarborProp(root,lamp.finish(),lights,", "  const closeLights=placeHarborProp(root,lamp.finish(),lights,")
marker='  const bench=harborAssembly(geo);'
s=s.replace(marker,'''  // Preserve the curved silhouette in the distance; reserve the lantern bars,
  // screws and pedestal mouldings for the part of the promenade being driven.
  const farLamp=harborAssembly(geo);
  farLamp.cylinder(iron,0,3.4,0,.105,.17,6.35,6);
  farLamp.curve(iron,[[0,6.1,0],[0,7.05,0],[.55,7.65,0],[1.35,7.6,0],[1.82,7.12,0],[1.82,6.73,0]],.09,8);
  farLamp.cylinder(iron,1.82,6.68,0,.1,.48,.28,6);
  farLamp.cylinder(warm,1.82,6.09,0,.38,.27,.8,6);
  const farLights=placeHarborProp(root,farLamp.finish(),lights,'Farolas del puerto / silueta distante',{distant:true});

'''+marker)
s=s.replace("  placeHarborProp(root,bench.finish(),benches,", "  const nearbyBenches=placeHarborProp(root,bench.finish(),benches,")
s=s.replace("  placeHarborProp(root,planter.finish(),planters,", "  const nearbyPlanters=placeHarborProp(root,planter.finish(),planters,")
end=s.rfind('\n}')
s=s[:end]+'''
  let radius=155;
  return {
    setQuality(tier){radius=({low:100,medium:125,high:155,ultra:200})[tier]||155;},
    update(position){
      closeLights.update(position,radius);farLights.update(position,900,radius);
      nearbyBenches.update(position,radius+25);nearbyPlanters.update(position,radius+35);
    },
  };
'''+s[end:]
p.write_text(s,encoding='utf-8')
p=Path('apps/neonkart/PuertoMaderoTrackScenery.js');s=p.read_text(encoding='utf-8').replace('  buildHarborPromenade({','  const promenade=buildHarborPromenade({').replace('harborArchitecture.setQuality(tier);','harborArchitecture.setQuality(tier);promenade.setQuality(tier);').replace('harborArchitecture.update(position);','harborArchitecture.update(position);promenade.update(position);');p.write_text(s,encoding='utf-8')
p=Path('tmp/review-puerto-streets.mjs');s=p.read_text(encoding='utf-8');s=s.replace("o.name==='Lente del sem?foro de largada'", "o.name.startsWith('Lente del ')")
# Use the stable ASCII prefix regardless of the shell's text encoding.
import re
s=re.sub("o.name==='Lente del [^']+'", "o.name.startsWith('Lente del ')",s)
s=s.replace("  console.log(JSON.stringify", "  if(sequence.some((s,i)=>s.lights.length!==3||s.lights.filter(l=>l.lit).length!==Math.min(3,i+1)))throw new Error('Start light sequence is incorrect');\n  console.log(JSON.stringify")
p.write_text(s,encoding='utf-8')
