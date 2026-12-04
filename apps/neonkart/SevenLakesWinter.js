import * as THREE from 'three';
import { citySurface } from '../../src/game/buenosAiresArt.js';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';

const snowNoise = `
  float winterHash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float winterNoise(vec2 p) {
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(winterHash(i),winterHash(i+vec2(1,0)),f.x),mix(winterHash(i+vec2(0,1)),winterHash(i+1.),f.x),f.y);
  }
`;

// Add snow to the existing material, retaining its alpha cutout, wind and shadows.
export function winterDust(material, coverage = .8) {
  const compile = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey();
  material.onBeforeCompile = shader => {
    compile(shader);
    shader.uniforms.winterCoverage = { value: coverage };
    shader.vertexShader = 'varying vec3 vWinterPosition; varying vec3 vWinterNormal;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      vec4 winterVertex=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        winterVertex=instanceMatrix*winterVertex;
      #endif
      vWinterPosition=(modelMatrix*winterVertex).xyz;
      vWinterNormal=inverseTransformDirection(transformedNormal,viewMatrix);
      #include <project_vertex>`);
    shader.fragmentShader = `varying vec3 vWinterPosition; varying vec3 vWinterNormal; uniform float winterCoverage;\n${snowNoise}\n` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float snowPatch=winterNoise(vWinterPosition.xz*1.4+vWinterPosition.y*.35);
      float snowTop=smoothstep(-.12,.68,normalize(vWinterNormal).y);
      float snowCover=clamp(winterCoverage*(.3+snowTop*.8)*smoothstep(.12,.6,snowPatch),0.,.97);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.87,.92)*( .88+snowPatch*.12),snowCover);
    `);
  };
  material.customProgramCacheKey = () => `${key}/winter-dust-v1`;
  return material;
}

export function sevenLakesWinterRoad(tile = 4.8) {
  const surface = citySurface('asphalt');
  const material = new THREE.MeshStandardMaterial({
    ...surface, color: 0xa7b4c2, bumpScale: .075, roughness: .98, metalness: .08, side: THREE.DoubleSide,
  });
  material.name = 'Siete Lagos / asfalto del Obelisco, nieve compactada y rodadas';
  material.onBeforeCompile = shader => {
    shader.uniforms.winterRoadWidth = { value: TRACK_WIDTH };
    shader.uniforms.winterRoadTile = { value: tile };
    shader.vertexShader = 'varying vec2 vWinterRoadUv; varying vec3 vWinterRoadPosition;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      vWinterRoadUv=uv; vWinterRoadPosition=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`);
    shader.fragmentShader = `varying vec2 vWinterRoadUv; varying vec3 vWinterRoadPosition;
      uniform float winterRoadWidth; uniform float winterRoadTile; ${snowNoise}\n` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float lateral=vWinterRoadUv.x*winterRoadTile-winterRoadWidth*.5;
      float verge=abs(lateral)/(winterRoadWidth*.5);
      float banks=smoothstep(.65,.97,verge);
      float brokenSnow=winterNoise(vWinterRoadPosition.xz*.35)*.65+winterNoise(vWinterRoadPosition.xz*1.9)*.35;
      float fineSnow=winterNoise(vWinterRoadPosition.xz*7.);
      // Two wheel paths in each lane leave dark, wet asphalt exposed.
      float lane=abs(lateral)-winterRoadWidth*.23;
      float ruts=1.-smoothstep(.48,1.25,abs(abs(lane)-.92)+brokenSnow*.25);
      float centre=1.-smoothstep(.25,1.25,abs(lateral));
      float packed=smoothstep(.35,.74,brokenSnow)*.48+centre*.14;
      float winterRoadSnow=clamp(max(banks*.96,packed)*(1.-ruts*.9),0.,.97);
      vec3 snowColor=mix(vec3(.52,.64,.73),vec3(.89,.94,.97),fineSnow*.32+.62);
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-ruts*.16),snowColor,winterRoadSnow);
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor=mix(max(.32,roughnessFactor),.92,winterRoadSnow);
    `);
  };
  material.customProgramCacheKey = () => 'seven-lakes-winter-asphalt-v2';
  return material;
}

// Raised banks stay outside the drivable ribbon; variation follows the road.
export function sevenLakesSnowBank(side, segments = 500) {
  const positions=[], uvs=[], indices=[], cross=6;
  for(let i=0;i<=segments;i++) {
    const t=i/segments, {position,tangent}=sampleTrack(t), swell=.35+.12*Math.sin(t*88)+.09*Math.sin(t*213);
    for(let j=0;j<=cross;j++) {
      const f=j/cross, lane=side*(TRACK_WIDTH/2+.08+f*3.7);
      positions.push(position.x+tangent.z*lane, -.09+Math.sin(f*Math.PI)*swell, position.z-tangent.x*lane);
      uvs.push(f*1.8,t*TRACK_LENGTH/3);
      if(i<segments&&j<cross){const k=i*(cross+1)+j;indices.push(k,k+cross+1,k+1,k+1,k+cross+1,k+cross+2);}
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

export class SevenLakesSnowfall {
  constructor(parent, renderer) {
    this.renderer=renderer;this.viewport=new THREE.Vector2();
    let seed=7441;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const count=3600, positions=new Float32Array(count*3), sizes=new Float32Array(count);
    for(let i=0;i<count;i++){positions.set([random()*110,random()*38,random()*110],i*3);sizes[i]=.045+random()*.1;}
    this.geometry=new THREE.BufferGeometry();this.geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));this.geometry.setAttribute('flakeSize',new THREE.BufferAttribute(sizes,1));
    this.material=new THREE.ShaderMaterial({
      uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{snowTime:{value:0},snowAnchor:{value:new THREE.Vector3()},snowPixels:{value:900}}]),
      transparent:true,depthWrite:false,fog:true,
      vertexShader:`attribute float flakeSize; uniform float snowTime; uniform float snowPixels; uniform vec3 snowAnchor; varying float vSnowAlpha;
        #include <common>
        #include <fog_pars_vertex>
        void main(){
          vec3 p=position;
          p.x=mod(p.x+snowTime*.9+sin(snowTime*.5+position.y)*.9-snowAnchor.x,110.)-55.+snowAnchor.x;
          p.z=mod(p.z+snowTime*.38+cos(snowTime*.4+position.x)*.5-snowAnchor.z,110.)-55.+snowAnchor.z;
          p.y=mod(p.y-snowTime*(1.3+flakeSize*14.),38.)-.2+snowAnchor.y;
          vec4 mvPosition=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
          gl_PointSize=clamp(flakeSize*snowPixels/max(1.,-mvPosition.z),1.,11.);
          vSnowAlpha=smoothstep(.3,2.,-mvPosition.z)*(1.-smoothstep(28.,70.,-mvPosition.z));
          #include <fog_vertex>
        }`,
      fragmentShader:`varying float vSnowAlpha;
        #include <fog_pars_fragment>
        void main(){vec2 p=gl_PointCoord-.5;float d=length(p);if(d>.5)discard;
          float core=1.-smoothstep(.13,.5,d);gl_FragColor=vec4(.9,.96,1.,core*vSnowAlpha*.9);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    this.points=new THREE.Points(this.geometry,this.material);this.points.name='Siete Lagos / nevada con viento';this.points.frustumCulled=false;parent.add(this.points);this.setQuality('high');
  }
  setQuality(tier){this.geometry.setDrawRange(0,({low:1200,medium:2000,high:2800,ultra:3600})[tier]||2800);}
  update(time,position){this.material.uniforms.snowTime.value=time;if(position)this.material.uniforms.snowAnchor.value.copy(position).y=0;if(this.renderer){this.renderer.getDrawingBufferSize(this.viewport);this.material.uniforms.snowPixels.value=this.viewport.y*1.3;}}
  dispose(){this.points.removeFromParent();this.geometry.dispose();this.material.dispose();}
}
