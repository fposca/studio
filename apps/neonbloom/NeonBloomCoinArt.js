import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { weaponReflectionMap } from '../neonkart/kartWeaponMaterials.js';

// A single shared minting pattern and reflection map serve every coin.
export function createBloomCoinArt(){
  const resources=new Set(),keep=value=>(resources.add(value),value);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');c.fillStyle='#edd9a5';c.fillRect(0,0,512,512);
  let seed=239;
  for(let i=0;i<2600;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=(seed&511),y=(seed>>>9)&511;
    c.fillStyle=i%2?'#ffffff0b':'#42250909';c.fillRect(x,y,2+(i%7),1);
  }
  c.translate(256,256);
  for(const [r,width,color] of [[248,8,'#fff4bf'],[239,4,'#70501e'],[230,2,'#f4dda3'],[191,3,'#88703e'],[185,2,'#f8e6b7']]){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
  }
  for(let i=0;i<48;i++){
    const a=i*Math.PI*2/48;c.save();c.rotate(a);c.fillStyle='#fff0bc';c.fillRect(-1.5,-223,3,i%4===0?13:7);c.restore();
  }
  c.textAlign='center';c.textBaseline='middle';c.font='900 17px Arial';c.fillStyle='#725020';
  // Small stamped legends sit inside the rim; the main N is actual raised metal.
  for(const [text,r,start,step] of [['NEONBOY',210,-.38,.126],['UNIVERSE',205,Math.PI+.45,-.128]]){
    [...text].forEach((letter,i)=>{c.save();c.rotate(start+i*step);c.translate(0,-r);c.fillText(letter,0,0);c.restore();});
  }
  for(const x of [-161,161]){c.fillStyle='#ffefb0';c.beginPath();c.moveTo(x, -8);c.lineTo(x+8,0);c.lineTo(x,8);c.lineTo(x-8,0);c.closePath();c.fill();}
  const faceTexture=keep(new THREE.CanvasTexture(canvas));faceTexture.colorSpace=THREE.SRGBColorSpace;faceTexture.anisotropy=4;
  const envMap=weaponReflectionMap(keep);
  const bodyMaterial=keep(new THREE.MeshStandardMaterial({color:0xe0a336,metalness:.76,roughness:.25,envMap,envMapIntensity:1.35,emissive:0xc97413,emissiveIntensity:.2}));
  const faceMaterial=keep(new THREE.MeshStandardMaterial({color:0xffd477,map:faceTexture,bumpMap:faceTexture,bumpScale:.004,metalness:.48,roughness:.35,envMap,envMapIntensity:.95,emissive:0xe99b26,emissiveIntensity:.32}));
  const reliefMaterial=keep(new THREE.MeshStandardMaterial({color:0xffdc6e,metalness:.72,roughness:.19,envMap,envMapIntensity:1.6,emissive:0xe6a126,emissiveIntensity:.25}));
  const profile=[[0,-.068],[.61,-.068],[.655,-.046],[.67,-.02],[.67,.02],[.655,.046],[.61,.068],[0,.068]];
  const bodyGeometry=keep(new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),40));bodyGeometry.rotateX(Math.PI/2);
  const front=new THREE.CircleGeometry(.598,40),back=front.clone();front.translate(0,0,.069);back.rotateY(Math.PI);back.translate(0,0,-.069);
  const faceGeometry=keep(mergeGeometries([front,back]));front.dispose();back.dispose();
  const parts=[],add=g=>{const part=g.index?g.toNonIndexed():g;parts.push(part);if(part!==g)g.dispose();};
  const shape=new THREE.Shape(),points=[[-.228,-.28],[-.228,.28],[-.101,.28],[.108,-.075],[.108,.28],[.228,.28],[.228,-.28],[.1,-.28],[-.108,.075],[-.108,-.28]];
  shape.moveTo(...points[0]);for(const point of points.slice(1))shape.lineTo(...point);shape.closePath();
  for(const side of [-1,1]){
    const n=new THREE.ExtrudeGeometry(shape,{depth:.028,bevelEnabled:true,bevelSize:.009,bevelThickness:.008,bevelSegments:1,steps:1});
    n.translate(0,0,.075);if(side<0)n.rotateY(Math.PI);add(n);
    const rim=new THREE.TorusGeometry(.622,.017,4,40);rim.translate(0,0,side*.06);add(rim);
  }
  for(let i=0;i<28;i++){
    const a=i*Math.PI*2/28,g=new THREE.BoxGeometry(.009,.025,.066);
    g.translate(.667,0,0);g.rotateZ(a);add(g);
  }
  const reliefGeometry=keep(mergeGeometries(parts));parts.forEach(g=>g.dispose());
  const ringGeometry=keep(new THREE.PlaneGeometry(1.9,1.9));ringGeometry.rotateX(-Math.PI/2);
  const ringMaterial=keep(new THREE.ShaderMaterial({
    uniforms:{time:{value:0}},transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float time;varying vec2 vUv;void main(){
      vec2 p=vUv*2.-1.;float r=length(p),a=atan(p.y,p.x);
      float line=1.-smoothstep(.012,.034,abs(r-.75));
      float dashes=smoothstep(.25,.65,sin(a*8.+time*.8));
      float glow=exp(-pow((r-.75)*12.,2.))*.075;
      float alpha=line*(.14+.2*dashes)+glow;
      if(alpha<.004)discard;gl_FragColor=vec4(vec3(1.,.71,.26),alpha);
    }`,
  }));
  return {bodyGeometry,faceGeometry,reliefGeometry,ringGeometry,bodyMaterial,faceMaterial,reliefMaterial,ringMaterial,faceTexture,dispose(){for(const resource of resources)resource.dispose();}};
}
