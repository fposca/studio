import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createChapter16SurfaceMaterials, structuralSteelUV } from "./chapter16Surfaces.js";

const TAU = Math.PI * 2;
const put = (parent, geometry, material, x=0, y=0, z=0) => {
  const object = new THREE.Mesh(geometry, material); object.position.set(x,y,z); parent.add(object); return object;
};
const block = (g,m,w,h,d,x=0,y=0,z=0,bevel=.025) => put(g,new RoundedBoxGeometry(w,h,d,1,Math.min(bevel,h/3,w/3,d/3)),m,x,y,z);
const pipe = (g,m,a,b,r=.025) => {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), delta = to.clone().sub(from);
  const object = put(g,new THREE.CylinderGeometry(r,r,delta.length(),6),m);
  object.position.copy(from).add(to).multiplyScalar(.5);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()); return object;
};
function bolt(g,m,x,y,z,r=.025) { return put(g,new THREE.CylinderGeometry(r,r,r*.55,6),m,x,y,z); }
function canvasTexture(paint, size=512, color=true) {
  const canvas=document.createElement("canvas"); canvas.width=canvas.height=size;
  paint(canvas.getContext("2d"),size);
  const texture=new THREE.CanvasTexture(canvas); texture.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping; texture.anisotropy=4; return texture;
}
function noise(c,size,strength=14) {
  let seed=1899;
  for(let i=0;i<20000;i++) { seed=(1664525*seed+1013904223)>>>0;
    c.fillStyle=i%2?`rgba(255,255,255,${strength/255})`:`rgba(0,0,0,${strength/255})`;
    c.fillRect(seed%size,(seed>>>12)%size,1+i%6,1);
  }
}
function normalFromHeight(texture, strength=2) {
  const c=texture.image.getContext("2d"),size=texture.image.width,data=c.getImageData(0,0,size,size).data;
  return canvasTexture((ctx)=>{
    const image=ctx.createImageData(size,size);
    const height=(x,y)=>data[(((y+size)%size)*size+(x+size)%size)*4]/255;
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const dx=(height(x-1,y)-height(x+1,y))*strength,dy=(height(x,y-1)-height(x,y+1))*strength;
      const l=Math.hypot(dx,dy,1),i=(y*size+x)*4;
      image.data[i]=(dx/l*.5+.5)*255; image.data[i+1]=(dy/l*.5+.5)*255; image.data[i+2]=(1/l*.5+.5)*255; image.data[i+3]=255;
    }
    ctx.putImageData(image,0,0);
  },size,false);
}

