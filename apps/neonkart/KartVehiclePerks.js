import * as THREE from 'three';
import { createNeonSpoiler, createHoloCrown } from './KartPremiumModels.js';
import { KartSideFlameState, SIDE_FLAME, sideFlameHits } from './kartVehiclePerkRules.js';

const vertex = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

export class KartVehiclePerks {
  constructor(parent, effects, { onTargetHit, onRivalHit, onSound, isClear = () => true } = {}) {
    this.effects=effects;this.onTargetHit=onTargetHit;this.onRivalHit=onRivalHit;this.onSound=onSound;this.isClear=isClear;
    this.root=new THREE.Group();this.root.name='Coin upgrades / LED perimeter and lateral flamethrowers';parent.add(this.root);
    this.resources=[];this.time={value:0};this.power={value:0};this.flame=new KartSideFlameState();this.hitTargets=new Set();
    this.origin=new THREE.Vector3();this.direction=new THREE.Vector3();this.target=new THREE.Vector3();this.previous=new THREE.Vector3();this.sample=new THREE.Vector3();
    this.lengths=[SIDE_FLAME.range,SIDE_FLAME.range];this.emission=0;this.readyPrevious=false;
    const keep=r=>{this.resources.push(r);return r;};
    const shader=(fragmentShader,extra={})=>keep(new THREE.ShaderMaterial({uniforms:{time:this.time,power:this.power},vertexShader:vertex,fragmentShader,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide,...extra}));
    this.led=new THREE.Group();this.root.add(this.led);
    const ribbon=shader(`uniform float time;varying vec2 vUv;
      void main(){float cell=fract(vUv.x*112.);float led=smoothstep(.06,.16,cell)*(1.-smoothstep(.78,.91,cell));
        float scan=pow(.5+.5*cos(vUv.x*6.283-time*1.9),16.);
        float bands=exp(-abs(vUv.y-.24)*23.)+exp(-abs(vUv.y-.67)*30.);
        float beam=pow(1.-vUv.y,2.)*.12;
        vec3 c=mix(vec3(.03,.64,.95),vec3(.43,.15,.95),.5+.5*sin(vUv.x*12.566+time*.4));
        c+=vec3(.6,.9,1.)*scan;gl_FragColor=vec4(c,led*(bands*.74+beam)+scan*beam);}`);
    const cylinder=keep(new THREE.CylinderGeometry(1,1,.56,112,1,true));
    const mesh=new THREE.Mesh(cylinder,ribbon);mesh.position.y=.4;this.led.add(mesh);
    const ringMaterial=shader(`uniform float time;varying vec2 vUv;void main(){float a=atan(vUv.y-.5,vUv.x-.5);float d=pow(.5+.5*sin(a*6.-time*2.5),8.);gl_FragColor=vec4(.22,.85,1.,.38+d*.55);}`);
    const ring=new THREE.Mesh(keep(new THREE.RingGeometry(.995,1.012,112)),ringMaterial);ring.rotation.x=-Math.PI/2;ring.position.y=.16;this.led.add(ring);
    const glow=shader(`uniform float time;varying vec2 vUv;void main(){float r=length((vUv-.5)*2.);float glow=exp(-abs(r-.69)*18.)*.24;float fade=1.-smoothstep(.82,1.,r);gl_FragColor=vec4(.08,.55,.85,glow*fade);}`);
    const spill=new THREE.Mesh(keep(new THREE.PlaneGeometry(2.9,2.9)),glow);spill.rotation.x=-Math.PI/2;spill.position.y=.035;this.led.add(spill);
    this.mounts=new THREE.Group();this.root.add(this.mounts);this.jets=[];
    const nozzleGeometry=keep(new THREE.CylinderGeometry(.145,.19,.44,12));nozzleGeometry.rotateZ(-Math.PI/2);
    const rimGeometry=keep(new THREE.TorusGeometry(.15,.022,5,16));rimGeometry.rotateY(Math.PI/2);
    const dark=keep(new THREE.MeshStandardMaterial({color:0x172331,metalness:.82,roughness:.32}));
    const steel=keep(new THREE.MeshStandardMaterial({color:0x6a8497,metalness:.82,roughness:.27}));
    const rim=keep(new THREE.MeshBasicMaterial({color:0x74dcff,toneMapped:false}));
    const mouthGeometry=keep(new THREE.CircleGeometry(.128,12));mouthGeometry.rotateY(Math.PI/2);
    const plane=keep(new THREE.PlaneGeometry(SIDE_FLAME.range,2.2,16,1));plane.translate(SIDE_FLAME.range/2,0,0);
    const fire=shader(`uniform float time;uniform float power;varying vec2 vUv;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){float u=vUv.x;float n=noise(vec2(u*13.-time*16.,vUv.y*7.))+noise(vec2(u*29.-time*22.,vUv.y*17.))*.35;
        float y=(vUv.y-.5)*2.+sin(u*17.-time*11.)*.08*u+(n-.6)*.22*u;
        float width=.1+u*.76;float body=1.-smoothstep(width*.12,width,abs(y));
        float tip=1.-smoothstep(.58+n*.1,1.,u);float density=body*tip*power*smoothstep(.05,.44,n+(1.-u)*.3);
        vec3 c=mix(vec3(1.,.055,.005),vec3(1.,.64,.07),pow(body,2.));
        c=mix(c,vec3(1.,.96,.61),pow(body,6.)*(1.-u));c=mix(c,vec3(.12,.4,1.4),pow(1.-u,9.));
        gl_FragColor=vec4(c,density*.9);}`);
    for(const side of [-1,1]){
      const mount=new THREE.Group();mount.rotation.y=side<0?Math.PI:0;mount.position.y=SIDE_FLAME.height;this.mounts.add(mount);
      const body=new THREE.Mesh(nozzleGeometry,steel);body.position.x=-.16;
      const mouth=new THREE.Mesh(mouthGeometry,dark);mouth.position.x=.065;
      const lip=new THREE.Mesh(rimGeometry,rim);lip.position.x=.07;mount.add(body,mouth,lip);
      const flames=new THREE.Group();flames.position.x=.09;mount.add(flames);
      for(const angle of [0,Math.PI/2]){const sheet=new THREE.Mesh(plane,fire);sheet.rotation.x=angle;flames.add(sheet);}
      this.jets.push({side,mount,flames});
    }
    this.cosmetics = new THREE.Group(); this.root.add(this.cosmetics);
    this.spoiler = createNeonSpoiler(keep); this.cosmetics.add(this.spoiler);
    this.crown = createHoloCrown(keep, this.time); this.cosmetics.add(this.crown);
    this.reset(false);
  }
  reset(unlocked=false){this.flame.reset(unlocked);this.hitTargets.clear();this.root.visible=false;this.time.value=0;this.power.value=0;this.readyPrevious=false;this.emission=0;}
  fire(unlocked,inVehicle=true){
    if(!this.flame.fire(unlocked,inVehicle))return false;
    this.hitTargets.clear();this.readyPrevious=false;this.emission=.04;this.onSound?.('sideFlame');return true;
  }
  update(dt,{position,heading,perks,inVehicle=true,scale=1,cosmetics=[]},targets=[],rivals=[]){
    this.time.value+=dt;this.flame.sync(perks.sideFlameUnlocked);
    const wasActive=this.flame.active>0;
    this.flame.update(dt,inVehicle);
    const active=inVehicle&&(wasActive||this.flame.active>0);
    this.root.visible=perks.ledUnlocked||perks.sideFlameUnlocked||cosmetics.length>0;
    this.cosmetics.visible=true;this.spoiler.visible=cosmetics.includes("neonSpoiler");this.crown.visible=cosmetics.includes("holoCrown");
    this.cosmetics.scale.setScalar(scale);this.crown.rotation.y=this.time.value*.25;this.crown.position.y=2.58+Math.sin(this.time.value*1.7)*.045;
    this.root.position.copy(position);this.root.rotation.y=heading;
    const halfWidth=1.05*scale,halfLength=1.9*scale;
    this.led.visible=perks.ledUnlocked;this.led.scale.set(halfWidth+.56,1,halfLength+.42);
    this.mounts.visible=perks.sideFlameUnlocked;
    this.power.value=active?Math.min(1,this.flame.active/.14+.05):0;
    for(const [i,jet] of this.jets.entries()){
      jet.mount.position.x=jet.side*halfWidth;
      let length=SIDE_FLAME.range;
      if(active)for(let d=0;d<=SIDE_FLAME.range;d+=.3){
        this.sample.set(jet.side*(halfWidth+d),0,0).applyAxisAngle(THREE.Object3D.DEFAULT_UP,heading).add(position);
        if(!this.isClear(this.sample.x,this.sample.z)){length=Math.max(0,d-.15);break;}
      }
      this.lengths[i]=length;jet.flames.scale.x=length/SIDE_FLAME.range;jet.flames.visible=active&&length>.1;
    }
    if(active){
      const steps=this.readyPrevious?Math.min(24,Math.max(1,Math.ceil(this.previous.distanceTo(position)/.4))):1;
      const check=(actor,center,radius,rival)=>{
        if(this.hitTargets.has(actor))return;
        for(let step=1;step<=steps;step++){
          this.sample.copy(this.readyPrevious?this.previous:position).lerp(position,step/steps);
          if(!sideFlameHits(this.sample,heading,center,radius,halfWidth,this.lengths))continue;
          this.hitTargets.add(actor);
          if(rival)this.onRivalHit?.(actor,'fire',center);
          else this.onTargetHit?.(actor,'fire',`sideflame:${this.flame.serial}`);
          this.effects.impact(center,'fire');break;
        }
      };
      for(const actor of targets){if(actor.gone||actor.mode==='fall'||!actor.holder?.visible)continue;this.target.copy(actor.holder.position);this.target.y+=actor.hitHeight??1;check(actor,this.target,actor.hitRadius??.65,false);}
      for(const rival of rivals){this.target.copy(rival.root.position);this.target.y+=.8;check(rival,this.target,1.3,true);}
      this.emission+=dt;
      if(this.emission>=1/30){this.emission%=1/30;for(const [i,jet] of this.jets.entries()){
        this.direction.set(jet.side,0,0).applyAxisAngle(THREE.Object3D.DEFAULT_UP,heading);
        this.origin.copy(position).addScaledVector(this.direction,halfWidth);this.origin.y+=SIDE_FLAME.height;
        this.effects.lateralJet(this.origin,this.direction,this.lengths[i],this.power.value);
      }}
    }
    this.previous.copy(position);this.readyPrevious=active;
  }
  get state(){return this.flame.state;}
  dispose(){this.root.removeFromParent();this.resources.forEach(r=>r.dispose());}
}
