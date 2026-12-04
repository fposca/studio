import * as THREE from 'three';
import { combatSoftTexture } from '../neonkart/kartCombatGeometry.js';

const noise=`float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;

// A full-length volume, never a traveling bullet. Geometry and materials are
// reused for each discharge; the short afterglow is frozen while paused.
export class NeonBloomPlasmaBeam {
  constructor(scene){
    this.resources=new Set();const keep=r=>(this.resources.add(r),r);
    this.root=new THREE.Group();this.root.name='TITAN / heavy plasma beam';scene.add(this.root);
    this.start=new THREE.Vector3();this.end=new THREE.Vector3();this.direction=new THREE.Vector3();this.axis=new THREE.Vector3(0,0,1);
    this.time={value:0};this.power={value:0};this.span={value:1};this.life=0;this.duration=.5;
    const plasma=(ribbon=false)=>keep(new THREE.ShaderMaterial({
      uniforms:{time:this.time,power:this.power,span:this.span,ribbon:{value:ribbon?1:0}},transparent:true,depthWrite:false,
      side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,
      vertexShader:`varying vec2 vUv;uniform float time;uniform float span;void main(){vUv=uv;vec3 p=position;
        float taper=smoothstep(0.,.07,uv.y)*(1.-smoothstep(.94,1.,uv.y));
        p.xy*=1.+sin(uv.y*span*5.-time*25.+uv.x*12.)*.045*taper;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`uniform float time;uniform float power;uniform float span;uniform float ribbon;varying vec2 vUv;${noise}
        void main(){float axial=vUv.y*span;float n=noise(vec2(vUv.x*9.+time*2.,axial*2.7-time*14.));
          float flow=sin(axial*11.-time*47.+n*5.);float cross=abs(vUv.x*2.-1.);
          float halo=pow(max(0.,1.-cross),1.8)*( .52+.48*n);
          float edge=mix(.18+n*.22,halo,ribbon);
          float fade=smoothstep(0.,.018,vUv.y)*(1.-smoothstep(.965,1.,vUv.y));
          float filament=pow(max(0.,1.-abs(sin(axial*2.7-vUv.x*18.-time*18.+n))),12.);
          vec3 color=mix(vec3(.08,1.,.28),vec3(.38,1.,.87),n);
          color=mix(color,vec3(.83,1.,.9),filament*.75);
          gl_FragColor=vec4(color,(edge+filament*.35)*fade*power*(.85+flow*.15));
        }`,
    }));
    const cylinder=keep(new THREE.CylinderGeometry(1,1,1,24,48,true));cylinder.rotateX(Math.PI/2);cylinder.translate(0,0,.5);
    this.shell=new THREE.Mesh(cylinder,plasma());this.root.add(this.shell);
    const plane=keep(new THREE.PlaneGeometry(2,1,1,48));plane.rotateX(Math.PI/2);plane.translate(0,0,.5);
    const glow=plasma(true);this.ribbons=[];
    for(let i=0;i<3;i++){const mesh=new THREE.Mesh(plane,glow);mesh.rotation.z=i*Math.PI/3;this.root.add(mesh);this.ribbons.push(mesh);}
    const coreMat=keep(new THREE.MeshBasicMaterial({color:0xddffe6,transparent:true,opacity:1,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending}));
    this.core=new THREE.Mesh(cylinder,coreMat);this.root.add(this.core);
    const soft=combatSoftTexture(keep);
    this.flareMaterial=keep(new THREE.SpriteMaterial({map:soft,color:0xa5ffb8,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
    this.muzzle=new THREE.Sprite(this.flareMaterial);this.muzzle.scale.setScalar(1.25);this.root.add(this.muzzle);
    this.impact=new THREE.Group();this.impact.name='TITAN / plasma impact';this.root.add(this.impact);
    this.impactGlow=new THREE.Sprite(this.flareMaterial);this.impactGlow.scale.setScalar(2.7);this.impact.add(this.impactGlow);
    const sphere=keep(new THREE.SphereGeometry(1,20,14));this.impactCore=new THREE.Mesh(sphere,coreMat);this.impactCore.scale.setScalar(.24);this.impact.add(this.impactCore);
    const ring=keep(new THREE.TorusGeometry(1,.018,6,64));this.ringMaterial=keep(new THREE.MeshBasicMaterial({color:0x69ff9b,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
    this.rings=[];for(let i=0;i<3;i++){const mesh=new THREE.Mesh(ring,this.ringMaterial);mesh.rotation.set(i*.65,i*.75,0);this.impact.add(mesh);this.rings.push(mesh);}
    this.light=new THREE.PointLight(0x76ffa2,0,7,2);this.root.add(this.light);
    this.root.traverse(o=>{o.frustumCulled=false;});this.reset();
  }
  fire(start,end,radius=.58,blocked=false){
    this.start.copy(start);this.end.copy(end);this.radius=radius;this.blocked=blocked;this.life=this.duration;
    this.root.visible=this.start.distanceToSquared(this.end)>.0001;this.draw();
  }
  draw(){
    this.direction.subVectors(this.end,this.start);const length=this.direction.length();
    if(length<.001){this.root.visible=false;return;}
    this.direction.divideScalar(length);this.root.position.copy(this.start);this.root.quaternion.setFromUnitVectors(this.axis,this.direction);
    this.span.value=length;const age=1-this.life/this.duration,fade=Math.pow(Math.max(0,1-age),.65);
    const swell=.88+Math.sin(this.time.value*45)*.04;
    this.power.value=fade;this.shell.scale.set(this.radius*swell,this.radius*swell,length);
    this.core.scale.set(.16*fade,.16*fade,length);this.core.material.opacity=fade*.88;
    for(const ribbon of this.ribbons)ribbon.scale.set(this.radius*1.6,1,length);
    this.flareMaterial.opacity=fade;this.flareMaterial.rotation=this.time.value*2;
    this.muzzle.position.z=.05;this.light.position.z=.35;this.light.intensity=38*fade;
    this.impact.position.z=length;this.impactGlow.scale.setScalar((this.blocked?3:1.9)*(1+age*.25));
    for(let i=0;i<this.rings.length;i++){const r=this.rings[i];r.scale.setScalar(.35+age*(1.2+i*.25));r.rotation.z=this.time.value*(i%2?2:-3);}
    this.ringMaterial.opacity=fade*.8;
  }
  update(dt,weapon,attached=true){
    if(dt<=0||this.life<=0)return;
    this.time.value+=dt;this.life=Math.max(0,this.life-dt);
    if(!this.life||!attached){this.reset();return;}
    if(weapon){weapon.body.updateWorldMatrix(true,false);this.start.fromArray(weapon.style.muzzle).applyMatrix4(weapon.body.matrixWorld);}
    this.draw();
  }
  reset(){this.life=0;this.power.value=0;this.light.intensity=0;this.root.visible=false;}
  dispose(){this.reset();this.root.removeFromParent();this.light.dispose();for(const resource of this.resources)resource.dispose();this.resources.clear();}
}

export function playPlasmaDischarge(audio){
  if(!audio)return;const now=audio.currentTime;
  for(const[type,start,end,gainValue,duration]of[['sawtooth',115,38,.09,.52],['sine',510,120,.075,.45]]){
    const osc=audio.createOscillator(),gain=audio.createGain(),filter=audio.createBiquadFilter();
    osc.type=type;osc.frequency.setValueAtTime(start,now);osc.frequency.exponentialRampToValueAtTime(end,now+duration);
    filter.type='lowpass';filter.frequency.setValueAtTime(2400,now);filter.frequency.exponentialRampToValueAtTime(450,now+duration);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(gainValue,now+.018);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.connect(filter).connect(gain).connect(audio.bloomOutput||audio.destination);
    osc.onended=()=>{osc.disconnect();filter.disconnect();gain.disconnect();};osc.start(now);osc.stop(now+duration+.02);
  }
}
