import * as THREE from 'three';

// Keep the material detail in reusable maps and a single ocean draw. Reflections
// are captured once, so the coast does not require a second render every frame.
export function madrynSurfaceMaps(canvas, random) {
  function repeat(texture) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  }
  const asphalt = repeat(canvas(1024, 1024, (c,w,h) => {
    const pixels = c.createImageData(w,h);
    for (let i=0;i<w*h;i++) {
      const grain=random(),v=48+grain*31+(random()>.986?37:0);
      pixels.data.set([v*.97,v,v*1.015,255],i*4);
    }
    c.putImageData(pixels,0,0);
    for(let i=0;i<4800;i++) {
      const x=random()*w,y=random()*h,r=.4+random()*1.3;
      c.fillStyle=i%4?'#d0c5ab28':'#121d2370';
      c.beginPath();c.ellipse(x,y,r*1.35,r,random()*6.28,0,6.28);c.fill();
    }
  }));
  const paving = repeat(canvas(1024,1024,(c,w,h)=>{
    c.fillStyle='#767970';c.fillRect(0,0,w,h);
    for(let row=0;row<16;row++)for(let col=-1;col<8;col++){
      const x=col*128+(row%2)*64,y=row*64,v=156+random()*24;
      c.fillStyle=`rgb(${v+9},${v+5},${v-8})`;c.fillRect(x+2,y+2,124,60);
      c.fillStyle='#fff9e84b';c.fillRect(x+3,y+3,122,2);
      c.fillStyle='#3e46412c';c.fillRect(x+3,y+58,122,3);
    }
    for(let i=0;i<35000;i++){c.fillStyle=i%2?'#ede2c622':'#4e504b20';c.fillRect(random()*w,random()*h,1+random()*2,1+random()*2);}
  }));
  const stone = repeat(canvas(512,512,(c,w,h)=>{
    c.fillStyle='#b9b6a7';c.fillRect(0,0,w,h);
    for(let i=0;i<24000;i++){const v=95+random()*118;c.fillStyle=`rgba(${v+8},${v+5},${v},.19)`;c.fillRect(random()*w,random()*h,1+random()*3,1+random()*2);}
    c.fillStyle='#777b7325';c.fillRect(0,h-14,w,14);
  }));
  const metal = repeat(canvas(512,256,(c,w,h)=>{
    c.fillStyle='#c0c8c5';c.fillRect(0,0,w,h);
    for(let i=0;i<1100;i++){const y=random()*h;c.strokeStyle=i%2?'#ffffff20':'#36485212';c.lineWidth=.5;c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
  }));
  const paint = repeat(canvas(256,256,(c,w,h)=>{
    c.fillStyle='#f2eee0';c.fillRect(0,0,w,h);
    for(let i=0;i<6500;i++){c.fillStyle=i%5?'#bbb9ab28':'#474d4b6a';c.fillRect(random()*w,random()*h,1+random()*1.8,.5+random()*1.6);}
  }));
  const gravel = repeat(canvas(512,512,(c,w,h)=>{
    c.fillStyle='#76716a';c.fillRect(0,0,w,h);
    for(let i=0;i<7500;i++){
      const x=random()*w,y=random()*h,r=1+random()*4,v=78+random()*86;
      c.fillStyle='#2c353750';c.beginPath();c.ellipse(x+1,y+1,r*1.3,r*.75,0,0,6.28);c.fill();
      c.fillStyle=`rgb(${v+7},${v+3},${v})`;c.beginPath();c.ellipse(x,y,r*1.3,r*.75,0,0,6.28);c.fill();
    }
  }));
  return {asphalt,paving,stone,metal,paint,gravel};
}

