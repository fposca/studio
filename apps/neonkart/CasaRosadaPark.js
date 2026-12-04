import * as THREE from 'three';
import { createJacarandas } from './Jacarandas.js';
import { createCasaRosadaMonument } from './CasaRosadaMonument.js';

export function createCasaRosadaPark({ root, geo, mat, textures, box, pillar, surfaces, mobile = false }) {
  const park = new THREE.Group(); park.name = 'Plaza de Mayo / jardines y arbolado'; root.add(park);
  let seed = 52651;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function map(size, draw, color = true) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
    draw(canvas.getContext('2d'),size);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.anisotropy = 8; textures.add(texture); return texture;
  }
  const leaves = map(512,(c)=>{
    c.lineCap='round';
    for(let branch=0;branch<15;branch++) {
      const a=branch/15*Math.PI*2, length=115+random()*100;
      const endX=256+Math.cos(a)*length,endY=260+Math.sin(a)*length*.9;
      c.strokeStyle='#574e36';c.lineWidth=2.6;c.beginPath();c.moveTo(256,320);c.quadraticCurveTo(256,260,endX,endY);c.stroke();
      for(let i=1;i<=10;i++) for(const side of [-1,1]) {
        const t=i/10, x=256+(endX-256)*t+Math.sin(a)*side*10, y=260+(endY-260)*t-Math.cos(a)*side*10;
        c.save();c.translate(x,y);c.rotate(a+side*.72);
        const radius=7+random()*5, gradient=c.createLinearGradient(-radius,0,radius,0);
        gradient.addColorStop(0,'#304f29');gradient.addColorStop(.48,side>0?'#7e9b48':'#618a3c');gradient.addColorStop(1,'#3c632e');
        c.fillStyle=gradient;c.beginPath();c.ellipse(0,0,radius*.63,radius*1.5,0,0,Math.PI*2);c.fill();
        c.strokeStyle='#a8b66c6b';c.lineWidth=.6;c.beginPath();c.moveTo(0,-radius*1.3);c.lineTo(0,radius*1.3);c.stroke();
        for(let vein=-2;vein<=2;vein++){c.beginPath();c.moveTo(0,vein*3);c.lineTo(radius*.42,vein*3-3);c.moveTo(0,vein*3);c.lineTo(-radius*.42,vein*3-3);c.stroke();}
        c.restore();
      }
    }
  });
  const lawnMap = map(512,(c,size)=>{
    c.fillStyle='#697c43';c.fillRect(0,0,size,size);
    for(let i=0;i<39000;i++) {
      const x=random()*size,y=random()*size, angle=random()*6.28,length=1+random()*5;
      c.strokeStyle=['#344e32','#81934b','#a6aa62','#526c37','#738741'][i%5];c.lineWidth=.5+random();
      c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(angle)*length,y+Math.sin(angle)*length);c.stroke();
    }
  });
  lawnMap.wrapS=lawnMap.wrapT=THREE.RepeatWrapping;
  const lawn = mat(new THREE.MeshStandardMaterial({map:lawnMap,color:0xa2ad84,roughness:1}));
  lawn.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 parkLawnPosition;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
      vec4 lawnWorld=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        lawnWorld=instanceMatrix*lawnWorld;
      #endif
      parkLawnPosition=(modelMatrix*lawnWorld).xz;`);
    shader.fragmentShader=`varying vec2 parkLawnPosition;
      float lawnHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float lawnNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lawnHash(i),lawnHash(i+vec2(1.,0.)),f.x),mix(lawnHash(i+vec2(0.,1.)),lawnHash(i+1.),f.x),f.y);}
    `+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float variation=lawnNoise(parkLawnPosition*.19)*.16+lawnNoise(parkLawnPosition*.047)*.16;
      diffuseColor.rgb*=.86+variation;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,1.01,.85),smoothstep(.65,.88,lawnNoise(parkLawnPosition*.11))*.28);`);
  };
  lawn.customProgramCacheKey=()=> 'casa-rosada-lawn-v1';
  const soilMap = map(256,(c,size)=>{
    c.fillStyle='#514636';c.fillRect(0,0,size,size);
    for(let i=0;i<10000;i++){c.fillStyle=i%3?'#98856732':'#1f251d70';c.fillRect(random()*size,random()*size,1+random()*3,1+random()*2);}
  });soilMap.wrapS=soilMap.wrapT=THREE.RepeatWrapping;
  const soil = mat(new THREE.MeshStandardMaterial({map:soilMap,roughness:1}));soil.userData.tileSize=2;
  const iron = mat(new THREE.MeshStandardMaterial({color:0x2b3c39,metalness:.58,roughness:.57}));
  const woodMap = map(256,(c,size)=>{
    c.fillStyle='#a48454';c.fillRect(0,0,size,size);
    for(let i=0;i<600;i++) {const y=random()*size;c.strokeStyle=i%3?'#392b1e29':'#f2ddb633';c.lineWidth=.5+random();c.beginPath();c.moveTo(0,y);c.bezierCurveTo(80,y+random()*5,170,y-3,256,y);c.stroke();}
  });woodMap.wrapS=woodMap.wrapT=THREE.RepeatWrapping;
  const wood = mat(new THREE.MeshStandardMaterial({map:woodMap,color:0xc5a679,roughness:.78}));wood.userData.tileSize=2;
  const globe = mat(new THREE.MeshStandardMaterial({color:0xffe7b7,emissive:0xffb968,emissiveIntensity:1.2,roughness:.34,metalness:.08}));
  const flowersMap = map(256,(c)=>{
    for(let i=0;i<24;i++) {
      const x=25+random()*206,y=35+random()*145,r=15+random()*9;
      c.strokeStyle='#426531';c.lineWidth=3;c.beginPath();c.moveTo(x,252);c.quadraticCurveTo(x-7,190,x,y);c.stroke();
      c.fillStyle='#729749';c.beginPath();c.ellipse(x-8,y+38,13,4,-.65,0,6.28);c.fill();
      for(let j=0;j<7;j++) {const a=j/7*6.28;c.fillStyle=['#e6bc5c','#f3dfa3','#a85b4c'][i%3];c.beginPath();c.ellipse(x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.58,r*.5,r*.31,a,0,6.28);c.fill();}
      c.fillStyle='#79643c';c.beginPath();c.arc(x,y,r*.3,0,6.28);c.fill();
    }
  });
  const tuftMap = map(256,(c)=>{
    for(let i=0;i<65;i++) {
      const x=40+random()*176,tipX=x+(random()-.5)*70,tipY=20+random()*160;
      c.fillStyle=['#73884a','#a2a86a','#4b703b','#899b55'][i%4];c.beginPath();c.moveTo(x,256);c.quadraticCurveTo(x-10,150,tipX,tipY);c.quadraticCurveTo(x+2,180,x+4,256);c.fill();
    }
  });
  const windTime={value:0};
  function foliageMaterial(texture,name) {
    const material=mat(new THREE.MeshStandardMaterial({name,map:texture,alphaTest:.42,alphaToCoverage:true,side:THREE.DoubleSide,roughness:.96}));
    material.onBeforeCompile=shader=>{
      shader.uniforms.parkWind=windTime;
      shader.vertexShader='uniform float parkWind;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        #ifdef USE_INSTANCING
          float phase = instanceMatrix[3].x*.7 + instanceMatrix[3].z*.3;
          transformed.x += sin(parkWind*.9+phase)*.035*uv.y;
        #endif`);
    };
    material.customProgramCacheKey=()=> 'casa-rosada-park-wind-v1';return material;
  }
  const shrubMaterial=foliageMaterial(leaves,'Plaza / arbustos con hojas');
  const flowerMaterial=foliageMaterial(flowersMap,'Plaza / flores de los canteros');
  const tuftMaterial=foliageMaterial(tuftMap,'Plaza / pasto de borde');
  flowerMaterial.emissive.setHex(0xbc7b38);flowerMaterial.emissiveIntensity=.06;
  const plane=geo(new THREE.PlaneGeometry(1,1)), sphere=geo(new THREE.SphereGeometry(1,12,8));
  const batches=new Map(), temp=new THREE.Object3D(), fineMeshes=[];
  function add(g,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,fine=false) {
    const key=g.uuid+'/'+m.uuid+'/'+fine;
    if(!batches.has(key))batches.set(key,{g,m,fine,matrices:[]});
    temp.position.set(x,y,z);temp.scale.set(sx,sy,sz);temp.rotation.set(rx,ry,rz);temp.updateMatrix();batches.get(key).matrices.push(temp.matrix.clone());
  }
  const lawnGeo=geo(new THREE.PlaneGeometry(67,44).rotateX(-Math.PI/2));
  const lawnUv=lawnGeo.attributes.uv;
  for(let i=0;i<lawnUv.count;i++)lawnUv.setXY(i,lawnUv.getX(i)*67/3,lawnUv.getY(i)*44/3);
  const beds=[];
  for(const x of [-54,54])for(const z of [-44,25]) {
    beds.push({x,z,width:67,depth:44});
    box(soil,x,.015,z,67.7,.15,44.7);add(lawnGeo,lawn,x,.103,z,1,1,1);
    for(const side of [-1,1]) {
      box(surfaces.stone,x+side*33.7,.15,z,.32,.3,44.9);
      box(surfaces.stone,x,.15,z+side*22.3,67.7,.3,.32);
    }
    // Flower borders follow the central pedestrian promenade.
    const flowerZ=z+(z<0?17:-17);
    box(soil,x,.12,flowerZ,28,.12,3.2);
    for(const side of [-1,1])box(surfaces.stone,x,.21,flowerZ+side*1.72,29,.24,.22);
    for(let i=0;i<180;i++)add(plane,flowerMaterial,x-13+random()*26,.59,flowerZ+(random()-.5)*2.8,.8+random()*.45,.85,1,0,random()*6.28);
    for(let i=0;i<100;i++)add(plane,shrubMaterial,x-13+random()*26,.31,flowerZ+(random()-.5)*2.8,.8,.35,1,-.25,random()*6.28);
    for(const side of [-1,1]) {
      const bushX=x+side*17;
      for(let j=0;j<4;j++) {
        const bushZ=flowerZ-2.3+j*1.45;
        for(let k=0;k<24;k++) {
          const a=random()*6.28,r=Math.sqrt(random())*.85;
          add(plane,shrubMaterial,bushX+Math.cos(a)*r,.55+random()*.65,bushZ+Math.sin(a)*r,1,1,1,(random()-.5)*1.7,random()*6.28,random()*6.28);
        }
      }
    }
    for(let i=0;i<400;i++) {
      const side=i%2?1:-1, px=x+(i%4<2?side*(32.2-random()*.8):(random()-.5)*64);
      const pz=z+(i%4<2?(random()-.5)*42:side*(20.9-random()*.7));
      const tx=i>220?x+(random()-.5)*64:px,tz=i>220?z+(random()-.5)*41:pz;
      add(plane,tuftMaterial,tx,.23,tz,.35+random()*.35,.23+random()*.18,1,0,random()*6.28,0,true);
    }
  }
  const treeSites=[];
  for(const x of [-73,-36,36,73])for(const z of [-53,-31,14,36])treeSites.push([x,z,1.15+random()*.25]);
  const trees=createJacarandas(park,treeSites,{name:'Plaza de Mayo / copas verdes',foliageMap:leaves,treeGrates:false,fallenLeaves:false,barkColor:0xe1d4bd,radialSegments:mobile?7:14,rootSpread:.5,rootFlareHeight:.65,simple:mobile});

  function bench(x,z,angle=0) {
    const b=(m,px,y,pz,w,h,d)=>box(m,x+px*Math.cos(angle)+pz*Math.sin(angle),y,z-px*Math.sin(angle)+pz*Math.cos(angle),w,h,d,angle);
    for(const side of [-1,1]) {
      b(iron,side*1.13,.38,0,.13,.76,.75);b(iron,side*1.13,.07,0,.35,.1,.94);
      b(iron,side*1.13,1.05,.32,.12,1.1,.14);b(iron,side*1.33,.95,-.03,.1,.12,.85);
      b(iron,side*1.33,.8,-.35,.1,.4,.1);
    }
    for(let i=0;i<5;i++)b(wood,0,.76,-.38+i*.17,3,.12,.145);
    for(let i=0;i<4;i++)b(wood,0,.96+i*.18,.38,3,.14,.1);
    for(const side of [-1,1])for(let i=0;i<4;i++)add(sphere,iron,x+side*1.1*Math.cos(angle)+.32*Math.sin(angle),.96+i*.18,z-side*1.1*Math.sin(angle)+.32*Math.cos(angle),.025,.025,.025);
  }
  for(const x of [-69,-40,40,69]){bench(x,-18,0);bench(x,-2,Math.PI);}
  for(const x of [-18,18])for(const z of [-52,33])bench(x,z,x<0?Math.PI/2:-Math.PI/2);

  // Ornate street lamps with opal globes that glow after dark.
  for(const x of [-82,-44,44,82])for(const z of [-73,46]) {
    pillar(iron,x,.35,z,.29,.7);pillar(iron,x,3.7,z,.11,6.6);
    for(const y of [.8,1.1,5.9,6.3])pillar(surfaces.stone,x,y,z,.17,.13);
    box(iron,x,6.7,z,2.3,.1,.1);
    for(const side of [-1,0,1]) {
      const y=side===0?7.2:6.7;
      pillar(iron,x+side*1.1,y-.18,z,.08,.6);
      add(sphere,globe,x+side*1.1,y+.25,z,.28,.4,.28);
      pillar(iron,x+side*1.1,y+.67,z,.15,.12);
      add(sphere,iron,x+side*1.1,y+.8,z,.06,.15,.06);
    }
  }
  const monument=createCasaRosadaMonument({root:park,geo,mat,textures,box,pillar,surfaces,mobile});
  for(const {g,m,fine,matrices}of batches.values()) {
    const mesh=new THREE.InstancedMesh(g,m,matrices.length);mesh.name=m.name||'Plaza / detalles repetidos';
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));mesh.instanceMatrix.needsUpdate=true;
    mesh.receiveShadow=true;mesh.castShadow=m===iron;park.add(mesh);
    if(fine){mesh.userData.sceneryManaged=true;fineMeshes.push(mesh);}
  }
  park.userData.bedCount=beds.length;park.userData.treeCount=trees.trees.length;
  return {root:park,solids:[...trees.solids,...monument.solids],
    update(time){trees.update(time);windTime.value=time;},
    setQuality(tier){for(const mesh of fineMeshes)mesh.visible=tier!=='low';},
  };
}
