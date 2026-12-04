import * as THREE from 'three';

// Analytic bubble sprites preserve a transparent centre, a bright curved rim
// and a tiny highlight without a screen-sized refraction render pass.
const vertexShader = `
  attribute vec4 bubbleSeed;
  uniform float waterTime, bubbleScale, wakeSpeed, wakeHeading, wakeActive;
  uniform vec3 waterOrigin;
  varying float vBubbleFade;
  #include <fog_pars_vertex>
  void main(){
    vec3 p;
    #ifdef BUBBLE_WAKE
      float age=fract(bubbleSeed.w + waterTime*.5);
      vec2 rear=vec2(sin(wakeHeading),cos(wakeHeading));
      vec2 side=vec2(rear.y,-rear.x);
      p=waterOrigin;
      p.xz+=rear*(2.0+age*(3.0+wakeSpeed*1.5))+side*(bubbleSeed.x*1.8+sin(age*8.0+bubbleSeed.w*12.0)*.3);
      p.y+=.25+age*(2.0+bubbleSeed.y*3.0);
      vBubbleFade=(1.0-smoothstep(.65,1.0,age))*wakeActive;
    #else
      p.xz=waterOrigin.xz+mod(bubbleSeed.xz-waterOrigin.xz+vec2(65.),vec2(130.))-vec2(65.);
      p.y=mod(bubbleSeed.y+waterTime*(.65+bubbleSeed.w*.9),28.)-.5;
      p.x+=sin(p.y*.55+bubbleSeed.w*19.)*.4;
      p.z+=cos(p.y*.38+bubbleSeed.w*11.)*.35;
      vBubbleFade=smoothstep(-.5,.9,p.y)*(1.-smoothstep(23.,27.5,p.y));
    #endif
    vec4 mvPosition=viewMatrix*vec4(p,1.0);
    gl_Position=projectionMatrix*mvPosition;
    gl_PointSize=clamp((.12+bubbleSeed.w*.43)*bubbleScale/max(1.,-mvPosition.z),1.,52.);
    vBubbleFade*=smoothstep(.8,2.5,-mvPosition.z);
    #include <fog_vertex>
  }`;
const fragmentShader = `
  varying float vBubbleFade;
  #include <fog_pars_fragment>
  void main(){
    vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p);
    if(r>1.||vBubbleFade<.005)discard;
    float z=sqrt(1.-r),rim=pow(1.-z,2.3);
    float highlight=exp(-dot(p-vec2(-.34,-.4),p-vec2(-.34,-.4))*75.);
    float lower=exp(-dot(p-vec2(.3,.51),p-vec2(.3,.51))*48.)*.3;
    float alpha=(.025+rim*.62+highlight*.7+lower)*vBubbleFade*(1.-smoothstep(.93,1.,r));
    gl_FragColor=vec4(mix(vec3(.27,.65,.72),vec3(.84,.97,1.),rim*.6+highlight),alpha);
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function createUnderwaterAtmosphere(root,{geo,mat}) {
  let seed=71295;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const time={value:0},origin={value:new THREE.Vector3()},speed={value:0},heading={value:0},active={value:0};
  function particles(count,wake){
    const values=[];for(let i=0;i<count;i++)values.push(wake?rand()*2-1:rand()*130,wake?rand():rand()*28,rand()*130,rand());
    const geometry=geo(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(count*3),3));geometry.setAttribute('bubbleSeed',new THREE.Float32BufferAttribute(values,4));
    const material=mat(new THREE.ShaderMaterial({vertexShader,fragmentShader,defines:wake?{BUBBLE_WAKE:1}:{},uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),waterTime:time,waterOrigin:origin,bubbleScale:{value:650},wakeSpeed:speed,wakeHeading:heading,wakeActive:active},transparent:true,depthWrite:false,fog:true}));
    const points=new THREE.Points(geometry,material);points.name=wake?'Estela de burbujas del vehiculo':'Burbujas ascendentes alrededor de la pista';points.frustumCulled=false;points.renderOrder=3;root.add(points);return points;
  }
  const ambient=particles(950,false),wake=particles(150,true);
  return {ambient,wake,setQuality(tier){ambient.geometry.setDrawRange(0,tier==='low'?320:tier==='medium'?600:950);wake.geometry.setDrawRange(0,tier==='low'?55:150);},
    update(elapsed,position,motion={}){time.value=elapsed;origin.value.copy(position);speed.value=Math.abs(motion.speed||0);heading.value=motion.heading||0;active.value=motion.onFoot?0:THREE.MathUtils.clamp(speed.value/11,0,1);},
  };
}
