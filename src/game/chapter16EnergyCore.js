import * as THREE from "three";
import { chapter16EffectBudget, chapter16PresentationState } from "./chapter16PresentationState.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const noise = `
float hash3(vec3 p){p=fract(p*.3183099+vec3(.11,.37,.73));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float field(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),
    mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),
    mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float mist(vec3 p){return field(p)*.57+field(p*2.07+11.)*.28+field(p*4.13-7.)*.15;}
`;
const vertex = `varying vec3 vLocal;varying vec3 vNormalView;varying vec3 vView;
void main(){vLocal=position;vec4 mv=modelViewMatrix*vec4(position,1.);vView=-mv.xyz;
  vNormalView=normalize(normalMatrix*normal);gl_Position=projectionMatrix*mv;}`;

// All layers share the chapter's paused/reduced-motion clock. No extra loop,
// texture uploads, dynamic lights or per-particle CPU animation.
export function createChapter16EnergyCore(core, group, palette, mobile) {
  const uniforms = { time:{value:0}, energy:{value:1}, vision:{value:0}, rage:{value:0}, converge:{value:0} };
  core.geometry.dispose(); core.geometry = new THREE.SphereGeometry(2.3,mobile?48:64,mobile?28:40);
  core.material.dispose();
  core.material = new THREE.ShaderMaterial({ name:"Anomalia / plasma turbulento", uniforms, vertexShader:vertex,
    fragmentShader:`varying vec3 vLocal;varying vec3 vNormalView;varying vec3 vView;
    uniform float time;uniform float energy;uniform float vision;uniform float rage;${noise}
    void main(){
      vec3 p=normalize(vLocal);float t=time*.15;
      vec3 drift=vec3(t*.24,-t*.65,t*.18);
      float cloud=mist(p*3.8+drift);
      vec3 warped=p*5.3+vec3(cloud*2.8,field(p*3.-drift)*2.4,t*.45);
      float flow=mist(warped);
      float ridge=pow(1.-abs(flow*2.-1.),16.);
      float detail=field(p*34.+vec3(t,-t,t));
      float facing=abs(dot(normalize(vNormalView),normalize(vView)));
      float rim=pow(1.-facing,3.2);
      float hot=pow(smoothstep(.35,.76,cloud),2.)*pow(facing,.75);
      vec3 cold=mix(vec3(.022,.012,.075),vec3(.12,.025,.23),cloud);
      vec3 plasma=mix(mix(vec3(.43,.07,.72),vec3(.8,.08,.22),rage),vec3(.09,.63,.52),vision*.9);
      vec3 current=mix(vec3(.85,.45,1.),vec3(.60,1.,.87),vision);
      vec3 color=cold+plasma*(flow*.7+ridge*.65)+current*(hot*1.2+ridge*detail*.7);
      color+=current*rim*.8;
      color*=.34+energy*.66;
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  core.name="chapter16-living-signal";core.userData.invasionVisionPreserve=true;
  const shellMaterial = new THREE.ShaderMaterial({name:"Anomalia / corona ionizada",uniforms,vertexShader:vertex,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
    fragmentShader:`varying vec3 vLocal;varying vec3 vNormalView;varying vec3 vView;
    uniform float time;uniform float energy;uniform float vision;uniform float rage;${noise}
    void main(){vec3 p=normalize(vLocal);float n=mist(p*6.+vec3(time*.10,-time*.18,0.));
      float rim=pow(1.-abs(dot(normalize(vNormalView),normalize(vView))),2.8);
      float lace=pow(1.-abs(n*2.-1.),22.);
      vec3 color=mix(vec3(.47,.18,.86),vec3(.20,.92,.67),vision);
      gl_FragColor=vec4(color,(rim*.33+lace*.17)*energy);
    }`});
  const shell = new THREE.Mesh(new THREE.SphereGeometry(2.43,48,28),shellMaterial); shell.renderOrder=1; group.add(shell);
  const arcs = new THREE.Group(); arcs.name="chapter16-plasma-filaments"; group.add(arcs);
  const filaments=[];
  for(let i=0;i<8;i++){
    const points=[];
    const orientation=new THREE.Quaternion().setFromEuler(new THREE.Euler(i*.93,i*1.67,i*.48));
    for(let j=0;j<=64;j++){
      const a=j/64*Math.PI*1.48+i*.59;
      const r=2.38+Math.sin(a*7.+i)*.045+Math.sin(a*19.+i)*.019;
      points.push(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,Math.sin(a*4.+i)*.11).applyQuaternion(orientation));
    }
    filaments.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),mobile?64:96,.012,3,false));
  }
  const arcMaterial=new THREE.ShaderMaterial({name:"Anomalia / corrientes electricas",uniforms,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
    vertexShader:`varying vec2 vArc;void main(){vArc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vArc;uniform float time;uniform float energy;uniform float vision;
    void main(){float head=pow(fract(vArc.x-time*.13),7.);
      float ends=smoothstep(0.,.09,vArc.x)*(1.-smoothstep(.86,1.,vArc.x));
      vec3 color=mix(vec3(.82,.48,1.),vec3(.58,1.,.88),vision);
      gl_FragColor=vec4(mix(color,vec3(.89,.98,1.),head),(.22+head*.78)*ends*energy);
    }`});
  const arcGeometry=mergeGeometries(filaments);filaments.forEach(g=>g.dispose());
  arcs.add(new THREE.Mesh(arcGeometry,arcMaterial));
  // Fine titanium index marks on the containment ring, batched in one mesh.
  const ticks=[];
  for(let i=0;i<72;i++){
    const angle=i*Math.PI*2/72;
    const g=new THREE.BoxGeometry(i%6?.018:.032,i%6?.08:.18,.025);
    g.translate(0,3.53,0);g.rotateZ(angle);ticks.push(g);
  }
  const tickGeometry=mergeGeometries(ticks);ticks.forEach(g=>g.dispose());
  const calibration=new THREE.Mesh(tickGeometry,palette.silver);group.add(calibration);
  const count=mobile?48:96,positions=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    const a=i*2.39996, y=1-2*(i+.5)/count, r=2.55+(i%7)*.043;
    positions.set([Math.cos(a)*Math.sqrt(1-y*y)*r,y*r,Math.sin(a)*Math.sqrt(1-y*y)*r],i*3);
  }
  const pointsGeometry=new THREE.BufferGeometry();pointsGeometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
  const pointsMaterial=new THREE.ShaderMaterial({name:"Anomalia / particulas de carga",uniforms,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
    vertexShader:`uniform float time;uniform float converge;varying float vCharge;
    void main(){vec3 p=position*(1.+converge*(1.-fract(time*.17+position.y))*.85);float a=time*.18+p.y*.08;mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));p.xz=rot*p.xz;
      vCharge=.3+.7*pow(.5+.5*sin(time*1.4+position.y*9.+position.x*5.),3.);
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(40./max(1.,-mv.z),1.,5.);}`,
    fragmentShader:`uniform float energy;uniform float vision;varying float vCharge;
    void main(){float d=length(gl_PointCoord-.5);float alpha=(1.-smoothstep(.05,.5,d))*vCharge*energy;
      gl_FragColor=vec4(mix(vec3(.78,.6,1.),vec3(.6,1.,.87),vision),alpha);}`});
  group.add(new THREE.Points(pointsGeometry,pointsMaterial));
  let containment = 0, orbit = 0, lastClock = 0;
  return {
    get containment(){return containment;},
    applyQuality(tier){pointsGeometry.setDrawRange(0,Math.min(count,chapter16EffectBudget(tier).core));shell.visible=tier!=="low";},
    update(clock,progress,dt,presentation=chapter16PresentationState(progress)){
      containment = presentation.closure;
      uniforms.time.value=clock;uniforms.energy.value=THREE.MathUtils.damp(uniforms.energy.value,presentation.energy,3,dt);
      uniforms.vision.value=THREE.MathUtils.damp(uniforms.vision.value,Math.max(presentation.cyan,progress.visionActive?.85:0),3,dt);
      uniforms.rage.value=THREE.MathUtils.damp(uniforms.rage.value,presentation.red,2,dt);
      uniforms.converge.value=progress.defeated?0:presentation.energy;
      orbit+=Math.max(0,clock-lastClock)*presentation.orbitSpeed;lastClock=clock;
      arcs.rotation.y=-orbit*.5;arcs.rotation.z=orbit*.2;shell.rotation.y=-orbit*.3;
      arcs.scale.setScalar(1 - containment * .7);
      arcs.position.y = containment * .55;
    },
  };
}
