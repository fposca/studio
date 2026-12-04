import * as THREE from 'three';
import { combatBuilder } from './kartCombatGeometry.js';
import { weaponSurface, weaponReflectionMap } from './kartWeaponMaterials.js';

function instrumentAtlas(keep) {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 256;
  const c = canvas.getContext('2d');
  // Warm enamel dial with readable tick marks, rather than a luminous blank disc.
  c.fillStyle = '#d9d5b9'; c.beginPath(); c.arc(128,128,119,0,Math.PI*2); c.fill();
  for (let i=0;i<=30;i++) {
    const angle = Math.PI*.7 + i/30*Math.PI*1.6, major = i%5===0;
    c.strokeStyle = i>24 ? '#a04430' : '#333a32'; c.lineWidth=major?4:2;
    c.beginPath();c.moveTo(128+Math.cos(angle)*(major?84:94),128+Math.sin(angle)*(major?84:94));
    c.lineTo(128+Math.cos(angle)*105,128+Math.sin(angle)*105);c.stroke();
  }
  c.textAlign='center'; c.fillStyle='#343e35';c.font='bold 19px Arial';c.fillText('NEON',128,92);
  c.font='bold 13px Arial';c.fillText('READY',128,177);c.font='10px monospace';c.fillText('NB / 06',128,195);
  // The other half wraps around both reservoirs, sharing one small atlas.
  c.fillStyle='#c5b690';c.fillRect(274,20,220,216);c.strokeStyle='#2e392c';c.lineWidth=4;c.strokeRect(282,28,204,200);
  c.fillStyle='#30382d';c.font='bold 36px Arial';c.fillText('NB-06',384,75);
  c.font='bold 18px Arial';c.fillText('NEON INDUSTRIES',384,105);
  c.fillStyle='#8d4b31';c.fillRect(286,117,196,38);c.fillStyle='#eee1b9';c.font='bold 23px Arial';c.fillText('FUEL',384,144);
  c.fillStyle='#313b30';c.font='12px monospace';c.fillText('THERMAL EQUIPMENT',384,177);c.fillText('CAUTION / HOT',384,196);
  for(let i=0;i<35;i++){c.fillStyle=i%3?'#34382c':'#b9a981';c.fillRect(299+i*5,211,i%2?2:3,8);}
  const map=keep(new THREE.CanvasTexture(canvas));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return keep(new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.82,metalness:.08,polygonOffset:true,polygonOffsetFactor:-1}));
}

function atlasUV(geometry, half) {
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,(uv.getX(i)+half)*.5);
  return geometry;
}

