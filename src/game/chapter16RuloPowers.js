import * as THREE from "three";
import { chapter16EffectBudget } from "./chapter16PresentationState.js";

const surfaceVertex = `
varying vec2 vUv; varying vec3 vLocal; varying vec3 vNormalView; varying vec3 vView;
void main(){vUv=uv;vLocal=position;vec4 mv=modelViewMatrix*vec4(position,1.);
vNormalView=normalize(normalMatrix*normal);vView=-mv.xyz;gl_Position=projectionMatrix*mv;}`;

// Decorative time is frozen by the chapter on pause/reduced motion. Attack ages
// and radii always come from the existing combat clock, never from these shaders.
export function createChapter16RuloPowers(root, mobile = false, resonator = null) {
  const shared = { time:{value:0}, vision:{value:0}, stability:{value:1} };
  const segments = mobile ? 64 : 96;
  function shader(name, fragmentShader, uniforms = {}, vertexShader = surfaceVertex) {
    const material = new THREE.ShaderMaterial({ name, uniforms:{...shared,...uniforms}, vertexShader, fragmentShader,
      transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false });
    return material;
  }
  function mesh(parent, geometry, material, name) {
    const object = new THREE.Mesh(geometry,material);
    object.name=name;object.userData.invasionVisionPreserve=true;parent.add(object);return object;
  }
  function group(name) {
    const object = new THREE.Group();object.name=name;object.visible=false;root.add(object);return object;
  }

  function pulse(name, color, width) {
    const object=group(name);
    const uniforms={ radius:{value:1}, strength:{value:1}, tint:{value:new THREE.Color(color)}, width:{value:width} };
    const floor=shader(`${name} / ionized wake`, `
      varying vec3 vLocal;uniform float radius;uniform float width;uniform float time;
      uniform float strength;uniform vec3 tint;
      void main(){vec2 p=vLocal.xz;float d=length(p)*(radius+.8);float delta=d-radius;
        float a=atan(p.y,p.x);float edge=exp(-abs(delta)*42.);
        float wake=exp(-abs(delta)*4.5)*(1.-smoothstep(0.,width,delta));
        float threads=pow(.5+.5*sin(a*37.+sin(a*13.-time*2.)*2.-delta*38.+time*6.),5.);
        float band=1.-smoothstep(width*.65,width,abs(delta));
        float alpha=(edge*.85+wake*(.25+threads*.48))*band*strength;
        gl_FragColor=vec4(mix(tint,vec3(.85,.97,1.),edge*.76),alpha);
        #include <colorspace_fragment>
      }`,uniforms,`
      varying vec3 vLocal;uniform float radius;
      void main(){vLocal=position;vec3 p=position;p.xz*=radius+.8;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`);
    const disc=new THREE.CircleGeometry(1,segments);disc.rotateX(-Math.PI/2);
    disc.boundingSphere=new THREE.Sphere(new THREE.Vector3(),14);
    mesh(object,disc,floor,`${name}:ground`);
    const crest=shader(`${name} / plasma crest`, `
      varying vec2 vUv;uniform float time;uniform float strength;uniform vec3 tint;
      void main(){float electric=pow(.5+.5*sin(vUv.x*150.+sin(vUv.x*57.-time*2.)*3.-vUv.y*11.),9.);
        float rim=pow(1.-vUv.y,1.7)*(.12+electric*.72);
        float fringe=1.-smoothstep(.45,1.,vUv.y);
        gl_FragColor=vec4(mix(tint,vec3(.9,.84,1.),electric*.6),rim*fringe*strength);
        #include <colorspace_fragment>
      }`,uniforms,`
      varying vec2 vUv;uniform float radius;uniform float time;
      void main(){vUv=uv;vec3 p=position;p.xz*=radius;
        p.y=(p.y+.5)*(.5+.18*sin(uv.x*100.+time*2.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`);
    crest.side=THREE.DoubleSide;
    const cylinder=new THREE.CylinderGeometry(1,1,1,segments,1,true);
    cylinder.boundingSphere=new THREE.Sphere(new THREE.Vector3(),14);
    mesh(object,cylinder,crest,`${name}:crest`);
    return {object,uniforms};
  }
  const shock=pulse("rulo-shockwave",0xd462ff,.65);
  const anomaly=pulse("rulo-anomaly-pulse",0xff519f,.55);
  anomaly.object.position.set(0,.1,-25);
  const charge=pulse("rulo-wave-charge",0xb45bff,.22);

  const beam=group("rulo-plasma-beam");
  const beamUniforms={ power:{value:0}, alpha:{value:1} };
  const cylinder=new THREE.CylinderGeometry(1,1,10,mobile?12:20,1,true);
  cylinder.rotateX(Math.PI/2);cylinder.translate(0,0,5);
  function beamLayer(radius, layer) {
    const material=shader(`Rulo / beam layer ${layer}`,`
      varying vec2 vUv;uniform float time;uniform float power;uniform float alpha;uniform float layer;
      void main(){float ends=smoothstep(0.,.018,vUv.y)*(1.-smoothstep(.96,1.,vUv.y));
        float braid=pow(.5+.5*sin(vUv.x*18.8496+vUv.y*55.-time*13.+sin(vUv.y*80.+time*3.)*.7),12.);
        float flow=.55+.45*pow(.5+.5*sin(vUv.y*90.-time*20.),3.);
        vec3 color=layer<.5?vec3(.8,.98,1.):layer<1.5?vec3(.16,.77,1.):vec3(.48,.16,1.);
        float opacity=layer<.5?.92:layer<1.5?.13+braid*.8:.045+braid*.14;
        gl_FragColor=vec4(color,opacity*ends*alpha*(.7+flow*.3));
        #include <colorspace_fragment>
      }`,{...beamUniforms,layer:{value:layer}});
    const object=mesh(beam,cylinder,material,`rulo-beam:layer-${layer}`);
    object.scale.set(radius,radius,1);return object;
  }
  const beamLayers=[beamLayer(.075,0),beamLayer(.25,1),beamLayer(.55,2)];
  const emitterMaterial=shader("Rulo / charging plasma",`
    varying vec3 vLocal;varying vec3 vNormalView;varying vec3 vView;
    uniform float time;uniform float power;
    void main(){float rim=pow(1.-abs(dot(normalize(vNormalView),normalize(vView))),2.);
      float arcs=pow(.5+.5*sin(vLocal.y*32.+sin(vLocal.x*24.+time*3.)*2.-time*7.),7.);
      gl_FragColor=vec4(mix(vec3(.38,.18,.9),vec3(.65,.94,1.),power),(.25+rim*.45+arcs*.35)*(.4+power*.6));
      #include <colorspace_fragment>
    }`,beamUniforms);
  const emitter=mesh(beam,new THREE.SphereGeometry(.36,mobile?16:24,16),emitterMaterial,"rulo-beam:emitter");
  emitter.position.z=.25;
  const coronaMaterial=shader("Rulo / muzzle corona",`
    varying vec2 vUv;uniform float time;uniform float power;
    void main(){float streak=.2+.8*pow(.5+.5*sin(vUv.x*75.-time*7.),4.);
      gl_FragColor=vec4(.54,.75,1.,streak*(.22+power*.65));
      #include <colorspace_fragment>
    }`,beamUniforms);
  const corona=mesh(beam,new THREE.TorusGeometry(.47,.025,5,mobile?32:48),coronaMaterial,"rulo-beam:corona");
  corona.position.z=.28;
  const target=mesh(beam,new THREE.TorusGeometry(.34,.025,5,32),coronaMaterial,"rulo-beam:terminal");
  target.position.z=9.98;
  const telegraphMaterial=shader("Rulo / directional charge warning",`
    varying vec2 vUv;uniform float time;uniform float power;uniform float alpha;
    void main(){float side=abs(vUv.x-.5)*2.;float edge=smoothstep(.86,.94,side)*(1.-smoothstep(.97,1.,side));
      float dash=step(.43,fract(vUv.y*15.-time*.9));
      float arrow=pow(1.-abs(sin((vUv.y*10.-abs(vUv.x-.5)*2.-time*.7)*3.14159)),20.);
      float ends=smoothstep(0.,.04,vUv.y)*(1.-smoothstep(.96,1.,vUv.y));
      gl_FragColor=vec4(.42,.3,1.,(edge*dash*.55+arrow*.18+(1.-side)*.035)*ends*alpha);
      #include <colorspace_fragment>
    }`,beamUniforms);
  const laneGeometry=new THREE.PlaneGeometry(1.3,10);laneGeometry.rotateX(-Math.PI/2);laneGeometry.translate(0,-1.15,5);
  mesh(beam,laneGeometry,telegraphMaterial,"rulo-beam:warning-lane");

  const count=mobile?32:64, seeds=new Float32Array(count*3);
  for(let i=0;i<count;i++)seeds.set([(i+.5)/count,(i*.618034)%1,(i*.381966)%1],i*3);
  const sparkGeometry=new THREE.BufferGeometry();sparkGeometry.setAttribute("position",new THREE.BufferAttribute(seeds,3));
  const sparkMaterial=shader("Rulo / beam ion sparks",`
    varying float vLife;uniform float alpha;
    void main(){float d=length(gl_PointCoord-.5);float glow=1.-smoothstep(.03,.5,d);
      gl_FragColor=vec4(.56,.8,1.,glow*vLife*alpha);
      #include <colorspace_fragment>
    }`,beamUniforms,`
    uniform float time;uniform float power;varying float vLife;
    void main(){float life=fract(position.x+time*(.55+power*.65));float angle=position.y*6.28318+time;
      float radius=.12+position.z*.42;vec3 p=vec3(cos(angle)*radius,sin(angle)*radius,life*10.);
      vLife=sin(life*3.14159);vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;gl_PointSize=clamp(65./max(1.,-mv.z),1.,7.);}`);
  const sparks=new THREE.Points(sparkGeometry,sparkMaterial);sparks.frustumCulled=false;beam.add(sparks);

  const shieldUniforms={ exposed:{value:0}, impact:{value:0} };
  const shieldMaterial=shader("Rulo / spectral lattice shield",`
    varying vec2 vUv;varying vec3 vLocal;varying vec3 vNormalView;varying vec3 vView;
    uniform float time;uniform float vision;uniform float exposed;uniform float impact;
    void main(){vec2 p=vUv*vec2(28.,16.);vec2 cell=vec2(1.,1.73205);
      vec2 a=mod(p,cell)-cell*.5,b=mod(p-cell*.5,cell)-cell*.5;
      vec2 h=dot(a,a)<dot(b,b)?a:b;
      float hex=.5-max(abs(h.x),dot(abs(h),vec2(.5,.866025)));
      float lines=1.-smoothstep(.012,.046,hex);
      float rim=pow(1.-abs(dot(normalize(vNormalView),normalize(vView))),2.5);
      float scan=pow(.5+.5*sin(vLocal.y*16.-time*2.),18.);
      float ripple=exp(-abs(length(vUv-vec2(.5,.5))-(1.-impact)*.9)*55.)*impact;
      vec3 tint=mix(vec3(.46,.16,.85),vec3(.15,.9,.88),exposed*vision);
      gl_FragColor=vec4(mix(tint,vec3(.8,.94,1.),impact),.018+rim*.42+lines*(.06+scan*.13)+scan*.15+impact*.12+ripple*.6);
      #include <colorspace_fragment>
    }`,shieldUniforms);
  const shield=mesh(root,new THREE.SphereGeometry(1.6,mobile?32:48,24),shieldMaterial,"rulo-spectral-shield");
  shield.visible=false;
  // The resonator is the visible anchor of the shield, with an actual metal
  // casing and an energized inner ring instead of the former solid neon torus.
  if(resonator){
    const [housing,heart]=resonator.children;
    housing.material=new THREE.MeshStandardMaterial({color:0x172538,metalness:.82,roughness:.28});
    const resonatorMaterial=shader("Rulo / resonator current",`
      varying vec2 vUv;uniform float time;uniform float exposed;
      void main(){float flow=pow(fract(vUv.x-time*.18),5.);
        float ticks=pow(.5+.5*sin(vUv.x*201.),12.);
        gl_FragColor=vec4(mix(vec3(.18,.65,.82),vec3(.65,1.,.95),flow),.35+flow*.5+ticks*.25+exposed*.15);
        #include <colorspace_fragment>
      }`,shieldUniforms);
    for(const r of [.79,1.05])mesh(resonator,new THREE.TorusGeometry(r,.022,5,48),resonatorMaterial,"rulo-resonator:circuit");
    heart.geometry.dispose();heart.geometry=new THREE.SphereGeometry(.33,24,16);
    heart.material=shader("Rulo / resonator plasma",emitterMaterial.fragmentShader,{power:{value:.75}});
    heart.userData.invasionVisionPreserve=true;
    const ticks=new THREE.InstancedMesh(new THREE.BoxGeometry(.045,.1,.16),housing.material,16);
    const matrix=new THREE.Matrix4(),rotation=new THREE.Quaternion(),position=new THREE.Vector3(),scale=new THREE.Vector3(1,1,1);
    for(let i=0;i<16;i++){const angle=i*Math.PI/8;position.set(Math.sin(angle)*.93,Math.cos(angle)*.93,.12);
      rotation.setFromAxisAngle(new THREE.Vector3(0,0,1),-angle);matrix.compose(position,rotation,scale);ticks.setMatrixAt(i,matrix);}
    ticks.instanceMatrix.needsUpdate=true;ticks.userData.invasionVisionPreserve=true;resonator.add(ticks);
  }
  const linkMaterial=shader("Rulo / energy conduits",`
    varying vec2 vUv;uniform float time;uniform float stability;
    void main(){float strand=pow(.5+.5*sin(vUv.x*18.8496+vUv.y*45.-time*8.),8.);
      float packet=pow(fract(vUv.y-time*.65),6.);
      gl_FragColor=vec4(mix(vec3(.4,.13,.86),vec3(.46,1.,.95),packet),(.12+strand*.62+packet*.2)*smoothstep(0.,.2,stability)*step(1.-stability,fract(vUv.y*8.-time)));
      #include <colorspace_fragment>
    }`);
  const linkGeometry=new THREE.CylinderGeometry(.095,.095,1,10,1,true);
  const waveLink=mesh(root,linkGeometry,linkMaterial,"rulo-shield-conduit");waveLink.visible=false;
  const filaments=group("rulo-anomaly-conduits");
  const conduits=[-1,1].map(side=>{
    const object=mesh(filaments,linkGeometry,linkMaterial,`rulo-anomaly-conduit:${side}`);
    return {object,side};
  });
  const from=new THREE.Vector3(),delta=new THREE.Vector3(),axis=new THREE.Vector3(0,1,0);
  let beamPhase="idle",flashUntil=0;
  return {
    wave:shock.object,beam,shield,waveLink,anomalyPulse:anomaly.object,
    applyQuality(tier){sparkGeometry.setDrawRange(0,Math.min(count,chapter16EffectBudget(tier).sparks));},
    update(time,p,bossPosition,window) {
      shared.time.value=time;shared.vision.value=p.visionActive?1:0;
      shieldUniforms.exposed.value=window>0?1:0;
      shieldUniforms.impact.value=Math.max(0,(flashUntil-time)/.35);
      shared.stability.value=p.anomalyAwake?1-(p.finalReady?3:p.finalInput?.length||0)/3:1;
      filaments.visible=(p.anomalyAwake||p.bossHealth<=6&&!p.shieldBroken)&&!p.defeated&&!p.finalReady;
      if(filaments.visible)for(const {object,side} of conduits){
        from.set(bossPosition.x+side*.32,1.5,bossPosition.z);
        delta.set(side*1.4,3.5,-35).sub(from);
        object.position.copy(from).addScaledVector(delta,.5);object.scale.y=delta.length();
        object.quaternion.setFromUnitVectors(axis,delta.normalize());
      }
      corona.rotation.z=time*.6;
    },
    setWaveRadius(radius){shock.uniforms.radius.value=radius;},
    setAnomalyRadius(radius){anomaly.uniforms.radius.value=radius;},
    setCharge(age,active,bossPosition){
      charge.object.visible=active&&age<.72;
      if(charge.object.visible){charge.object.position.set(bossPosition.x,.11,bossPosition.z);
        charge.uniforms.radius.value=1.7-age;charge.uniforms.strength.value=.2+age*.8;}
    },
    setBeamAge(age){
      const firing=age>1.05&&age<1.55;
      const fade=age>=1.55?Math.max(0,(1.9-age)/.35):1;
      const chargeAmount=THREE.MathUtils.clamp((age-.2)/.85,0,1);
      beamUniforms.power.value=firing?1:chargeAmount*.6;
      beamUniforms.alpha.value=(firing?1:age<1.05?.18+chargeAmount*.14:fade*.6);
      emitter.scale.setScalar((firing?1.15:.35+chargeAmount*.65)*fade);
      beamLayers[0].visible=age>=1.05;
      sparks.visible=firing;
      target.visible=age>=1.05;
      beamPhase=firing?"firing":age<1.05?"charging":"cooling";
    },
    impact(){flashUntil=shared.time.value+.35;},
    hideAttacks(){shock.object.visible=false;beam.visible=false;anomaly.object.visible=false;charge.object.visible=false;},
    get status(){return {beam:beam.visible?beamPhase:"idle",wave:shock.object.visible,
      waveRadius:shock.uniforms.radius.value,shield:shield.visible,link:waveLink.visible,
      anomaly:anomaly.object.visible,chargingWave:charge.object.visible,sparkBudget:Math.min(count,sparkGeometry.drawRange.count)};},
  };
}
