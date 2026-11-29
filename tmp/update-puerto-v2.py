from pathlib import Path

p=Path('apps/neonkart/PuertoMaderoStructures.js')
s=p.read_text(encoding='utf-8').replace('Math.exp(-((x+43)/13)**2)', 'Math.exp(-(((x+43)/13)**2))')
s=s.replace('indices.push(a,a+6,b,b,a+6,b+6)', 'indices.push(a,b,a+6,b,b+6,a+6)')
s=s.replace('mastIndices.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2)', 'mastIndices.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1)')
p.write_text(s,encoding='utf-8')

p=Path('apps/neonkart/PuertoMaderoTrackScenery.js')
s=p.read_text(encoding='utf-8')
s=s.replace("import { sampleTrack, nearestTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';", "import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';\nimport { harborSurfaceMaps, harborAsphaltMaterial, createHarborWater } from './PuertoMaderoSurfaces.js';\nimport { buildHarborBridge, buildHarborArchitecture } from './PuertoMaderoStructures.js';\nimport { buildHarborRoadDetails } from './PuertoMaderoRoad.js';")
s=s.replace('createPuertoMaderoTrackScenery(scene)', 'createPuertoMaderoTrackScenery(scene, renderer)')
a=s.index('  const asphaltMap = canvas(');b=s.index('  const groundMap=',a)
s=s[:a]+"  const maps = harborSurfaceMaps(canvas, rand);\n  const asphaltMap = maps.asphalt, paverMap = maps.paving;\n"+s[b:]
s=s.replace('groundMap.repeat.set(28,28)', 'groundMap.repeat.set(150,150)')
s=s.replace('mat(new THREE.MeshStandardMaterial({map:asphaltMap,bumpMap:asphaltMap,bumpScale:.04,roughness:.79,side:THREE.DoubleSide}))', 'mat(harborAsphaltMaterial(asphaltMap))')
s=s.replace('  const brick = mat(new THREE.MeshStandardMaterial({map:brickMap,roughness:.9}));\n', '')
s=s.replace('color:0xaab9b8,roughness:.84', 'color:0xaab9b8,map:maps.stone,bumpMap:maps.stone,bumpScale:.04,roughness:.84')
s=s.replace('color:0xc6cfcc,roughness:.79', 'color:0xc6cfcc,map:maps.stone,bumpMap:maps.stone,bumpScale:.025,roughness:.79')
a=s.index('  const water = mat(');b=s.index('  const lineMat',a);s=s[:a]+s[b:]
a=s.index('  const ground = mesh(');b=s.index('  for(const b of basins){',a)
s=s[:a]+'''  const basins=[{x:0,z:-91,w:171,l:121},{x:0,z:78,w:171,l:133}];
  const plazaShape=new THREE.Shape();plazaShape.moveTo(-550,-550);plazaShape.lineTo(550,-550);plazaShape.lineTo(550,550);plazaShape.lineTo(-550,550);plazaShape.closePath();
  for(const b of basins){const hole=new THREE.Path();hole.moveTo(b.x-b.w/2,-b.z-b.l/2);hole.lineTo(b.x-b.w/2,-b.z+b.l/2);hole.lineTo(b.x+b.w/2,-b.z+b.l/2);hole.lineTo(b.x+b.w/2,-b.z-b.l/2);hole.closePath();plazaShape.holes.push(hole);}
  const plazaGeo=new THREE.ShapeGeometry(plazaShape);const plazaUv=plazaGeo.attributes.uv;
  for(let i=0;i<plazaUv.count;i++)plazaUv.setXY(i,plazaUv.getX(i)/1100,plazaUv.getY(i)/1100);
  const ground=mesh(plazaGeo,groundPaving,'Explanadas de piedra / diques abiertos');ground.rotation.x=-Math.PI/2;ground.position.y=-.2;
  const harborWater=createHarborWater(scene,renderer,root,basins);
  const waterline=mat(new THREE.MeshStandardMaterial({color:0x536963,map:maps.stone,roughness:.95}));
'''+s[b:]
s=s.replace("    const bed=mesh(new THREE.PlaneGeometry(b.w,b.l),water,'Agua del dique / reflejos');bed.rotation.x=-Math.PI/2;bed.position.set(b.x,-.92,b.z);\n", '')
s=s.replace('    for(let k=0;k<38;k++){const x=(rand()-.5)*(b.w-8),z=b.z+(rand()-.5)*(b.l-6);inst(boxGeo,white,x,-.88,z,.09,.007,1.4+rand()*2.5,rand()*Math.PI);}', '''    for(const side of [-1,1]){
      part(waterline,side*(b.w/2+.06),-.76,b.z,.1,.34,b.l);
      part(waterline,0,-.76,b.z+side*(b.l/2+.06),b.w,.34,.1);
      for(let z=b.z-b.l/2;z<b.z+b.l/2;z+=6)inst(boxGeo,dark,side*(b.w/2+.02),-.4,z,.08,.45,.055);
    }''')
a=s.index('  // Puente de la Mujer:');b=s.index('  // ARA museum-style',a)
s=s[:a]+'''  buildHarborRoadDetails({root,geo,mat,canvas,rand,inst,boxGeo,cylinderGeo,stone,dark,white});
  buildHarborBridge({root,geo,mat,maps,boxGeo,cylinderGeo});
'''+s[b:]
a=s.index('  const facade=');b=s.index('  // Promenade lights',a)
s=s[:a]+'''  buildHarborArchitecture({root,geo,mat,canvas,maps,rand,inst,boxGeo,cylinderGeo});
'''+s[b:]
s=s.replace('root,ready:Promise.resolve(),cameraSolids:[],colliders:[],buildings:[],setQuality(){},', 'root,ready:harborWater.ready,cameraSolids:[],colliders:[],buildings:[],setQuality(tier){harborWater.setQuality(tier);},')
s=s.replace('    update(time,racing,position,countdown=null){', '    update(time,racing,position,countdown=null){\n      harborWater.update(time);')
s=s.replace('    dispose(){root.removeFromParent();', '    dispose(){harborWater.dispose();root.removeFromParent();')
p.write_text(s,encoding='utf-8')
p=Path('apps/neonkart/NeonKartGame.js')
s=p.read_text(encoding='utf-8').replace('createPuertoMaderoTrackScenery(this.scene)', 'createPuertoMaderoTrackScenery(this.scene, this.renderer)')
p.write_text(s,encoding='utf-8')