function fireMaterial(keep, pilot) {
  return keep(new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,
    uniforms:{time:{value:0},strength:{value:1},pilot:{value:pilot?1:0}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv; uniform float time; uniform float strength; uniform float pilot;
      void main(){
        float y=vUv.y;float x=(vUv.x-.5)*2.;
        x+=sin(y*19.-time*17.)*.07*y+sin(y*37.-time*24.)*.035;
        float width=pow(1.-y,.7)*(.68+.08*sin(y*31.-time*21.));
        float edge=1.-smoothstep(width*.36,width,abs(x));
        float alpha=edge*smoothstep(0.,.055,y)*(1.-smoothstep(.74,1.,y))*strength;
        float core=pow(max(0.,1.-abs(x)/max(.01,width)),3.);
        vec3 hot=mix(vec3(1.,.13,.015),vec3(1.,.83,.3),core);
        hot=mix(hot,vec3(.17,.48,1.),(1.-smoothstep(.02,.35+pilot*.28,y))*.92);
        if(alpha<.01)discard;gl_FragColor=vec4(hot,alpha*.72);
      }`,
  }));
}

export function createFlamethrowerModel(keep) {
  const brushed=weaponSurface(keep),stipple=weaponSurface(keep,true),envMap=weaponReflectionMap(keep);
  const metal=(color,roughness=.48,metalness=.78)=>keep(new THREE.MeshStandardMaterial({color,roughness,metalness,envMap,envMapIntensity:.65,roughnessMap:brushed,bumpMap:brushed,bumpScale:.0003}));
  const steel=metal(0x6d7773,.42), dark=metal(0x29302d,.59), brass=metal(0x9d8250,.46), bolts=metal(0xa3aaa0,.36);
  const paint=keep(new THREE.MeshStandardMaterial({color:0x855337,metalness:.28,roughness:.68,map:brushed,roughnessMap:brushed,bumpMap:stipple,bumpScale:.0005}));
  const olive=keep(new THREE.MeshStandardMaterial({color:0x4e5945,metalness:.25,roughness:.71,map:brushed,roughnessMap:brushed,bumpMap:stipple,bumpScale:.0005}));
  const rubber=keep(new THREE.MeshStandardMaterial({color:0x161c19,roughness:.91,map:stipple,bumpMap:stipple,bumpScale:.00085}));
  const red=metal(0x813d29,.65,.26), black=keep(new THREE.MeshStandardMaterial({color:0x080c09,roughness:.95}));
  const heat=metal(0x62594e,.55);heat.vertexColors=true;
  const labels=instrumentAtlas(keep), b=combatBuilder(keep);
  // Compact receiver, proper trigger guard and a padded rear brace.
  b.box([.126,.115,.25],dark,[0,.09,-.123],undefined,.014);
  b.box([.114,.018,.19],steel,[0,.155,-.133],undefined,.005);
  b.box([.083,.205,.095],rubber,[0,-.075,.009],[-.24,0,0],.017);
  b.box([.096,.025,.12],dark,[0,-.176,.037],[-.24,0,0],.006);
  for(const side of [-1,1]) {
    b.box([.009,.12,.063],rubber,[side*.045,-.071,.011],[-.24,0,0],.007);
    b.box([.012,.024,.21],steel,[side*.05,.08,.115],undefined,.005);
    for(const z of [-.215,-.047]) {
      b.part(new THREE.CylinderGeometry(.006,.006,.005,6),bolts,[side*.066,.092,z],[0,0,Math.PI/2]);
      b.box([.003,.0015,.005],black,[side*.069,.092,z],undefined,.0003);
    }
  }
  b.box([.14,.095,.025],rubber,[0,.064,.224],undefined,.013);
  const guard=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.025,-.17),new THREE.Vector3(0,-.082,-.154),new THREE.Vector3(0,-.094,-.066),new THREE.Vector3(0,-.011,-.026)]);
  b.part(new THREE.TubeGeometry(guard,16,.008,6),dark);
  const trigger=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.025,-.074),new THREE.Vector3(0,-.032,-.098),new THREE.Vector3(0,-.062,-.083)]);
  b.part(new THREE.TubeGeometry(trigger,8,.005,6),steel);
  b.tube(.032,.58,dark,[0,.12,-.523]);
  b.tube(.039,.031,brass,[0,.12,-.265]);
  b.ring(.04,.004,steel,[0,.12,-.281]);
  b.box([.071,.024,.22],olive,[0,.067,-.382],undefined,.006);
  b.box([.057,.12,.065],rubber,[0,.006,-.391],[.12,0,0],.009);
  // Slotted steel heat cage: gaps are open geometry, showing the inner barrel.
  for(let i=0;i<12;i++) {
    b.part(new THREE.CylinderGeometry(.053,.053,.255,3,1,true,i*Math.PI/6,.23),steel,[0,.12,-.63],[Math.PI/2,0,0]);
  }
  for(const z of [-.489,-.63,-.771]) b.ring(.054,.004,dark,[0,.12,z]);
  for(const side of [-1,1])for(const z of [-.493,-.765])b.part(new THREE.CylinderGeometry(.004,.004,.009,6),brass,[side*.055,.12,z],[0,0,Math.PI/2]);
  // Heat-stained open muzzle with a recessed bore and scorched rim.
  const tip=new THREE.LatheGeometry([new THREE.Vector2(.021,-.042),new THREE.Vector2(.021,.028),new THREE.Vector2(.037,.028),new THREE.Vector2(.045,-.021),new THREE.Vector2(.043,-.043),new THREE.Vector2(.021,-.042)],24);
  const colors=[];const pos=tip.attributes.position;
  for(let i=0;i<pos.count;i++){
    const t=THREE.MathUtils.clamp((pos.getY(i)+.043)/.071,0,1);
    const tint=new THREE.Color().setRGB(.30+t*.65,.25+t*.61,.22+t*.58);colors.push(tint.r,tint.g,tint.b);
  }
  tip.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));b.part(tip,heat,[0,.12,-.87],[Math.PI/2,0,0]);
  b.tube(.02,.003,black,[0,.12,-.878]);b.ring(.036,.003,brass,[0,.12,-.843]);
  b.tube(.009,.235,brass,[.026,.057,-.744]);b.box([.044,.01,.028],dark,[.018,.059,-.83]);
  b.tube(.012,.028,steel,[.026,.057,-.869]);
  // Rounded reservoirs, retaining straps, cap wheels and reinforced flexible hoses.
  const reservoir=[new THREE.Vector2(0,-.174),new THREE.Vector2(.027,-.174),new THREE.Vector2(.046,-.158),new THREE.Vector2(.055,-.134),new THREE.Vector2(.055,.094),new THREE.Vector2(.049,.122),new THREE.Vector2(.03,.144),new THREE.Vector2(.018,.148),new THREE.Vector2(.018,.164),new THREE.Vector2(0,.164)];
  for(const side of [-1,1]) {
    const x=side*.132,z=.014;
    b.part(new THREE.LatheGeometry(reservoir,24),side<0?paint:olive,[x,.022,z]);
    for(const y of [-.082,.095]){
      b.tube(.058,.017,dark,[x,y,z],[0,0,0]);
      b.box([.064,.02,.019],steel,[x,y,z+.057],undefined,.003);
      for(const dx of [-.021,.021])b.tube(.0035,.004,bolts,[x+dx,y,z+.068]);
    }
    b.tube(.013,.031,brass,[x,.195,z],[0,0,0]);
    b.ring(.026,.004,red,[x,.219,z],[Math.PI/2,0,0]);
    for(let i=0;i<3;i++)b.box([.047,.005,.005],red,[x,.219,z],[0,i*Math.PI/3,0],.001);
    b.part(new THREE.CylinderGeometry(.018,.018,.02,6),brass,[x,-.158,z],[0,0,0]);
    const hose=new THREE.CatmullRomCurve3([new THREE.Vector3(x,-.166,z),new THREE.Vector3(side*.188,-.23,-.095),new THREE.Vector3(side*.178,-.183,-.277),new THREE.Vector3(side*.073,.039,-.425)]);
    b.part(new THREE.TubeGeometry(hose,24,.011,8),rubber);
    for(let i=0;i<22;i++) {
      const t=.04+i*.042,ring=new THREE.TorusGeometry(.0117,.0015,4,10);
      ring.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),hose.getTangent(t)));
      b.part(ring,dark,hose.getPoint(t).toArray());
    }
    b.part(new THREE.CylinderGeometry(.017,.017,.035,6),brass,[side*.073,.039,-.425],[.7,0,side*.48]);
    b.part(atlasUV(new THREE.CylinderGeometry(.0558,.0558,.135,16,1,true,-.72,1.44),1),labels,[x,.009,z]);
    b.box([.02,.015,.15],dark,[side*.084,.09,.008],undefined,.004);
    // Small exposed edge wear remains restrained, not oversized bright stripes.
    for(let i=0;i<5;i++)b.box([.006,.0014,.0015],steel,[x-.026+i*.009,-.129+i*.003,z+.047],undefined,.0003);
  }
  const root=b.finish('NB-06 / industrial portable flamethrower');
  // A tilted analog gauge faces the player; the needle responds to each burst.
  const gauge=new THREE.Group();gauge.name='Pressure gauge / enamel dial';gauge.position.set(-.047,.206,-.16);gauge.rotation.x=-.48;root.add(gauge);
  const g=combatBuilder(keep);g.tube(.039,.024,dark,[0,0,0]);g.ring(.0355,.0035,brass,[0,0,.016]);
  g.part(atlasUV(new THREE.CircleGeometry(.033,32),0),labels,[0,0,.017]);gauge.add(g.finish('Gauge body / engraved scale'));
  const pointer=new THREE.Group();pointer.name='Pressure needle';gauge.add(pointer);
  const n=combatBuilder(keep);n.box([.0028,.025,.0015],red,[0,.009,.019],undefined,.0005);n.tube(.004,.002,bolts,[0,0,.02]);pointer.add(n.finish('Gauge needle'));
  const pilotMaterial=fireMaterial(keep,true),jetMaterial=fireMaterial(keep,false);
  function flame(name,width,length,material,position) {
    const group=new THREE.Group();group.name=name;group.position.fromArray(position);
    const geo=keep(new THREE.PlaneGeometry(width,length,1,5));geo.translate(0,length/2,0);geo.rotateX(-Math.PI/2);
    for(let i=0;i<2;i++){const mesh=new THREE.Mesh(geo,material);mesh.rotation.z=i*Math.PI/2;group.add(mesh);}
    root.add(group);return group;
  }
  const pilot=flame('Pilot / blue ignition flame',.023,.067,pilotMaterial,[.026,.057,-.885]);
  const jet=flame('Jet / animated flame at nozzle',.14,.40,jetMaterial,[0,.12,-.913]);jet.visible=false;
  root.userData.animate=(age,clock=age)=>{
    const firing=age>=0&&age<.69;
    const intensity=firing?THREE.MathUtils.smoothstep(age,0,.025)*(1-THREE.MathUtils.smoothstep(age,.53,.69)):0;
    pilotMaterial.uniforms.time.value=jetMaterial.uniforms.time.value=clock;
    pilot.scale.setScalar(.93+Math.sin(clock*19)*.06);
    jet.visible=firing;jet.scale.z=.94+Math.sin(clock*37)*.07;jetMaterial.uniforms.strength.value=intensity;
    pointer.rotation.z=-.38+intensity*.23+Math.sin(clock*7)*.012;
  };
  root.userData.animate(10);root.visible=false;return root;
}