// Shared, deterministic PBR maps. Normal/roughness data use linear color space.
export function detailChapter16Materials(p) {
  const brushed=canvasTexture((c,s)=>{c.fillStyle="#a4adb6";c.fillRect(0,0,s,s);noise(c,s,24);
    for(let i=0;i<120;i++){c.fillStyle="#dae1e633";c.fillRect((i*97)%s,(i*71)%s,12+i%59,1);}
  });
  const rough=canvasTexture((c,s)=>{c.fillStyle="#a8a8a8";c.fillRect(0,0,s,s);noise(c,s,34);},256,false);
  const metalHeight=canvasTexture((c,s)=>{c.fillStyle="#808080";c.fillRect(0,0,s,s);noise(c,s,8);},256,false);
  const metalNormal=normalFromHeight(metalHeight,.65);metalHeight.dispose();
  for(const m of [p.dark,p.silver,p.brass]) {m.map=brushed;m.normalMap=metalNormal;m.normalScale.set(.25,.25);m.roughnessMap=rough;m.roughness=.8;}
  p.dark.color.setHex(0x36475b); p.silver.color.setHex(0x9daebf);p.brass.color.setHex(0xb39a71);
  p.surfaces=createChapter16SurfaceMaterials(p);
  const grilleHeight=canvasTexture((c,s)=>{c.fillStyle="#a0a0a0";c.fillRect(0,0,s,s);for(let y=0;y<s;y+=16)for(let x=0;x<s;x+=16){c.fillStyle="#161616";c.fillRect(x+3,y+3,10,10);}},256,false);
  const grille=canvasTexture((c,s)=>{c.fillStyle="#566979";c.fillRect(0,0,s,s);for(let y=0;y<s;y+=16)for(let x=0;x<s;x+=16){c.fillStyle="#080f18";c.fillRect(x+3,y+3,10,10);c.fillStyle="#9aa8b6";c.fillRect(x+2,y+2,11,1);}},256);
  p.grille=new THREE.MeshStandardMaterial({map:grille,normalMap:normalFromHeight(grilleHeight,2),roughnessMap:rough,roughness:.9,metalness:.6});grilleHeight.dispose();
  const rockMap=canvasTexture((c,s)=>{c.fillStyle="#36414c";c.fillRect(0,0,s,s);noise(c,s,55);
    for(let i=0;i<32;i++){c.strokeStyle=i%3?"#111d2999":"#87919866";c.lineWidth=1+i%4;c.beginPath();c.moveTo(i*79%s,i*43%s);c.lineTo((i*79+74)%s,(i*43+127)%s);c.stroke();}
  },256);
  p.rock=new THREE.MeshStandardMaterial({map:rockMap,bumpMap:rockMap,bumpScale:.065,roughness:.96,metalness:.12});
  p.rubber=new THREE.MeshStandardMaterial({color:0x101721,normalMap:metalNormal,roughness:.95,metalness:.08});
  const housingMap=canvasTexture((c,s)=>{
    c.fillStyle="#8c9daf";c.fillRect(0,0,s,s);noise(c,s,22);
    for(let i=0;i<220;i++){c.fillStyle=i%4?"#e7f4ff12":"#17243240";c.fillRect(i*71%s,i*199%s,4+i%47,1);}
    c.strokeStyle="#344655";c.lineWidth=5;c.strokeRect(16,16,s-32,s-32);
    c.strokeStyle="#d0dae4";c.lineWidth=2;c.strokeRect(19,19,s-38,s-38);
    for(const x of [32,s-32])for(const y of [32,s-32]){c.fillStyle="#132330";c.beginPath();c.arc(x,y,5,0,TAU);c.fill();c.fillStyle="#b4cad5";c.fillRect(x-3,y,6,1);}
    for(let i=0;i<18;i++){c.fillStyle="#c7d0d88c";c.fillRect(18+i*37%(s-36),17,3+i%5,2);}
  },1024);
  p.rackShell=new THREE.MeshStandardMaterial({color:0x7b93ac,map:housingMap,normalMap:metalNormal,normalScale:new THREE.Vector2(.4,.4),roughnessMap:rough,roughness:.65,metalness:.8});
  p.rackModule=p.rackShell.clone();p.rackModule.color.setHex(0x536c81);p.rackModule.roughness=.83;
  // The fragment map separates rough fractured stone from polished mineral seams.
  const fractureHeight=canvasTexture((c,s)=>{
    c.fillStyle="#858585";c.fillRect(0,0,s,s);noise(c,s,24);
    for(let i=0;i<16;i++){const x=(i*97)%s,y=(i*163)%s;c.strokeStyle="#303030";c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(x+45,y+25);c.lineTo(x+62,y+88);c.lineTo(x+112,y+124);c.stroke();}
  });
  const fractureMap=canvasTexture((c,s)=>{
    c.fillStyle="#667384";c.fillRect(0,0,s,s);noise(c,s,40);
    for(let i=0;i<80;i++){const x=i*79%s,y=i*137%s;c.fillStyle=i%3?"#a1b3c029":"#19283b55";c.beginPath();c.moveTo(x,y);c.lineTo(x+32,y-8);c.lineTo(x+59,y+11);c.lineTo(x+20,y+25);c.fill();}
    for(let i=0;i<16;i++){const x=i*97%s,y=i*163%s;c.strokeStyle="#132236";c.lineWidth=4;c.beginPath();c.moveTo(x,y);c.lineTo(x+45,y+25);c.lineTo(x+62,y+88);c.lineTo(x+112,y+124);c.stroke();c.strokeStyle="#acc6cd77";c.lineWidth=1;c.stroke();}
  });
  p.fragment=new THREE.MeshStandardMaterial({map:fractureMap,normalMap:normalFromHeight(fractureHeight,2.2),roughnessMap:rough,roughness:.88,metalness:.36,color:0xa1afc8});
  p.fragmentEdge=p.rackShell.clone();p.fragmentEdge.color.setHex(0x758ca7);p.fragmentEdge.roughness=.5;
  fractureHeight.dispose();
  p.lava=new THREE.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform float time;
      void main(){vec2 p=vUv*8.;float t=time*.2;float v=sin(p.x*2.+sin(p.y*3.+t))+cos(p.y*2.-sin(p.x*2.-t));
      float cracks=pow(1.-smoothstep(0.,.27,abs(v)),.65);float flow=.5+.5*sin(p.y*4.-p.x*3.+t);
      vec3 color=mix(vec3(.055,.025,.075),vec3(.46,.06,.22),flow*.6)+mix(vec3(.95,.2,.32),vec3(1.,.66,.34),flow)*cracks;
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
}
function panel(g,p,w,d,x,z,index) {
  const plate=block(g,index%7===0?p.plateAlt:p.floor,w,.1,d,x,-.025,z,.035);
  const uv=plate.geometry.attributes.uv,variant=(index*7+Math.floor(Math.abs(z)))%4,turn=index%3===0;
  // Four baked wear patterns in one atlas; rotated tiles avoid a cloned floor texture.
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    uv.setXY(i,((turn?1-u:u)+variant%2)*.5,((turn?1-v:v)+Math.floor(variant/2))*.5);
  }
  for(const dx of [-1,1])for(const dz of [-1,1])bolt(g,p.silver,x+dx*(w/2-.10),.033,z+dz*(d/2-.10),.022);
}
export function detailChapter16Decks(g,p) {
  // Beveled walkable plates and an exposed support frame sit on the original floor footprint.
  for(const [width,depth,center] of [[4.2,15.5,14.1],[12.8,22,-4.7]]){
    const cols=width<5?2:6,rows=Math.round(depth/2.2),cw=(width-.65)/cols,rd=depth/rows;
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)panel(g,p,cw-.035,rd-.045,(c-(cols-1)/2)*cw,center-depth/2+(r+.5)*rd,r*cols+c);
    for(const side of [-1,1]){
      const x=side*(width/2-.12);
      block(g,p.dark,.32,.65,depth,x,-.64,center);
      block(g,p.silver,.36,.07,depth,x,-.94,center);
      pipe(g,p.brass,[x,-.55,center-depth/2],[x,-.55,center+depth/2],.038);
      for(let z=center-depth/2+.65;z<center+depth/2;z+=1.5){
        block(g,p.grille,.025,.30,1.20,x+side*.18,-.71,z);
        block(g,p.silver,.43,.72,.10,x,-.56,z-.62);
        pipe(g,p.silver,[x+side*.2,-.35,z-.56],[x+side*.2,-.85,z+.56],.035);
      }
      // Narrow service channels and visible ribs break up the uninterrupted slab.
      block(g,p.grille,.18,.04,depth-.25,side*(width/2-.36),.003,center);
    }
    for(let z=center-depth/2+.8;z<center+depth/2;z+=3.1)block(g,p.dark,width-.4,.27,.2,0,-.78,z);
  }
  // Arena plates follow its circular footprint; no rectangular corners overhang the void.
  for(let row=-4;row<=4;row++)for(let col=-4;col<=4;col++){
    const x=col*2.05,z=row*2.05;if(Math.hypot(Math.abs(x)+1,Math.abs(z)+1)>10.25)continue;
    panel(g,p,2.015,2.015,x,z-25,(row+4)*9+col+4);
  }
  put(g,new THREE.CylinderGeometry(12.05,11.75,.55,64),p.dark,0,-.99,-25);
  for(let i=0;i<48;i++){
    const a=i*TAU/48,x=Math.sin(a)*12.03,z=-25+Math.cos(a)*12.03;
    const cover=block(g,i%4?p.grille:p.silver,1.25,.42,.09,x,-.65,z);cover.rotation.y=a;
    const rib=block(g,p.brass,.12,.86,.18,Math.sin(a)*12.09,-.64,-25+Math.cos(a)*12.09);rib.rotation.y=a;
  }
  for(let i=0;i<24;i++){
    const sector=put(g,new THREE.RingGeometry(10.38,11.63,4,1,i*TAU/24+.008,TAU/24-.016),i%2?p.plateAlt:p.floor,0,.008,-25);sector.rotation.x=-Math.PI/2;
    const position=sector.geometry.attributes.position,uv=sector.geometry.attributes.uv;
    for(let v=0;v<uv.count;v++)uv.setXY(v,position.getX(v)/4,position.getY(v)/4);
  }
}
export function detailChapter16Memory(g,kind,p){
  block(g,p.floor,3.05,.08,2.04,0,.145,0,.025);
  for(const side of [-1,1]){
    block(g,p.grille,2.92,.20,.025,0,-.19,side*1.12);
    block(g,p.silver,3.12,.055,.06,0,-.33,side*1.10);
    for(let x=-1.35;x<1.5;x+=.45){block(g,p.brass,.08,.36,.10,x,-.10,side*1.13);bolt(g,p.silver,x,.20,side*.94);}
    block(g,p.dark,.10,.19,1.92,side*1.5,.24,0);
    pipe(g,p.brass,[side*1.35,-.2,-.85],[side*1.35,-.2,.85],.04);
  }
  for(const x of [-.95,.95]){put(g,new THREE.CylinderGeometry(.26,.34,.24,12),p.dark,x,-.48,0);put(g,new THREE.TorusGeometry(.25,.023,6,24),p.cyan,x,-.49,.02).rotation.x=Math.PI/2;}
  if(kind==='panel'){
    for(let i=0;i<3;i++){const x=-.5+i*.5;const cable=new THREE.CatmullRomCurve3([new THREE.Vector3(x,.45,-.25),new THREE.Vector3(x+.17,.35,-.62),new THREE.Vector3(x+.25,.20,-.88)]);put(g,new THREE.TubeGeometry(cable,10,.027,5,false),i%2?p.brass:p.rubber);}
  }else if(kind==='console'){
    block(g,p.grille,2.3,.22,.025,0,.35,-.64);
    for(const x of [-1.18,1.18])for(const z of [-.55,.55])bolt(g,p.silver,x,.57,z);
    for(let i=0;i<10;i++){const x=-1.1+i*.24;for(let j=0;j<5;j++)block(g,p.dark,.065,.008,.008,x-.065,.565,.05+j*.09);}
  }else if(kind==='column'){
    for(const x of [-.72,.72]){for(const y of [.35,1.1,1.85,2.48])put(g,new THREE.TorusGeometry(.25,.035,6,24),p.brass,x,y).rotation.x=Math.PI/2;
      block(g,p.rock,.67,.17,.67,x,.26);}
  }else if(kind==='vinyl'){
    block(g,p.dark,1.4,.12,.5,0,.24,-.08);block(g,p.brass,1.25,.025,.40,0,.315,-.08);
    for(let i=0;i<5;i++){const a=i*TAU/5;pipe(g,p.silver,[0,1.23,.055],[Math.sin(a)*.21,1.23+Math.cos(a)*.21,.055],.004);}
  }else if(kind==='sign'){
    block(g,p.grille,2.55,.8,.025,0,1.67,-.11);
    for(const x of [-.92,.92]){block(g,p.dark,.4,.10,.4,x,.22);for(const dx of [-.13,.13])bolt(g,p.brass,x+dx,.28,.12);}
    for(const y of [1.10,2.24])block(g,p.silver,2.7,.035,.24,0,y);
  }
}

