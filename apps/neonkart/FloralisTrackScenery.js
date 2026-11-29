import * as THREE from 'three';
import { sampleTrack, nearestTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';
import { createJacarandas } from './Jacarandas.js';
import { buildFloralisSkyline, buildLawFaculty } from './FloralisArchitecture.js';
import { buildFloralisStart } from './FloralisStart.js';
import { createFloralisWeather, floralisStormSky, floralisWetRoughness } from './FloralisWeather.js';
import { floralisPaving, floralisSteel, floralisWaterNormals, buildFloralisFlower, buildFloralisFence, createFloralisReflection } from './FloralisDetails.js';

function ribbon(offset, width, y, tile = 4, segments = 540) {
  const positions = [], uv = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const { position, tangent } = sampleTrack(i / segments);
    for (const side of [-1, 1]) {
      const lane = offset + side * width / 2;
      positions.push(position.x + tangent.z * lane, y, position.z - tangent.x * lane);
      uv.push(side < 0 ? 0 : width / tile, i / segments * TRACK_LENGTH / tile);
    }
    if (i < segments) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals(); return geometry;
}

export function createFloralisTrackScenery(scene, renderer) {
  const root = new THREE.Group(); root.name = 'NeonKart / Floralis Genérica y Facultad de Derecho'; scene.add(root);
  const previous = { background: scene.background, backgroundIntensity: scene.backgroundIntensity, environment: scene.environment, environmentIntensity: scene.environmentIntensity, fog: scene.fog };
  const geometries = new Set(), materials = new Set(), textures = new Set(), lights = [], pending = [], reflectionTargets = [];
  let alive = true, sculptureReflection = null;
  const geo = g => (geometries.add(g), g), mat = m => (materials.add(m), m);
  function load(url) {
    let texture;
    pending.push(new Promise(resolve => {
      texture = new THREE.TextureLoader().load(url.href, t => { if (!alive) t.dispose(); resolve(); }, undefined, resolve);
    }));
    texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8; textures.add(texture); return texture;
  }
  function canvas(w, h, paint, srgb = true) {
    const el = document.createElement('canvas'); el.width = w; el.height = h; paint(el.getContext('2d'), w, h);
    const texture = new THREE.CanvasTexture(el); texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; texture.anisotropy = 4;
    textures.add(texture); return texture;
  }
  const stoneMap = load(new URL('./assets/recoleta-stone-v1.webp', import.meta.url));
  const sky = floralisStormSky(canvas); sky.mapping = THREE.EquirectangularReflectionMapping;
  scene.background = sky; scene.backgroundIntensity = 1; scene.environment = sky; scene.environmentIntensity = .9;
  scene.fog = new THREE.Fog(0x101e32, 180, 420);
  let seed = 241;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const paving=floralisPaving(canvas),metal=floralisSteel(canvas),waterNormals=floralisWaterNormals(canvas);
  waterNormals.repeat.set(6,6);
  const grassMap = canvas(512,512,(c,w,h) => {
    c.fillStyle='#9bac83';c.fillRect(0,0,w,h);
    for(let i=0;i<40000;i++){
      const v=70+Math.floor(rand()*70);c.fillStyle=`rgba(${v-22},${v+18},${v-31},.17)`;
      const x=rand()*w,y=rand()*h;c.fillRect(x,y,1+rand()*2,1+rand()*5);
    }
  });
  const lawnTexture=grassMap.clone();lawnTexture.repeat.set(100,100);textures.add(lawnTexture);
  const dark=mat(new THREE.MeshStandardMaterial({color:0x26313b,roughness:.8,metalness:.24}));
  const wetRoughness=floralisWetRoughness(canvas);
  const road=mat(new THREE.MeshPhysicalMaterial({map:paving.map,bumpMap:paving.bump,bumpScale:.024,color:0x75848e,roughness:.46,roughnessMap:wetRoughness,metalness:.16,clearcoat:.9,clearcoatRoughness:.16,side:THREE.DoubleSide}));
  const stone=mat(new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.035,color:0xd9d0bf,roughness:.83,side:THREE.DoubleSide}));
  const marble=mat(new THREE.MeshStandardMaterial({map:stoneMap,bumpMap:stoneMap,bumpScale:.025,color:0xeae5d7,roughness:.7}));
  const lawn=mat(new THREE.MeshStandardMaterial({map:lawnTexture,color:0x9dbc89,roughness:1}));
  const white=mat(new THREE.MeshStandardMaterial({color:0xe7ecdd,roughness:.9}));
  const flower=mat(new THREE.MeshPhysicalMaterial({map:metal.map,roughnessMap:metal.roughness,color:0xe4ecef,metalness:.92,roughness:.85,side:THREE.FrontSide,envMapIntensity:1.2,clearcoat:.15,clearcoatRoughness:.18}));
  const flowerInside=mat(new THREE.MeshPhysicalMaterial({map:metal.map,roughnessMap:metal.roughness,color:0xd1dce0,metalness:.94,roughness:.88,side:THREE.BackSide,envMapIntensity:1.2}));
  const flowerEdge=mat(new THREE.MeshStandardMaterial({color:0x89999b,metalness:.82,roughness:.29}));
  const steel=mat(new THREE.MeshStandardMaterial({color:0x5b6c73,metalness:.88,roughness:.35}));
  const water=mat(new THREE.MeshPhysicalMaterial({color:0x91b6ba,metalness:.92,roughness:.12,normalMap:waterNormals,normalScale:new THREE.Vector2(.12,.12),side:THREE.DoubleSide,envMapIntensity:1.3}));
  const awning=mat(new THREE.MeshStandardMaterial({color:0x24634e,roughness:.9,side:THREE.DoubleSide}));
  const hedge=mat(new THREE.MeshStandardMaterial({color:0x496e3b,roughness:1}));
  const leaf=mat(new THREE.MeshStandardMaterial({color:0x468048,roughness:.95}));
  const purple=mat(new THREE.MeshStandardMaterial({color:0x8656b5,roughness:.89}));
  const lilac=mat(new THREE.MeshStandardMaterial({color:0xad79cc,roughness:.91}));
  const trunk=mat(new THREE.MeshStandardMaterial({color:0x5c5144,roughness:1}));
  const gold=mat(new THREE.MeshStandardMaterial({color:0xd7ba6f,metalness:.35,roughness:.6}));
  const lightMat=mat(new THREE.MeshBasicMaterial({color:0xffffdc,toneMapped:false}));
  const glowMap=canvas(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    g.addColorStop(0,'#ffe8bf8c');g.addColorStop(.3,'#ffe8bf38');g.addColorStop(1,'#ffe8bf00');c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const lampPool=mat(new THREE.MeshBasicMaterial({map:glowMap,color:0xffe1a4,transparent:true,opacity:.32,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  const box=geo(new THREE.BoxGeometry(1,1,1)),plane=geo(new THREE.PlaneGeometry(1,1));
  const cylinder=geo(new THREE.CylinderGeometry(1,1,1,12)),sphere=geo(new THREE.IcosahedronGeometry(1,1));
  const foliage=geo(new THREE.IcosahedronGeometry(1,1)),cone=geo(new THREE.ConeGeometry(1,1,8));
  const batches=new Map(),p=new THREE.Object3D();
  function instanceMatrix(g,m,matrix) {
    const key=g.uuid+'/'+m.uuid;if(!batches.has(key))batches.set(key,{g,m,matrices:[]});
    batches.get(key).matrices.push(matrix.clone());
  }
  function instance(g,m,x,y,z,sx=1,sy=1,sz=1,ry=0,rx=0,rz=0) {
    p.position.set(x,y,z);p.rotation.set(rx,ry,rz);p.scale.set(sx,sy,sz);p.updateMatrix();instanceMatrix(g,m,p.matrix);
  }
  const axis=new THREE.Vector3(0,1,0),delta=new THREE.Vector3();
  function beam(material,from,to,width){
    delta.subVectors(to,from);const length=delta.length();p.position.copy(from).add(to).multiplyScalar(.5);
    p.quaternion.setFromUnitVectors(axis,delta.normalize());p.scale.set(width,length,width);p.updateMatrix();instanceMatrix(box,material,p.matrix);
  }
  const block=(m,x,y,z,w,h,d)=>instance(box,m,x,y,z,w,h,d);
  function mesh(g,m,name,parent=root) {geo(g);const o=new THREE.Mesh(g,m);o.name=name;o.receiveShadow=true;parent.add(o);return o;}
  function circle(radius,material,x,z,y=.01,segments=96) {
    const o=mesh(new THREE.CircleGeometry(radius,segments),material,'Floralis / superficie circular');
    o.rotation.x=-Math.PI/2;o.position.set(x,y,z);return o;
  }
  const ground=mesh(new THREE.PlaneGeometry(600,600),lawn,'Parque de las Naciones Unidas');ground.rotation.x=-Math.PI/2;ground.position.y=-.22;
  mesh(ribbon(0,TRACK_WIDTH,-.035),road,'Circuito alrededor de la Floralis');
  const sidewalk=mat(new THREE.MeshStandardMaterial({map:paving.map,bumpMap:paving.bump,bumpScale:.036,color:0x939ea1,roughness:.45,side:THREE.DoubleSide}));
  for(const side of [-1,1]){
    mesh(ribbon(side*(TRACK_WIDTH/2+1.8),3.6,.005,3.2),sidewalk,'Vereda del parque');
    mesh(ribbon(side*(TRACK_WIDTH/2+.16),.32,.055),stone,'Cordón de piedra');
    mesh(ribbon(side*(TRACK_WIDTH/2-.7),.09,.008),white,'Línea de borde');
  }
  const count=Math.floor(TRACK_LENGTH/2.2);
  for(let i=0;i<count;i++){
    const at=sampleTrack(i/count);
    if(i%4===0)instance(box,white,at.position.x,.005,at.position.z,.09,.012,1.55,at.heading);
    for(const side of [-1,1]){
      const outer=sampleTrack(i/count,side*(TRACK_WIDTH/2+.16));
      instance(box,stone,outer.position.x,.055,outer.position.z,.32,.14,TRACK_LENGTH/count-.05,outer.heading);
      if(i%10===0){
        const drain=sampleTrack(i/count,side*(TRACK_WIDTH/2-.3));
        instance(box,dark,drain.position.x,.012,drain.position.z,.47,.02,.94,drain.heading);
        for(let j=0;j<6;j++){
          const grate=sampleTrack(i/count+(j-2.5)*.14/TRACK_LENGTH,side*(TRACK_WIDTH/2-.3));
          instance(box,steel,grate.position.x,.026,grate.position.z,.44,.02,.035,grate.heading);
        }
      }
      if(i%15===0){
        const bollard=sampleTrack(i/count,side*(TRACK_WIDTH/2+1.05));
        instance(cylinder,steel,bollard.position.x,.42,bollard.position.z,.12,.83,.12);
        instance(sphere,lightMat,bollard.position.x,.88,bollard.position.z,.16,.11,.16);
        instance(plane,lampPool,bollard.position.x,.025,bollard.position.z,9,9,1,0,-Math.PI/2);
      }
    }
  }

  // The six rounded steel petals and the reflecting pool anchor the park.
  const flowerX=-160,flowerZ=-160;
  const promenade = circle(43,sidewalk,flowerX,flowerZ,-.07);
  const promenadeUV = promenade.geometry.attributes.uv;
  for(let i=0;i<promenadeUV.count;i++) promenadeUV.setXY(i,promenadeUV.getX(i)*21.5,promenadeUV.getY(i)*21.5);
  circle(34.3,marble,flowerX,flowerZ,.05);
  const pool=circle(32.7,water,flowerX,flowerZ,.13);pool.renderOrder=2;
  const lip=mesh(new THREE.TorusGeometry(33.55,.34,10,128),marble,'Borde de piedra del espejo de agua');lip.rotation.x=Math.PI/2;lip.position.set(flowerX,.29,flowerZ);
  const innerLip=mesh(new THREE.TorusGeometry(32.95,.085,5,128),dark,'Junta interior de la fuente');innerLip.rotation.x=Math.PI/2;innerLip.position.set(flowerX,.19,flowerZ);
  instance(cylinder,marble,flowerX,.32,flowerZ,2.05,.55,2.05);
  const sculpture=buildFloralisFlower({root,geo,mesh,flower,flowerInside,flowerEdge,steel,x:flowerX,z:flowerZ});
  for(let i=0;i<68;i++){
    const a=i*Math.PI*2/68;instance(box,dark,flowerX+Math.sin(a)*33.75,.3,flowerZ+Math.cos(a)*33.75,.026,.018,.65,a);
  }
  const ripples=[];
  for(let i=0;i<3;i++){
    const ring=mesh(new THREE.TorusGeometry(4+i*7,.019,3,72),mat(new THREE.MeshBasicMaterial({color:0xc6dcd5,transparent:true,opacity:.06,depthWrite:false})),'Ondas suaves del espejo de agua');
    ring.rotation.x=Math.PI/2;ring.position.set(flowerX,.17+i*.002,flowerZ);ring.renderOrder=3;ripples.push(ring);
  }
  buildFloralisFence({instance,beam,mesh,box,cylinder,cone,steel,stone,pavement:sidewalk,x:flowerX,z:flowerZ});
  buildLawFaculty({geo,instance,instanceMatrix,block,beam,mesh,box,plane,cylinder,stone,marble,dark,steel,green:awning,canvas,mat});

  // Lawns, planted beds, jacarandas and benches; leave the sculpture and sightlines open.
  for(const radius of [42.5]){
    const ring=mesh(new THREE.RingGeometry(radius-.25,radius+.25,80),stone,'Camino curvo de la plaza');
    ring.rotation.x=-Math.PI/2;ring.position.set(flowerX,-.07,flowerZ);
  }
  for(let i=0;i<34;i++){
    const angle=i*Math.PI*2/34,r=47+(i%3)*8;
    const x=flowerX+Math.sin(angle)*r,z=flowerZ+Math.cos(angle)*r;
    if(nearestTrack(x,z).distance<TRACK_WIDTH/2+6)continue;
    instance(foliage,hedge,x,.62,z,1.8,.85,1.55);
    if(i%4===1){
      block(stone,x,.3,z,2.7,.14,.74);
      for(const sx of [-1,1])block(steel,x+sx*1.05,.21,z,.08,.46,.55);
    }
  }
  for(let i=0;i<20;i++){
    const a=i*Math.PI*2/20,rad=83;
    const x=Math.sin(a)*rad,z=flowerZ+Math.cos(a)*rad;
    if(z<-205 || nearestTrack(x,z).distance<TRACK_WIDTH/2+5)continue;
    instance(cylinder,steel,x,2.2,z,.1,4.4,.1);
    block(steel,x,4.42,z,1.4,.09,.08);
    instance(plane,lampPool,x,-.19,z,13,13,1,0,-Math.PI/2);
    for(const dx of [-.6,.6])instance(sphere,lightMat,x+dx,4.31,z,.18,.22,.18);
  }
  const treeSites=[];
  for(let i=2;i<Math.floor(TRACK_LENGTH/38);i++){
    const at=sampleTrack(i*38/TRACK_LENGTH,-(TRACK_WIDTH/2+27));
    const x=at.position.x,z=at.position.z;
    if(z<-151 || nearestTrack(x,z).distance<TRACK_WIDTH/2+10 || Math.hypot(x-flowerX,z-flowerZ)<47)continue;
    treeSites.push([x,z,1.12+(i%4)*.06]);
  }
  for(let i=0;i<13;i++){
    const a=i*2*Math.PI/13+.2,r=62+(i%2)*5;
    const x=flowerX+Math.sin(a)*r,z=flowerZ+Math.cos(a)*r;
    if(z<-215 || nearestTrack(x,z).distance<TRACK_WIDTH/2+9)continue;
    treeSites.push([x,z,1.08+(i%3)*.07]);
  }
  const jacarandas=createJacarandas(root,treeSites);
  for(const [x,z] of treeSites){
    instance(foliage,hedge,x+3.8,.48,z,1.4,.64,1.4);
    instance(foliage,hedge,x-3.8,.48,z,1.4,.64,1.4);
  }
  for(let i=0;i<26;i++){
    const a=i*2*Math.PI/26,r=29+i%3*7;
    const x=Math.sin(a)*r,z=Math.cos(a)*r+9;
    if(nearestTrack(x,z).distance<TRACK_WIDTH/2+7)continue;
    instance(foliage,hedge,x,.57,z,1.5,.78,1.6);
    if(i%4===0)instance(foliage,lilac,x,.92,z,.6,.45,.64);
  }

  // Detailed apartment facades, balconies and rooflines frame the monument.
  buildFloralisSkyline({instanceMatrix,box,plane,cylinder,cone,foliage,stone,dark,steel,canvas,mat});

  const {lamps,led:startLed}=buildFloralisStart({root,instanceMatrix,beam,box,plane,cylinder,sphere,geo,mesh,mat,canvas,stone,marble,steel,dark,white,gold});

  for(const [key,batch] of batches){
    const im=new THREE.InstancedMesh(batch.g,batch.m,batch.matrices.length);
    im.name='Floralis / repetición '+key;im.castShadow=Boolean(batch.g.userData.castShadow);im.receiveShadow=true;
    batch.matrices.forEach((matrix,i)=>im.setMatrixAt(i,matrix));im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();root.add(im);
  }
  batches.clear();
  const sun=new THREE.DirectionalLight(0x9fbfff,1.08);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  sun.shadow.bias=-.0002;sun.shadow.normalBias=.035;
  Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:260});sun.shadow.camera.updateProjectionMatrix();
  sun.position.set(flowerX-64,110,flowerZ+44);sun.target.position.set(flowerX,0,flowerZ);
  scene.add(sun,sun.target);lights.push(sun);
  const hemi=new THREE.HemisphereLight(0x9cbbe4,0x172433,.48);scene.add(hemi);lights.push(hemi);
  const monumentLight=new THREE.SpotLight(0xc7e8ff,2300,100,.75,.7,2);
  monumentLight.position.set(flowerX-18,26,flowerZ+32);monumentLight.target.position.set(flowerX,12,flowerZ);
  const facultyLight=new THREE.SpotLight(0xffd4a3,14000,180,1.04,.65,2);
  facultyLight.position.set(0,34,-123);facultyLight.target.position.set(0,14,-181);
  for(const lamp of [monumentLight,facultyLight]){scene.add(lamp,lamp.target);lights.push(lamp,lamp.target);}
  const weather=createFloralisWeather(scene,{geo,mat,lights});
  // Local reflections are captured once at load; driving does not render extra cameras.
  const ready=Promise.all(pending).then(async()=>{
    if(!alive)return;lawnTexture.needsUpdate=true;
    if(!renderer)return;
    const capture=(y)=>{
      const target=new THREE.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
      reflectionTargets.push(target);
      const camera=new THREE.CubeCamera(.25,260,target);camera.position.set(flowerX,y,flowerZ);camera.update(renderer,scene);return target.texture;
    };
    // Parallel shader compilation must finish before the reflection cubemap is baked.
    // An unfinished program otherwise leaves permanent black/missing reflections.
    const compileCamera=new THREE.PerspectiveCamera(90,1,.25,260);compileCamera.position.set(flowerX,9,flowerZ);
    const oldShadow=renderer.shadowMap.enabled;
    try{
      renderer.shadowMap.enabled=false;
      await renderer.compileAsync(scene,compileCamera);
      if(!alive)return;
      pool.visible=false;sculpture.visible=false;ripples.forEach(r=>r.visible=false);
      const metalReflection=capture(9);flower.envMap=flowerInside.envMap=metalReflection;flower.needsUpdate=flowerInside.needsUpdate=true;
      sculpture.visible=true;
      water.envMap=metalReflection;water.needsUpdate=true;
      sculptureReflection=createFloralisReflection(sculpture,root,metalReflection);
    }finally{pool.visible=true;sculpture.visible=true;ripples.forEach(r=>r.visible=true);renderer.shadowMap.enabled=oldShadow;}
  });
  return {root,cameraSolids:jacarandas.solids,colliders:[],buildings:[],ready,weather,
    setQuality(tier){weather.setQuality(tier);},
    reset(){weather.reset();},
    update(time,racing,position,countdown=null){
      for(const light of lamps){const waiting=countdown!==null,lit=waiting?light.userData.index<4-countdown:racing;
        light.material.color.setHex(lit?(waiting?0xff5545:0x8affb5):0x253743);}
      jacarandas.update(time);weather.update(time,position);
      sculptureReflection?.update(time);waterNormals.offset.set(time*.002,time*.0012);startLed.color.setRGB(.62+.04*Math.sin(time*1.4),.9,.85);
      for(let i=0;i<ripples.length;i++)ripples[i].material.opacity=.035+.025*Math.sin(time*1.2+i*1.7);
      if(position){sun.position.set(position.x-64,110,position.z+44);sun.target.position.copy(position);sun.target.updateMatrixWorld();}
    },
    dispose(){alive=false;weather.dispose();root.removeFromParent();lights.forEach(l=>l.removeFromParent());sun.target.removeFromParent();sun.shadow.dispose();
      root.traverse(o=>{
        if(o.isInstancedMesh)o.dispose();
        if(o.geometry)geometries.add(o.geometry);
        if(o.material)for(const material of [].concat(o.material)){
          materials.add(material);
          for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
        }
      });
      reflectionTargets.forEach(t=>{textures.delete(t.texture);t.dispose();});
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
      Object.assign(scene,previous);
    },
  };
}
