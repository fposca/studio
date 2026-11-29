import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { structuralSteelUV } from "./chapter16Surfaces.js";

const TAU=Math.PI*2;
const put=(g,geometry,material,x=0,y=0,z=0)=>{
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);g.add(mesh);return mesh;
};
const block=(g,m,w,h,d,x=0,y=0,z=0,bevel=.018)=>put(g,
  structuralSteelUV(new RoundedBoxGeometry(w,h,d,1,Math.min(bevel,w/3,h/3,d/3))),m,x,y,z);
const torus=(g,m,r,t,y)=>{
  const mesh=put(g,new THREE.TorusGeometry(r,t,6,64),m,0,y);mesh.rotation.x=Math.PI/2;return mesh;
};
const screw=(g,m,x,y,z,r=.022,front=false)=>{
  const mesh=put(g,new THREE.CylinderGeometry(r,r,r*.5,6),m,x,y,z);
  if(front)mesh.rotation.x=Math.PI/2;return mesh;
};
function rod(g,m,a,b,r=.025){
  const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),delta=to.clone().sub(from);
  const mesh=put(g,new THREE.CylinderGeometry(r,r,delta.length(),8),m);
  mesh.position.copy(from).add(to).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return mesh;
}
function pipe(g,m,points,r=.018){
  return put(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),14,r,5,false),m);
}
function machinedDisc(radius,height){
  const geometry=new THREE.CylinderGeometry(radius,radius,height,64),position=geometry.attributes.position;
  const normal=geometry.attributes.normal,uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++){
    if(Math.abs(normal.getY(i))>.5)uv.setXY(i,position.getX(i)/1.1+.5,position.getZ(i)/1.1+.5);
    else uv.setXY(i,uv.getX(i)*radius*TAU/.75,uv.getY(i)*height);
  }
  return geometry;
}
function instrument(title,subtitle,clock){
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=192;
  const c=canvas.getContext("2d");c.fillStyle="#081720";c.fillRect(0,0,512,192);
  const gradient=c.createLinearGradient(0,0,512,192);gradient.addColorStop(0,"#30647a35");gradient.addColorStop(1,"#17252f00");
  c.fillStyle=gradient;c.fillRect(0,0,512,192);
  c.strokeStyle="#83bccc4f";c.lineWidth=2;c.strokeRect(5,5,502,182);
  c.strokeStyle="#3d647329";c.lineWidth=1;
  for(let x=18;x<500;x+=20){c.beginPath();c.moveTo(x,63);c.lineTo(x,149);c.stroke();}
  for(let y=65;y<151;y+=20){c.beginPath();c.moveTo(18,y);c.lineTo(490,y);c.stroke();}
  c.fillStyle="#d8edf1";c.font="bold 29px monospace";c.fillText(title,21,39);
  c.fillStyle="#91b5bd";c.font="16px monospace";c.fillText(subtitle,22,174);
  for(let i=0;i<7;i++){c.fillStyle=i<5?"#498b91":"#876398";c.fillRect(389+i*12,22,6,14);}
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const material=new THREE.ShaderMaterial({name:`Capitulo 16 / ${title}`,toneMapped:false,
    uniforms:{face:{value:map},time:clock,signal:{value:.2}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform sampler2D face;uniform float time;uniform float signal;
    void main(){vec3 color=texture2D(face,vUv).rgb;
      float wave=.44+sin(vUv.x*33.-time*1.3)*sin(vUv.x*10.+time*.24)*(.025+signal*.12);
      float trace=1.-smoothstep(.006,.019,abs(vUv.y-wave));
      float mask=step(.04,vUv.x)*(1.-step(.96,vUv.x));
      float scan=exp(-pow((vUv.x-fract(time*.13))*28.,2.));
      color+=vec3(.18,.68,.65)*trace*mask*(.4+signal*.6);
      color+=vec3(.02,.12,.14)*scan*mask*step(.21,vUv.y)*(1.-step(.67,vUv.y));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`});
  material.map=map; // Scene disposal also releases shader textures.
  return material;
}

// Both stations remain inside their existing collision footprints. Static detail
// is merged by the chapter; only two display uniforms change during gameplay.
export function buildChapter16Workstations(root,p,chamber){
  const clock={value:0};
  const alloy=p.columnSteel.clone();alloy.name="Capitulo 16 / aluminio mecanizado";
  alloy.color.setHex(0xb9c4cf);alloy.roughness=.76;alloy.metalness=.88;
  const armor=p.columnSteel.clone();armor.name="Capitulo 16 / carcasa anodizada";
  armor.color.setHex(0x667b92);armor.roughness=.94;
  const archiveDisplay=instrument("MASTER / 1999","NEONBOY - ARCHIVO ORIGINAL",clock);
  const chamberDisplay=instrument("RESONANCE / 016","SIGNAL ANALYSIS / MEMORY LINK",clock);
  const archive=new THREE.Group();archive.name="chapter16-archive-workstation";archive.position.set(0,0,1.6);root.add(archive);
  // Layered, bolted foundation with a narrow light gasket.
  block(archive,armor,1.24,.12,.94,0,.09,0,.04);
  block(archive,alloy,1.13,.035,.83,0,.168,0,.011);
  for(const x of [-.47,.47])for(const z of [-.34,.34]){
    block(archive,p.rubber,.23,.05,.21,x,.035,z,.012);screw(archive,p.silver,x,.196,z,.031);
  }
  block(archive,p.rubber,.89,.045,.025,0,.1,.452,.007);
  block(archive,p.cyan,.77,.012,.009,0,.102,.468,.003);
  // Twin structural supports, a visible power spine and braced hydraulic rods.
  for(const side of [-1,1]){
    const x=side*.36;
    block(archive,armor,.19,.79,.27,x,.58,-.045,.025);
    block(archive,alloy,.035,.69,.28,x+side*.10,.59,-.045,.01);
    block(archive,p.rubber,.11,.46,.018,x,.56,.099,.005);
    for(let i=0;i<6;i++)block(archive,p.silver,.105,.022,.019,x,.38+i*.066,.114,.005);
    rod(archive,p.silver,[side*.46,.20,.20],[side*.26,.97,.16],.028);
    for(const y of [.24,.9])screw(archive,p.brass,x,y,.11,.027,true);
    pipe(archive,p.rubber,[[x,.25,-.12],[x-side*.13,.39,-.22],[x-side*.11,.83,-.20],[x,.99,-.17]],.024);
  }
  block(archive,armor,.19,.60,.23,0,.52,-.15,.023);
  for(const x of [-.055,.055])block(archive,p.cyan,.012,.25,.012,x,.59,-.026,.003);
  // Beveled cassette tray, rubber cradle and stainless retention brackets.
  block(archive,armor,1.16,.13,.82,0,1.035,0,.035);
  block(archive,alloy,1.12,.035,.78,0,1.115,0,.011);
  block(archive,p.rubber,.72,.015,.48,0,1.1325,0,.004);
  for(const x of [-.37,.37])block(archive,p.silver,.035,.045,.42,x,1.137,0,.008);
  for(const z of [-.23,.23])block(archive,p.silver,.62,.023,.025,0,1.137,z,.006);
  for(const x of [-.48,.48])for(const z of [-.29,.29])screw(archive,p.brass,x,1.143,z,.023);
  for(const x of [-.48,.48])block(archive,p.grille,.11,.015,.42,x,1.141,0,.004);
  block(archive,p.rubber,.66,.12,.02,0,1.039,.412,.006);
  put(archive,new THREE.PlaneGeometry(.61,.10),archiveDisplay,0,1.039,.424);
  for(const x of [-.48,.48]){
    block(archive,p.dark,.09,.073,.035,x,1.034,.423,.009);
    block(archive,x<0?p.cyan:p.amber,.025,.027,.013,x,1.034,.446,.004);
  }
  p.signage.add(archive,"CINTA ORIGINAL","ARCHIVO / 1999",0,.78,.37,1.15);

  const device=new THREE.Group();device.name="chapter16-resonance-workstation";
  device.position.set(chamber.position.x,0,chamber.position.z);root.add(device);
  // Re-profile the existing body, retaining the same centre, reach and collision radius.
  chamber.geometry.dispose();
  chamber.geometry=new THREE.LatheGeometry([
    [1.46,-.25],[1.57,-.23],[1.62,-.19],[1.62,-.12],[1.53,-.07],
    [1.42,.29],[1.38,.35],[1.29,.42],[0,.42],
  ].map(point=>new THREE.Vector2(...point)),64);
  const sideUv=chamber.geometry.attributes.uv;
  for(let i=0;i<sideUv.count;i++)sideUv.setXY(i,sideUv.getX(i)*9,sideUv.getY(i)*.5);
  chamber.material=armor;
  torus(device,alloy,1.57,.026,.115);
  torus(device,p.rubber,1.55,.029,.19);
  torus(device,p.cyan,1.54,.013,.205);
  torus(device,alloy,1.33,.032,.714);
  // Curved removable panels, gasket joints, raised extraction handles and vents.
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    const bay=new THREE.Group();bay.rotation.y=a;device.add(bay);
    const panel=put(bay,new THREE.CylinderGeometry(1.44,1.535,.30,6,1,true,-.195,.39),alloy,0,.405,0);
    const uv=panel.geometry.attributes.uv;
    for(let v=0;v<uv.count;v++)uv.setXY(v,uv.getX(v)*.85,uv.getY(v)*.22);
    for(const x of [-.18,.18]){
      screw(bay,p.brass,x,.305,1.516,.021,true);screw(bay,p.silver,x,.502,1.454,.021,true);
    }
    if(i%3===0){
      block(bay,p.rubber,.30,.14,.015,0,.40,1.497,.004);
      for(let n=0;n<5;n++)block(bay,p.dark,.26,.015,.016,0,.35+n*.026,1.511,.004);
    }else{
      block(bay,armor,.29,.09,.03,0,.40,1.505,.012);
      rod(bay,p.silver,[-.12,.40,1.53],[.12,.40,1.53],.012);
      block(bay,i%2?p.cyan:p.violet,.07,.018,.011,0,.44,1.522,.004);
    }
  }
  // Inset top instrument, indexed annulus and a physically recessed tape port.
  put(device,machinedDisc(1.28,.025),alloy,0,.712);
  put(device,machinedDisc(.94,.022),p.rubber,0,.735);
  put(device,machinedDisc(.86,.016),armor,0,.754);
  torus(device,p.silver,.89,.018,.754);
  for(let i=0;i<36;i++){
    const a=i*TAU/36;
    const mark=block(device,i%3?p.dark:p.brass,.014,.007,i%3?.045:.085,Math.sin(a)*1.17,.73,Math.cos(a)*1.17,.002);mark.rotation.y=a;
    if(i%3===0)screw(device,p.silver,Math.sin(a)*1.26,.74,Math.cos(a)*1.26,.025);
  }
  block(device,p.rubber,1.16,.027,.40,0,.773,-.24,.008);
  const display=put(device,new THREE.PlaneGeometry(1.08,.35),chamberDisplay,0,.788,-.24);display.rotation.x=-Math.PI/2;
  block(device,p.silver,.77,.043,.18,0,.775,.23,.01);
  block(device,p.rubber,.66,.009,.095,0,.800,.23,.002);
  block(device,p.cyan,.49,.006,.011,0,.807,.272,.001);
  for(const x of [-.39,.39])screw(device,p.brass,x,.804,.23,.017);
  for(let i=0;i<7;i++)block(device,i<4?p.cyan:p.violet,.047,.008,.052,-.24+i*.08,.771,.48,.002);
  for(const side of [-1,1]){
    const bay=new THREE.Group();bay.rotation.y=side*.78;device.add(bay);
    block(bay,p.grille,.24,.025,.20,0,.735,1.09,.008);
  }
  for(let i=0;i<4;i++){
    const a=Math.PI/4+i*Math.PI/2,foot=new THREE.Group();foot.rotation.y=a;device.add(foot);
    block(foot,p.rubber,.27,.075,.22,0,.06,1.43,.015);
    block(foot,alloy,.30,.045,.24,0,.119,1.43,.014);
  }
  p.signage.add(device,"RESONADOR","INSERTAR CINTA / E",0,.49,1.49,1.8);
  return {archive,device,update(time,progress){
    clock.value=time;
    archiveDisplay.uniforms.signal.value=progress.tapeTaken?.12:.72;
    chamberDisplay.uniforms.signal.value=progress.patternKnown?1:progress.chamberReached?.75:.15;
  }};
}