export function columnSteelCylinder(top,bottom,height,segments=24){
  const geometry=new THREE.CylinderGeometry(top,bottom,height,segments),uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.PI*(top+bottom)/.75,uv.getY(i)*height/1.8);
  return geometry;
}
export function buildChapter16Pylon(parent,p,x,z,side){
  const g=new THREE.Group();g.name="chapter16-structural-steel-pylon";
  g.position.set(x,2.3,z);g.rotation.z=side*-.19;parent.add(g);
  const steel=(material,w,h,d,px=0,py=0,pz=0,bevel=.025)=>{
    const geometry=structuralSteelUV(new RoundedBoxGeometry(w,h,d,1,bevel));
    return put(g,geometry,material,px,py,pz);
  };
  steel(p.columnSteel,.74,8.5,.78,0,0,0,.055);
  for(const edge of [-1,1]){
    steel(p.silver,.045,8.18,.10,edge*.37,0,.36,.012);
    steel(p.dark,.055,7.9,.055,edge*.29,0,-.42,.012);
  }
  // Welded foot, anchor bolts and layered collars replace the untextured gold block.
  steel(p.columnSteel,1.3,.23,1.14,0,-4.27,0,.05);
  steel(p.silver,1.16,.045,1.01,0,-4.12,0,.012);
  for(const dx of [-.48,.48])for(const dz of [-.38,.38])bolt(g,p.brass,dx,-4.08,dz,.048);
  for(const y of [-3.88,-1.35,1.25,4.02]){
    steel(p.columnSteel,.86,.13,.89,0,y,0,.02);
    steel(p.silver,.89,.024,.91,0,y+.065,0,.008);
  }
  for(let i=0;i<6;i++){
    const y=-3.24+i*1.29;
    steel(p.columnSteel,.57,1.10,.035,0,y,.408,.012);
    block(g,p.rubber,.53,.021,.014,0,y-.56,.435,.004);
    for(const dx of [-.23,.23])for(const dy of [-.45,.45]){
      const screw=bolt(g,p.silver,dx,y+dy,.44,.025);screw.rotation.x=Math.PI/2;
    }
  }
  block(g,p.rubber,.115,3.85,.03,-side*.17,1.5,.442,.009);
  for(let i=0;i<5;i++)block(g,p.cyan,.033,.64,.014,-side*.17,.05+i*.72,.466,.004);
  for(const y of [-2.85,-1.95]){
    block(g,p.rubber,.38,.43,.022,0,y,.447,.01);
    for(let n=0;n<5;n++)steel(p.silver,.34,.027,.028,0,y-.15+n*.075,.466,.006);
  }
  return g;
}

