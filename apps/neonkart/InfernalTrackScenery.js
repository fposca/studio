import * as THREE from 'three';
import { createStartGantry } from './StartGantry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { createVolcanicSurface, createScorchedRoad, createLavaSurface, createVolcanicFlameGeometry, createBrazierFlame, createInfernalEmbers } from './InfernalMaterials.js';

const SKY = new URL('../../src/assets/environments/sky-infernal.chapter11.jpg', import.meta.url).href;
const LAVA = new URL('../../src/assets/environments/infernal-floor.chapter11.jpg', import.meta.url).href;
const BASALT = new URL('../../src/assets/environments/basalt.chapter11.jpg', import.meta.url).href;

const CITADEL = new URL('./models/web/citadel.glb', import.meta.url).href;

function ribbon(offset, width, y, segments = 480) {
  const positions=[],uv=[],indices=[];
  for(let i=0;i<=segments;i++){
    const {position,tangent}=sampleTrack(i/segments);
    for(const side of [-1,1]){
      positions.push(position.x+tangent.z*(offset+side*width/2),y,
        position.z-tangent.x*(offset+side*width/2));
      uv.push(side<0?0:width/3.5, i/segments*TRACK_LENGTH/4.8);
    }
    if(i<segments){const a=i*2;indices.push(a,a+2,a+1,a+1,a+2,a+3);}
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

function trackWall(offset) {
  const positions=[],uv=[],indices=[],segments=480;
  for(let i=0;i<=segments;i++){
    const {position,tangent}=sampleTrack(i/segments);
    for(const y of [-2.85,-.09]){
      positions.push(position.x+tangent.z*offset,y,position.z-tangent.x*offset);
      uv.push(i/segments*TRACK_LENGTH/4,y/3);
    }
    if(i<segments){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

export function createInfernalTrackScenery(scene) {
  const root=new THREE.Group();root.name='NeonKart / circuito infernal';scene.add(root);
  const resources=new Set(),textureResources=new Set(),lights=[];
  const volcanic=createVolcanicSurface();textureResources.add(volcanic.field);
  const geometry=g=>{resources.add(g);return g;};
  const materials=new Set(), material=m=>{materials.add(m);return m;};
  const obsidian=material(new THREE.MeshStandardMaterial({color:0x151216,roughness:.68,metalness:.18}));
  const road=material(createScorchedRoad(volcanic));
  const stoneEdge=material(new THREE.MeshStandardMaterial({color:0x8b8990,roughness:.94,bumpScale:.34,side:THREE.DoubleSide}));
  const hot=material(new THREE.MeshBasicMaterial({color:0xff631a,toneMapped:false,side:THREE.DoubleSide}));
  const gold=material(new THREE.MeshStandardMaterial({color:0xb98850,metalness:.6,roughness:.35}));
  const lavaMaterial=material(createLavaSurface(volcanic));
  function mesh(g,m,name){const o=new THREE.Mesh(geometry(g),m);o.name=name;o.receiveShadow=true;root.add(o);return o;}
  const lavaOcean=mesh(new THREE.PlaneGeometry(1050,1050),lavaMaterial,'Mar de lava / convecci?n y corteza volc?nica');
  lavaOcean.rotation.x=-Math.PI/2;lavaOcean.position.y=-2.6;
  mesh(ribbon(0,TRACK_WIDTH+2,-.34),obsidian,'Base elevada de obsidiana');
  mesh(ribbon(0,TRACK_WIDTH,-.045),road,'Pista ancha / piedra del Inframundo');
  for(const side of [-1,1]){
    mesh(ribbon(side*(TRACK_WIDTH/2+.5),1.05,-.08),stoneEdge,'Cordón de basalto');
    mesh(ribbon(side*(TRACK_WIDTH/2+.06),.18,.045),hot,'Grieta luminosa / borde de lava');
    mesh(ribbon(side*(TRACK_WIDTH/2+1.3),.35,-.26),gold,'Remate metálico / borde');
  }
  const dummy=new THREE.Object3D();
  function instances(g,m,count,name){const o=new THREE.InstancedMesh(geometry(g),m,count);o.name=name;o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);o.frustumCulled=false;o.receiveShadow=true;root.add(o);return o;}
  const curbBlocks=instances(new THREE.BoxGeometry(.76,.38,2.8),stoneEdge,Math.floor(TRACK_LENGTH/3.15)*2,'Cordones / bloques de basalto erosionado');
  for(let i=0;i<curbBlocks.count;i++){
    const {position,heading}=sampleTrack(Math.floor(i/2)/(curbBlocks.count/2),(i%2?1:-1)*(TRACK_WIDTH/2+.48));
    dummy.position.set(position.x,.07+(i%5)*.009,position.z);dummy.rotation.set(0,heading,0);dummy.scale.set(1,1,1);dummy.updateMatrix();
    curbBlocks.setMatrixAt(i,dummy.matrix);
  }curbBlocks.instanceMatrix.needsUpdate=true;
  const laneMark=instances(new THREE.BoxGeometry(.16,.014,1.15),gold,Math.floor(TRACK_LENGTH/4.5),'Marcadores de carril');
  for(let i=0;i<laneMark.count;i++){
    const {position,heading}=sampleTrack(i/laneMark.count);dummy.position.set(position.x,.016,position.z);
    dummy.rotation.set(0,heading,0);dummy.scale.set(1,1,1);dummy.updateMatrix();laneMark.setMatrixAt(i,dummy.matrix);
  }
  laneMark.instanceMatrix.needsUpdate=true;
  const rivets=instances(new THREE.CylinderGeometry(.07,.07,.025,6),gold,Math.ceil(TRACK_LENGTH/4)*2,'Remaches de la pista');
  for(let i=0;i<rivets.count;i++){
    const {position,tangent}=sampleTrack(Math.floor(i/2)/(rivets.count/2));const side=i%2?-1:1;
    dummy.position.set(position.x+tangent.z*side*(TRACK_WIDTH/2-.8),.025,position.z-tangent.x*side*(TRACK_WIDTH/2-.8));
    dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();rivets.setMatrixAt(i,dummy.matrix);
  }rivets.instanceMatrix.needsUpdate=true;
  // Faceted black rock surrounds the circuit without narrowing its driveable ribbon.
  const rockGeo=geometry(new THREE.DodecahedronGeometry(1,1));
  const rockVertices=rockGeo.attributes.position;
  for(let i=0;i<rockVertices.count;i++){
    const x=rockVertices.getX(i),y=rockVertices.getY(i),z=rockVertices.getZ(i);
    const erosion=1+.12*Math.sin(x*13+y*7)*Math.cos(z*11-x*3);
    rockVertices.setXYZ(i,x*erosion,y*erosion,z*erosion);
  }rockGeo.computeVertexNormals();
  const rocks=instances(rockGeo,stoneEdge,500,'Acantilados de basalto');
  for(let i=0;i<rocks.count;i++){
    const track=sampleTrack((i*.61803398875)%1),side=i%2?-1:1;
    const offset=side*(TRACK_WIDTH/2+4+(i*17%23));
    dummy.position.set(track.position.x+track.tangent.z*offset,-1.4,track.position.z-track.tangent.x*offset);
    dummy.rotation.set(i*.6,i*1.9,i*.3);dummy.scale.set(2+i%5,1.7+i%6,2+i%7);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);
  }rocks.instanceMatrix.needsUpdate=true;
  // Six enormous basalt arches and furnace braziers reuse the chapter's palette.
  const pillarGeo=geometry(new THREE.CylinderGeometry(1.25,1.7,9,8)),capGeo=geometry(new THREE.ConeGeometry(2.3,4,8));
  const pillarBatch=instances(pillarGeo,stoneEdge,24,'Columnas infernales');
  const capBatch=instances(capGeo,obsidian,24,'Remates de obsidiana');
  const brazierBatch=instances(new THREE.CylinderGeometry(.95,1.2,.65,12),gold,24,'Braseros de hierro');
  const flameBatch=instances(createVolcanicFlameGeometry(),material(createBrazierFlame(volcanic)),24,'Llamas turbulentas de los braseros');
  for(let i=0;i<24;i++){
    const {position,tangent}=sampleTrack((i+.5)/24),side=i%2?-1:1,off=side*(TRACK_WIDTH/2+5);
    const x=position.x+tangent.z*off,z=position.z-tangent.x*off;
    for(const [batch,y,scale] of [[pillarBatch,3.5,1],[capBatch,10,1],[brazierBatch,8.25,1],[flameBatch,9.75,1]]){
      dummy.position.set(x,y,z);dummy.rotation.set(0,i*.35,0);dummy.scale.setScalar(scale);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);
    }
  }
  for(const b of [pillarBatch,capBatch,brazierBatch,flameBatch])b.instanceMatrix.needsUpdate=true;
  const gantry=createStartGantry(root,{infernal:true});
  const embers=createInfernalEmbers(volcanic,root);
  const fireLight=new THREE.PointLight(0xff4e12,95,38,2);root.add(fireLight);lights.push(fireLight);
  const sun=new THREE.DirectionalLight(0xc7d5e9,1.5);sun.position.set(-28,55,18);scene.add(sun,sun.target);lights.push(sun);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:130});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.0002;sun.shadow.normalBias=.035;
  const hemisphere=new THREE.HemisphereLight(0xaebcda,0xa84c29,1.05);scene.add(hemisphere);lights.push(hemisphere);
  const previousBackground=scene.background,previousFog=scene.fog;
  const previousEnvironment=scene.environment,previousIntensity=scene.backgroundIntensity,previousEnvIntensity=scene.environmentIntensity;
  scene.background=new THREE.Color(0x09070c);scene.fog=new THREE.FogExp2(0x170d12,.0028);
  scene.backgroundIntensity=.34;scene.environmentIntensity=.38;
  const loader=new THREE.TextureLoader();let alive=true,citadel=null;
  const loadTexture=async(url,callback)=>{
    try{const t=await loader.loadAsync(url);if(!alive){t.dispose();return;}
      t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;
      textureResources.add(t);callback(t);
    }catch(error){console.warn('NeonKart: textura infernal',url,error);}
  };
  const ready=Promise.all([
    loadTexture(SKY,t=>{t.mapping=THREE.EquirectangularReflectionMapping;scene.background=t;scene.environment=t;}),
    loadTexture(LAVA,t=>{volcanic.lavaTexture=t;for(const m of volcanic.lavaMaterials){m.map=t;m.needsUpdate=true;}}),
    loadTexture(BASALT,t=>{stoneEdge.map=t;stoneEdge.bumpMap=t;stoneEdge.needsUpdate=true;road.map=t;road.bumpMap=t;road.needsUpdate=true;}),
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(CITADEL).then(gltf=>{
      if(!alive){gltf.scene.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of [].concat(o.material))m.dispose();});return;}
      citadel=gltf.scene;citadel.name='Ciudadela carmesí / escenario original';
      citadel.updateMatrixWorld(true);
      const bounds=new THREE.Box3().setFromObject(citadel),size=new THREE.Vector3();bounds.getSize(size);
      const scale=95/Math.max(size.x,size.z,1);citadel.scale.setScalar(scale);
      citadel.updateMatrixWorld(true);const center=new THREE.Box3().setFromObject(citadel).getCenter(new THREE.Vector3());
      citadel.position.x+=-150-center.x;citadel.position.y+=-5-center.y;citadel.position.z+=-55-center.z;
      citadel.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
      root.add(citadel);
    }).catch(error=>console.warn('NeonKart: ciudadela infernal',error)),
  ]);
  return {root,cameraSolids:gantry.solids,colliders:[],buildings:[],ready,volcanic,
    update(time,racing,_position,countdown=null){
      gantry.update(time,racing,countdown);
      volcanic.time.value=time;
      if(_position){
        embers.position.set(_position.x,0,_position.z);
        fireLight.position.set(_position.x+13,1.5,_position.z-7);
        fireLight.intensity=88+Math.sin(time*2.3)*7;
        // Follow a quantized shadow tile to keep nearby contact shadows crisp.
        const x=Math.round(_position.x*8)/8,z=Math.round(_position.z*8)/8;
        sun.position.set(x-28,55,z+18);sun.target.position.set(x,0,z);sun.target.updateMatrixWorld();
      }
    },
    dispose(){alive=false;root.removeFromParent();for(const light of lights)light.removeFromParent();
      scene.background=previousBackground;scene.fog=previousFog;scene.environment=previousEnvironment;
      scene.backgroundIntensity=previousIntensity;scene.environmentIntensity=previousEnvIntensity;
      sun.target.removeFromParent();sun.shadow.dispose();
      root.traverse(o=>{if(o.geometry)resources.add(o.geometry);
        if(o.material)for(const m of [].concat(o.material))materials.add(m);});
      for(const m of materials){for(const value of Object.values(m))if(value?.isTexture)textureResources.add(value);m.dispose();}
      for(const g of resources)g.dispose();for(const t of textureResources)t.dispose();
    },
  };
}
