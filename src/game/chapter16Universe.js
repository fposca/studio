import * as THREE from "three";

const PANORAMA = new URL("../assets/environments/sky-space-nebula-v3.png", import.meta.url).href;

// Camera rotation only: the distant universe cannot clip at the gameplay camera's far plane.
// One panorama draw, no extra lights, postprocessing or render loop.
export function createChapter16Universe(root) {
  let alive = true, loaded = false, failed = false, texture = null;
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { panorama: { value: null }, ready: { value: 0 }, time: { value: 0 }, vision: { value: 0 }, rage: { value: 0 }, calm: { value: 0 } },
    vertexShader: `varying vec2 vUv;varying vec3 vDirection;
      void main(){vUv=uv;vDirection=mat3(modelMatrix)*position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*vDirection,1.);
        gl_Position=clip.xyww;}`,
    fragmentShader: `uniform sampler2D panorama;uniform float ready,time,vision,rage,calm;
      varying vec2 vUv;varying vec3 vDirection;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec2 uv=vec2(fract(vUv.x*2.+.18),abs(fract(vUv.y+.25)*2.-1.));
        // Equal angular scale on both axes preserves cloud proportions; mirrored latitude avoids polar seams.
        float edge=smoothstep(0.,.09,uv.x)*(1.-smoothstep(.91,1.,uv.x));
        vec3 sky=mix(texture2D(panorama,vec2(fract(uv.x+.5),uv.y)).rgb,texture2D(panorama,uv).rgb,edge);
        float lum=dot(sky,vec3(.2126,.7152,.0722));
        sky=mix(sky,vec3(lum)*vec3(.83,.93,1.13),.23);
        float horizon=.18+.82*smoothstep(-.25,.35,normalize(vDirection).y);
        sky*=.48*horizon;
        float sparkle=1.+.035*sin(time*.35+uv.x*211.+uv.y*67.);
        sky*=sparkle;
        vec2 cell=vUv*vec2(1300.,650.);float star=step(.998,hash(floor(cell)))*(1.-smoothstep(.04,.48,length(fract(cell)-.5)));
        vec3 fallback=vec3(.004,.008,.019)+star*vec3(.34,.47,.66);
        vec3 color=mix(fallback,sky+star*vec3(.22,.32,.43),ready);
        color=mix(color,color*vec3(1.35,.42,.55),rage*.7);
        color=mix(color,color*vec3(.55,.9,1.05),calm*.7);
        color=mix(color,color*vec3(.37,.9,.65),vision*.65);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1,48,24),material);
  sky.name="chapter16-universe-panorama";sky.renderOrder=-1000;sky.frustumCulled=false;
  sky.userData.invasionVisionPreserve=true;root.add(sky);
  texture = new THREE.TextureLoader().load(PANORAMA, map => {
    if(!alive){map.dispose();return;}
    map.colorSpace=THREE.SRGBColorSpace;map.minFilter=THREE.LinearFilter;map.magFilter=THREE.LinearFilter;
    map.generateMipmaps=false;map.needsUpdate=true;material.uniforms.ready.value=1;loaded=true;
  }, undefined, () => { failed=true; });
  // Assign immediately: the fallback remains valid while the image loads.
  material.uniforms.panorama.value=texture;
  return {
    update(time,vision,state,dt=0){material.uniforms.time.value=time;material.uniforms.vision.value=Number(vision);material.uniforms.rage.value=THREE.MathUtils.damp(material.uniforms.rage.value,state?.red||0,1.2,dt);material.uniforms.calm.value=THREE.MathUtils.damp(material.uniforms.calm.value,state?.cyan||0,1.2,dt);},
    get status(){return {loaded,failed};},
    dispose(){alive=false;texture.dispose();}, // Shader uniforms aren't traversed by disposeObjects.
  };
}
