from pathlib import Path
p=Path('apps/neonkart/SevenLakesTrackScenery.js')
s=p.read_text(encoding='utf-8')
start=s.index('  const waterNormal = canvas(')
end=s.index('  const road =',start)
s=s[:start]+s[end:]
a="const lakeMaterials = lakeColors.map(color => mat(new THREE.MeshPhysicalMaterial({ color, metalness: .03, roughness: .29, clearcoat: .55, clearcoatRoughness: .19, normalMap: waterNormal, normalScale: new THREE.Vector2(.18, .18), side: THREE.DoubleSide, envMapIntensity: .16 })));"
b="""const lakeTime = { value: 0 };
  const lakeMaterials = lakeColors.map(color => mat(new THREE.ShaderMaterial({
    uniforms: { lakeTime, lakeColor: { value: new THREE.Color(color) } },
    side: THREE.DoubleSide,
    vertexShader: \`varying vec2 vUv; varying vec3 vWorld;
      void main(){vUv=uv;vec4 world=modelMatrix*vec4(position,1.);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}\`,
    fragmentShader: \`uniform float lakeTime;uniform vec3 lakeColor;varying vec2 vUv;varying vec3 vWorld;
      void main(){
        float shore=length((vUv-.5)*2.);
        float ripple=sin(vWorld.x*1.4+lakeTime*1.1+sin(vWorld.z*.28))*sin(vWorld.z*1.17-lakeTime*.8);
        float glitter=pow(max(0.,sin(vWorld.x*2.6+vWorld.z*.7+lakeTime*.8)),22.)*.11;
        float fresnel=pow(1.-clamp(abs(normalize(cameraPosition-vWorld).y),0.,1.),3.);
        vec3 base=lakeColor*(.8+ripple*.07);
        base=mix(base,vec3(.12,.48,.51),smoothstep(.73,1.,shore)*.5);
        base=mix(base,vec3(.19,.41,.50),fresnel*.43);
        gl_FragColor=vec4(base+glitter,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }\`,
  })));"""
assert a in s
s=s.replace(a,b,1)
s=s.replace('waterNormal.offset.set(time * .0018, time * .0008);','lakeTime.value = time;',1)
s=s.replace('new THREE.Fog(0x7caaba, 360, 960)','new THREE.Fog(0x85b0c0, 500, 1500)',1)
s=s.replace("height > 110 ? snow.clone().lerp(rock, .08 + .14 * Math.sin(angle * 13)) : height > 48 ? rock.clone().lerp(forest, .14)","height > 65 ? snow.clone().lerp(rock, .08 + .12 * Math.sin(angle * 13)) : height > 38 ? rock.clone().lerp(forest, .14)",1)
p.write_text(s,encoding='utf-8',newline='\n')
print('water shader and alpine visibility updated')