export function detailChapter16Machines(g,p){
  for(const x of [-8.4,8.4]){
    put(g,new THREE.CylinderGeometry(.56,.64,.20,24),p.dark,x,.06,-28);
    for(const y of [.25,1.55,2.85,4.15,5.25]){
      put(g,new THREE.CylinderGeometry(.43,.45,.13,24),p.silver,x,y,-28);
      put(g,new THREE.TorusGeometry(.445,.025,6,32),p.brass,x,y,-28).rotation.x=Math.PI/2;
    }
    for(let i=0;i<8;i++){const a=i*TAU/8;pipe(g,p.dark,[x+Math.cos(a)*.4,.3,-28+Math.sin(a)*.4],[x+Math.cos(a)*.32,5.2,-28+Math.sin(a)*.32],.048);}
  }

}


export function buildChapter16Rack(g,p){
  block(g,p.rackShell,2.25,2.10,.55,0,1.20,0,.065);
  block(g,p.rubber,1.98,1.93,.065,0,1.20,.292,.025);
  for(const x of [-1.07,1.07]){
    block(g,p.silver,.10,2.08,.12,x,1.20,.29,.018);
    block(g,p.grille,.025,1.67,.37,x<0?-1.135:1.135,1.17,0);
    for(let i=0;i<8;i++){const screw=bolt(g,p.brass,x,.34+i*.24,.365,.022);screw.rotation.x=Math.PI/2;}
    block(g,p.dark,.21,.13,.72,x,.21,0);
  }
  block(g,p.rackShell,2.39,.12,.67,0,2.28,0,.035);
  for(let i=0;i<4;i++){
    const y=.47+i*.37;
    block(g,p.rackModule,1.96,.32,.09,0,y,.34,.022);
    block(g,p.rubber,.74,.14,.016,-.40,y+.015,.392,.015);
    // Raised perforated grille, RF sockets, mechanical extraction handles and fasteners.
    block(g,p.grille,.64,.20,.023,.40,y,.397,.009);
    for(const x of [-.88,.88]){
      pipe(g,p.silver,[x,y-.08,.43],[x,y+.08,.43],.024);
      for(const dy of [-.08,.08])pipe(g,p.silver,[x,y+dy,.39],[x,y+dy,.43],.024);
    }
    for(let j=0;j<6;j++)block(g,j<4?p.cyan:p.violet,.066,.026,.012,-.67+j*.105,y+.025,.408,.005);
    const socket=put(g,new THREE.TorusGeometry(.047,.012,6,16),p.brass,.78,y,.40);
    put(g,new THREE.CircleGeometry(.032,16),p.rubber,.78,y,.403);
    block(g,p.amber,.016,.016,.012,.78,y,.411,.004);
    for(const x of [-.73,.72])for(const dy of [-.115,.115]){const screw=bolt(g,p.silver,x,y+dy,.401,.014);screw.rotation.x=Math.PI/2;}
  }
  // Readable instrument face; its single shader animates only a low-cost phosphor trace.
  const displayCanvas=document.createElement("canvas");displayCanvas.width=1024;displayCanvas.height=256;
  const c=displayCanvas.getContext("2d");
  c.fillStyle="#07151e";c.fillRect(0,0,1024,256);
  c.strokeStyle="#244452";c.lineWidth=1;
  for(let i=24;i<1024;i+=32){c.beginPath();c.moveTo(i,76);c.lineTo(i,214);c.stroke();}
  for(let i=80;i<218;i+=25){c.beginPath();c.moveTo(20,i);c.lineTo(1004,i);c.stroke();}
  c.fillStyle="#a1d5dc";c.font="bold 36px monospace";c.fillText("FREQUENCY / 09",24,49);
  c.fillStyle="#6b98a6";c.font="18px monospace";c.fillText("SIGNAL PROCESSOR",650,44);
  c.strokeStyle="#61d8d1";c.lineWidth=3;c.beginPath();
  for(let x=24;x<620;x++){const y=140+Math.sin(x*.046)*28+Math.sin(x*.115)*8;x===24?c.moveTo(x,y):c.lineTo(x,y);}c.stroke();
  for(let i=0;i<18;i++){const h=18+(Math.sin(i*.58)*.5+.5)*65;c.fillStyle=i>13?"#b786c9":"#568f98";c.fillRect(652+i*19,194-h,11,h);}
  c.fillStyle="#9db5c3";c.font="18px monospace";c.fillText("SYNC 99.7  /  MEMORY LINK",24,238);c.fillText("NB-016",850,238);
  const face=new THREE.CanvasTexture(displayCanvas);face.colorSpace=THREE.SRGBColorSpace;face.anisotropy=4;
  p.rackDisplay=new THREE.ShaderMaterial({uniforms:{face:{value:face},time:{value:0}},toneMapped:false,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform sampler2D face;uniform float time;
      void main(){vec3 c=texture2D(face,vUv).rgb;float scan=pow(max(0.,1.-abs(vUv.x-fract(time*.12))/.035),2.);
        c+=vec3(.08,.27,.26)*scan*smoothstep(.2,.35,vUv.y)*(1.-smoothstep(.75,.88,vUv.y));
        c*=.97+.03*sin(vUv.y*520.);gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`});
  // Expose map for shared disposal; the renderer samples it via the uniform.
  p.rackDisplay.map=face;
  block(g,p.rackShell,1.96,.48,.10,0,1.995,.33,.035);
  block(g,p.rubber,1.80,.395,.035,0,1.995,.39,.018);
  const screen=put(g,new THREE.PlaneGeometry(1.72,.36),p.rackDisplay,0,1.995,.411);screen.userData.invasionVisionPreserve=true;
  for(const x of [-.91,.91]){const screw=bolt(g,p.silver,x,1.995,.40,.022);screw.rotation.x=Math.PI/2;}
  const legend=canvasTexture((c,s)=>{c.fillStyle="#182534";c.fillRect(0,0,s,s);c.fillStyle="#a8b7c4";c.font="22px monospace";c.fillText("NEON / SOURCE ARCHIVE",20,110);c.font="17px monospace";c.fillText("POWER  //  48 V",20,190);c.fillStyle="#b5a27e";c.fillRect(20,245,460,65);c.fillStyle="#26313e";c.font="bold 28px monospace";c.fillText("HIGH FREQUENCY",40,289);for(let i=0;i<80;i++){c.fillStyle="#8295a5";c.fillRect(22+i*5,350,1+i%2,60);}});
  const label=put(g,new THREE.PlaneGeometry(.46,.19),new THREE.MeshStandardMaterial({map:legend,roughness:.76,metalness:.2}),0,.27,.405);label.name="chapter16-rack-serial";
}

export function detailChapter16Fragments(fragments,p){
  const oldGeometry=fragments[0]?.geometry;
  // Three shared beveled profiles: rock/ceramic faces, machined edges and actual thickness.
  const geometries=Array.from({length:3},(_,i)=>{
    const shape=new THREE.Shape();shape.moveTo(-.65,-.70);shape.lineTo(.45+i*.06,-.42);shape.lineTo(.23,1.0);shape.lineTo(-.50,.28);shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:.35+i*.08,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.055,bevelThickness:.05,curveSegments:1});
    geometry.translate(0,0,-.20-i*.04);return geometry;
  });
  fragments.forEach((shard,i)=>{
    shard.geometry=geometries[i%3];shard.material=[p.fragment,p.fragmentEdge];
    shard.scale.set(.65+i%3*.18,1.0+i%4*.18,.85+i%3*.12);
    shard.rotation.set(Math.sin(i*1.7)*.35,i*2.4,Math.sin(i*.81)*.4);
    shard.castShadow=false;shard.receiveShadow=true;
    const faceZ=.208+i%3*.04;
    const seam=new THREE.CatmullRomCurve3([new THREE.Vector3(-.32,-.52,faceZ),new THREE.Vector3(-.12,-.18,faceZ),new THREE.Vector3(-.21,.16,faceZ),new THREE.Vector3(.12,.63,faceZ)]);
    const mineral=put(shard,new THREE.TubeGeometry(seam,8,.012,4,false),i%3?p.cyan:p.violet);

    // Broad inset face provides a readable outline without wireframe edges.
    for(const [x,y] of [[-.43,-.50],[.22,-.32],[.16,.66]]){
      const screw=bolt(shard,p.brass,x,y,faceZ,.024);screw.rotation.x=Math.PI/2;
    }
    shard.name=`chapter16-fractured-memory-${i}`;
  });
  oldGeometry?.dispose();
}
