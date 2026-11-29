from pathlib import Path
p=Path('apps/neonkart/PuertoMaderoSurfaces.js');s=p.read_text(encoding='utf-8')
before='''        void main(){
          vec2 p=vHarborWater.xz;float t=harborTime;
          float a=p.x*.8+p.y*.47+t*.72,b=p.y*1.45-p.x*.36-t*.52,c=p.x*3.6+p.y*2.15+t*1.05;
          float rough=noise(p*.39+vec2(t*.04,-t*.018));
          vec3 normal=normalize(vec3(cos(a)*.048+cos(b)*.024+cos(c)*.01*waterDetail,1.,cos(a)*.029-cos(b)*.052+sin(c)*.008*waterDetail));'''
after='''        float wave(vec2 p,float t){
          vec2 drift=vec2(t*.13,t*.09);
          float broad=noise(p*vec2(.17,.65)+drift)*.07;
          float fine=noise(p*vec2(.42,1.4)-drift*.64)*.025*waterDetail;
          return broad+fine+sin(p.y*1.9+p.x*.12+noise(p*.26)*4.+t*.85)*.009;
        }
        void main(){
          vec2 p=vHarborWater.xz;float t=harborTime;
          float rough=noise(p*.39+vec2(t*.04,-t*.018));
          vec2 slope=vec2(wave(p-vec2(.16,0.),t)-wave(p+vec2(.16,0.),t),wave(p-vec2(0.,.16),t)-wave(p+vec2(0.,.16),t))/.32;
          vec3 normal=normalize(vec3(slope.x,1.,slope.y));'''
assert before in s;s=s.replace(before,after).replace('textureCube(reflectionMap,corrected,.65)', 'textureCube(reflectionMap,corrected,1.1)').replace('float fresnel=.14+.75*', 'float fresnel=.12+.67*').replace('reflected*.89', 'reflected*.77')
p.write_text(s,encoding='utf-8')
p=Path('apps/neonkart/PuertoMaderoTrackScenery.js');s=p.read_text(encoding='utf-8');s=s.replace('root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);', 'root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);');p.write_text(s,encoding='utf-8')
# Merge opaque architecture bodies per nearby sector. Each batch retains proper
# world UVs while repeated brick chimneys and podiums share a draw call.
p=Path('apps/neonkart/PuertoMaderoStructures.js');s=p.read_text(encoding='utf-8');s=s.replace("import * as THREE from 'three';", "import * as THREE from 'three';\nimport { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';")
marker='  batch.flush();\n  for(const {g,m,matrices,cx,cz}'
replacement='''  batch.flush();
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
  for(const {g,m,matrices,cx,cz}'''
assert marker in s;s=s.replace(marker,replacement)
p.write_text(s,encoding='utf-8')