export function madrynAsphaltMaterial(map) {
  const material=new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.024,roughness:.86});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vCoastalRoad; varying vec2 vCoastalUv;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvCoastalRoad=(modelMatrix*vec4(transformed,1.)).xyz;vCoastalUv=uv;');
    shader.fragmentShader=`varying vec3 vCoastalRoad;varying vec2 vCoastalUv;
      float roadHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float roadNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(roadHash(i),roadHash(i+vec2(1.,0.)),f.x),mix(roadHash(i+vec2(0.,1.)),roadHash(i+1.),f.x),f.y);}
      `+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float lane=vCoastalUv.x*4.-14.;
      float mottling=roadNoise(vCoastalRoad.xz*.13)*.16+roadNoise(vCoastalRoad.xz*.61)*.07;
      float wear=exp(-pow((abs(lane)-3.5)*.9,2.))*.10+exp(-pow((abs(lane)-5.1)*1.6,2.))*.045;
      float dust=smoothstep(10.8,14.,abs(lane))*(.5+.5*roadNoise(vCoastalRoad.xz*.65));
      diffuseColor.rgb*=.86+mottling-wear;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.205,.17),dust*.27);
    `);
  };
  material.customProgramCacheKey=()=> 'madryn-road-v2';
  return material;
}

export function madrynShoreX(z) {
  return 247 + Math.sin(z*.021)*4.5 + Math.sin(z*.071)*1.8;
}

export function createMadrynOcean({scene,renderer,root,geo,mat}) {
  let alive=true;
  const target=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const capturePosition=new THREE.Vector3(256,1.4,-60);
  const uniforms={oceanTime:{value:0},oceanDetail:{value:1},coastReflection:{value:target.texture},reflectionReady:{value:0},fogColor:{value:scene.fog.color.clone()}};
  const material=mat(new THREE.ShaderMaterial({uniforms,side:THREE.FrontSide,
    vertexShader:`uniform float oceanTime;varying vec3 vSea;
      float shore(float z){return 247.+sin(z*.021)*4.5+sin(z*.071)*1.8;}
      void main(){vec4 p=modelMatrix*vec4(position,1.);vec2 q=p.xz;
        float swell=sin(dot(q,vec2(.075,.021))-oceanTime*.83)*.20+sin(dot(q,vec2(-.026,.14))+oceanTime*1.17)*.09;
        p.y+=swell*smoothstep(-1.,28.,p.x-shore(p.z));vSea=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`uniform float oceanTime;uniform float oceanDetail;uniform float reflectionReady;uniform samplerCube coastReflection;uniform vec3 fogColor;varying vec3 vSea;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      float shore(float z){return 247.+sin(z*.021)*4.5+sin(z*.071)*1.8;}
      float surface(vec2 p,float t){
        float swell=sin(dot(p,vec2(.075,.021))-t*.83)*.20+sin(dot(p,vec2(-.026,.14))+t*1.17)*.09;
        float ripple=noise(p*vec2(.58,1.38)+vec2(-t*.16,t*.11))*.08;
        float fine=noise(p*vec2(1.77,3.1)-vec2(t*.21,t*.14))*.025*oceanDetail;
        return swell+ripple+fine;
      }
      void main(){vec2 p=vSea.xz;float t=oceanTime,bank=p.x-shore(p.y);
        float h=surface(p,t);
        vec2 slope=vec2(surface(p+vec2(.12,0.),t)-h,surface(p+vec2(0.,.12),t)-h)/.12;
        vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
        vec3 eye=normalize(cameraPosition-vSea),direction=reflect(-eye,normal);
        float facing=max(0.,dot(normal,eye));
        float fresnel=.045+.65*pow(1.-facing,4.1);
        float depth=smoothstep(0.,160.,bank);
        float cloud=noise(p*.026+vec2(t*.012,0.));
        vec3 body=mix(vec3(.009,.105,.13),vec3(.006,.03,.07),depth);
        body*=.89+cloud*.19;
        vec3 sky=mix(vec3(.11,.28,.43),vec3(.045,.16,.31),clamp(direction.y*1.7,0.,1.));
        vec3 reflection=mix(sky,textureCube(coastReflection,direction,1.4).rgb,reflectionReady*.38);
        vec3 color=mix(body,reflection*.8,fresnel);
        vec3 sun=normalize(vec3(-.66,1.,.69));
        float highlight=pow(max(0.,dot(reflect(-sun,normal),eye)),240.);
        color+=vec3(1.,.88,.64)*highlight*.62;
        float beachNoise=noise(p*vec2(.36,.8)+vec2(-t*.13,t*.06));
        float wash=sin(bank*1.12-t*1.22+beachNoise*2.4);
        float breakers=smoothstep(.53,.97,wash)*(1.-smoothstep(1.,9.,bank))*smoothstep(-1.4,.3,bank);
        float lace=smoothstep(.42,.79,noise(p*4.7+vec2(-t*.31,t*.19))*.7+noise(p*9.1+vec2(t*.13,-t*.07))*.3);
        float foam=breakers*(.12+.88*lace);
        float whitecap=smoothstep(.24,.31,h)*smoothstep(.69,.86,noise(p*.8-t*.03))*.14*oceanDetail;
        color=mix(color,vec3(.69,.81,.79),clamp(foam*.58+whitecap,0.,.7));
        float haze=smoothstep(520.,1250.,distance(cameraPosition,vSea));color=mix(color,fogColor,haze*.85);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const high=geo(new THREE.PlaneGeometry(1800,1800,128,128)),low=geo(new THREE.PlaneGeometry(1800,1800,48,48));
  const mesh=new THREE.Mesh(high,material);mesh.name='Golfo Nuevo / oleaje, reflejos y espuma';mesh.rotation.x=-Math.PI/2;mesh.position.set(1080,-1.02,0);root.add(mesh);
  const ready=Promise.resolve().then(()=>{
    if(!alive||!renderer)return;
    const reflectionScene=new THREE.Scene();reflectionScene.background=scene.background;reflectionScene.fog=scene.fog;
    const clone=root.clone(true),copies=new Map();reflectionScene.add(clone);
    scene.children.filter(o=>o.isLight).forEach(light=>reflectionScene.add(light.clone()));
    clone.traverse(object=>{
      if(object.geometry===mesh.geometry||/Ballena franca|Espuma del salto/.test(object.name)){object.visible=false;return;}
      if(!object.material)return;
      const convert=source=>{
        if(!copies.has(source))copies.set(source,source.isMeshStandardMaterial?new THREE.MeshLambertMaterial({color:source.color,map:source.map,side:source.side,transparent:source.transparent,opacity:source.opacity,emissive:source.emissive,alphaTest:source.alphaTest}):source.clone());
        return copies.get(source);
      };
      object.material=Array.isArray(object.material)?object.material.map(convert):convert(object.material);
      object.castShadow=object.receiveShadow=false;
    });
    const shadows=renderer.shadowMap.enabled;
    renderer.shadowMap.enabled=false;
    try{reflectionScene.updateMatrixWorld(true);const camera=new THREE.CubeCamera(.3,1200,target);camera.position.copy(capturePosition);camera.update(renderer,reflectionScene);uniforms.reflectionReady.value=1;}
    finally{renderer.shadowMap.enabled=shadows;copies.forEach(m=>m.dispose());clone.traverse(o=>{if(o.isInstancedMesh)o.dispose();});reflectionScene.clear();}
  });
  return {ready,update(time){uniforms.oceanTime.value=time;},setQuality(tier){const simple=tier==='low'||tier==='medium';uniforms.oceanDetail.value=simple?.4:1;mesh.geometry=simple?low:high;},dispose(){alive=false;target.dispose();}};
}
