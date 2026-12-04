import * as THREE from 'three';
import { nearestTrack, sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';

const fract = n => n - Math.floor(n);
const mix = THREE.MathUtils.lerp;
const smooth = THREE.MathUtils.smoothstep;
export function desertNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const hash = (a, b) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
  return mix(mix(hash(ix, iz), hash(ix + 1, iz), u), mix(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v);
}
const fbm = (x,z) => desertNoise(x,z)*.58+desertNoise(x*2.07+9,z*2.07)*.28+desertNoise(x*4.17,z*4.17+13)*.14;

export function desertGroundHeight(x, z, distance = nearestTrack(x, z).distance) {
  return -.68 + smooth(distance, TRACK_WIDTH / 2 + 7, 82) * (fbm(x*.026,z*.026)*6.8-.7);
}

function geometry(positions, uvs, indices, colors) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

export function desertBasin(segments = 160) {
  const positions = [], uv = [], indices = [];
  for (let row = 0; row <= segments; row++) for (let col = 0; col <= segments; col++) {
    const x = (col/segments-.5)*1100, z = (row/segments-.5)*1100;
    positions.push(x, desertGroundHeight(x,z), z); uv.push(x/2.8,z/2.8);
    if(row<segments&&col<segments){const k=row*(segments+1)+col;indices.push(k,k+segments+1,k+1,k+1,k+segments+1,k+segments+2);}
  }
  return geometry(positions, uv, indices);
}

// A windward slope and a shorter lee slope meet on a curved crest. Edges merge
// into the basin and are flattened before approaching the racing surface.
export function desertDune(x, z, width, depth, height, angle, segments = 44) {
  const positions = [], uv = [], indices = [], sin = Math.sin(angle), cos = Math.cos(angle);
  for (let row=0;row<=segments;row++) for(let col=0;col<=segments;col++) {
    const u=col/segments*2-1,v=row/segments*2-1;
    const px=x+u*width*cos+v*depth*sin,pz=z-u*width*sin+v*depth*cos;
    const crest=.16+Math.sin(v*2.8)*.11;
    const across=u<crest?(u+1)/(crest+1):(1-u)/(1-crest);
    const profile=Math.pow(Math.max(0,Math.sin(across*Math.PI*.5)),u<crest?2.5:1.45);
    const envelope=Math.pow(Math.max(0,1-v*v),2);
    const distance=nearestTrack(px,pz).distance,clearance=smooth(distance,TRACK_WIDTH/2+5,TRACK_WIDTH/2+19);
    const ripple=(fbm(px*.065,pz*.065)-.5)*.7;
    positions.push(px,desertGroundHeight(px,pz,distance)-.08+Math.max(0,height*profile*envelope+ripple*envelope)*clearance,pz);
    uv.push(px/2.8,pz/2.8);
    if(row<segments&&col<segments){const k=row*(segments+1)+col;indices.push(k,k+segments+1,k+1,k+1,k+segments+1,k+segments+2);}
  }
  return geometry(positions,uv,indices);
}

// Smooth vertical flutes and small discontinuous ledges replace the old seven
// coarse rings. The finite footprint always stays clear of the whole circuit.
export function desertMesa(x, z, desiredRadius, height, seed = 0, columns = 80, rows = 32) {
  const radius = Math.min(desiredRadius, (nearestTrack(x,z).distance-TRACK_WIDTH/2-7)/1.3);
  if(radius<8)return null;
  height = Math.min(height, radius * (1.35 + seed % 3 * .13));
  const positions=[],uv=[],colors=[],indices=[],base=desertGroundHeight(x,z);
  for(let row=0;row<=rows;row++)for(let col=0;col<=columns;col++){
    const v=row/rows,a=col/columns*Math.PI*2,ax=Math.cos(a),az=Math.sin(a);
    const contour=.82+fbm(ax*2.5+seed,az*2.5-seed)*.3;
    // Uneven drainage channels follow the wall vertically, without repeating
    // rings or equally spaced columns. Thin strata remain in the rock texture.
    const flutes=Math.pow(smooth(desertNoise(ax*9+seed,az*9-seed),.4,.87),2);
    const ledges=(desertNoise(v*height*.23+seed,desertNoise(ax*3,az*3)*2)-.5)*.026;
    const profile=.69+.31*Math.pow(1-v,3.3);
    const r=radius*contour*(profile-flutes*.1*smooth(v,0,.22)+ledges+(fbm(ax*9+v*.7+seed,az*9+v*.6)-.5)*.055);
    const px=x+ax*r,pz=z+az*r;
    const crest=height*(.87+fbm(ax*3+seed,az*3)*.22);
    const y=base+v*crest+(desertGroundHeight(px,pz)-base)*Math.pow(1-v,3)-1.1*(1-v);
    positions.push(px,y,pz);uv.push(col/columns*radius*Math.PI*2/6.5,y/6.5);
    const strata=.84+desertNoise(y*.17+seed,fbm(ax*3,az*3)*.5)*.12;
    const cavity=1-flutes*.13*smooth(v,0,.3),dust=smooth(v,.85,1)*.06;
    colors.push((strata+dust)*cavity,(strata+dust)*cavity*(seed%3===0?.98:.93),(strata+dust)*cavity*(seed%3===0?.93:.85));
    if(row<rows&&col<columns){const k=row*(columns+1)+col;indices.push(k,k+columns+1,k+1,k+1,k+columns+1,k+columns+2);}
  }
  const center=positions.length/3;positions.push(x,base+height*.97,z);uv.push(.5,.5);colors.push(.96,.9,.82);
  for(let col=0;col<columns;col++)indices.push(center,rows*(columns+1)+col+1,rows*(columns+1)+col);
  const g=geometry(positions,uv,indices,colors),normals=g.getAttribute('normal');
  for(let row=0;row<=rows;row++){
    const a=row*(columns+1),b=a+columns,n=new THREE.Vector3().fromBufferAttribute(normals,a).add(new THREE.Vector3().fromBufferAttribute(normals,b)).normalize();
    normals.setXYZ(a,n.x,n.y,n.z);normals.setXYZ(b,n.x,n.y,n.z);
  }
  return g;
}

export function desertRoadRibbon(offset,width,height,tile=4,segments=660,columns=12) {
  const positions=[],uv=[],indices=[];
  for(let row=0;row<=segments;row++){
    const p=sampleTrack(row/segments);
    for(let col=0;col<=columns;col++){
      const lane=offset+(col/columns-.5)*width;
      const x=p.position.x+p.tangent.z*lane,z=p.position.z-p.tangent.x*lane;
      positions.push(x,height,z);
      uv.push(col/columns*width/tile,row/segments*TRACK_LENGTH/tile);
      if(row<segments&&col<columns){const k=row*(columns+1)+col;indices.push(k,k+columns+1,k+1,k+1,k+columns+1,k+columns+2);}
    }
  }
  // On a tight inside bend the offset curve can fold back over itself. Keep
  // these triangles facing up, and the surface coplanar, so no holes or flicker
  // appear while the collision ribbon and its width stay unchanged.
  for (let i = 0; i < indices.length; i += 3) {
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
    const up=(positions[b+2]-positions[a+2])*(positions[c]-positions[a])-(positions[b]-positions[a])*(positions[c+2]-positions[a+2]);
    if (up < 0) [indices[i+1],indices[i+2]] = [indices[i+2],indices[i+1]];
  }
  return geometry(positions,uv,indices);
}

function hoodooGeometry(seed) {
  const profile=[[.95,0],[.8,.07],[.56,.18],[.43,.29],[.34,.4],[.31,.54],[.28,.66],[.38,.74],[.76,.81],[.98,.86],[.9,.93],[.48,1],[0,1.02]];
  const g=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),24),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=1+(fbm(x*3+seed,z*3+y*2)-.5)*.24;
    p.setXYZ(i,x*n+Math.sin(y*5+seed)*.08*y,y,z*n);
  }
  g.computeVertexNormals();return g;
}

export function createValleRelief({root,geo,materials,rand,instance}) {
  const details = [];
  let quality = 'high';
  const lastPosition = new THREE.Vector3();
  const add = (high, low, material, name, alwaysDetailed = false) => {
    const mesh = new THREE.Mesh(geo(high), material);
    mesh.name = name; mesh.receiveShadow = true; root.add(mesh);
    details.push({ mesh, high, low: geo(low), center: high.boundingSphere.center.clone(), alwaysDetailed });
    return mesh;
  };
  add(desertBasin(144),desertBasin(72),materials.sand,'Valle / arena con microrrelieve y ondulaciones',true);
  for(let i=0;i<26;i++){
    const side=i%2?-1:1,p=sampleTrack((i*.384615+.035)%1,side*(71+rand()*30)).position;
    if (side > 0) {
      const radius = 21 + rand() * 18, height = 22 + rand() * 25;
      const high = desertMesa(p.x,p.z,radius,height,i);
      if (high) add(high,desertMesa(p.x,p.z,radius,height,i,40,18),materials.sandstone,'Valle / pared erosionada y estratos minerales').castShadow = true;
    } else {
      const width=36+rand()*22,depth=30+rand()*20,height=6+rand()*8,angle=rand()*Math.PI;
      add(desertDune(p.x,p.z,width,depth,height,angle),desertDune(p.x,p.z,width,depth,height,angle,22),materials.sand,'Valle / duna con cresta y pendiente de sotavento');
    }
  }
  for (const [i,[x,z,r,h]] of [[-315,-215,80,69],[290,-210,70,65],[310,165,74,59],[-295,215,78,60],[25,-330,70,53]].entries()) {
    const high = desertMesa(x,z,r,h,i+30,96,38);
    if(high) add(high,desertMesa(x,z,r,h,i+30,48,20),materials.sandstone,'Valle / farallon del horizonte').castShadow = true;
  }
  const hoodoos=[0,1,2].map(i=>geo(hoodooGeometry(i+11)));
  for(let i=0;i<64;i++){
    const p=sampleTrack((i*.618034+.13)%1,(i%2?-1:1)*(24+rand()*73)).position;
    if(nearestTrack(p.x,p.z).distance<18)continue;
    const scale=.7+rand()*1.1;
    instance(hoodoos[i%3],i%4?materials.chalk:materials.rock,p.x,desertGroundHeight(p.x,p.z)-.25,p.z,scale,3+rand()*7,scale,rand()*6);
  }
  const boulder=geo(new THREE.IcosahedronGeometry(1,2)),p=boulder.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=.8+fbm(x*3+y,z*3-y)*.35;p.setXYZ(i,x*n,y*n,z*n);}
  boulder.computeVertexNormals();
  for(let i=0;i<560;i++){
    const point=sampleTrack(rand(),(i%2?-1:1)*(17+rand()*100)).position;
    if(nearestTrack(point.x,point.z).distance<15)continue;
    const size=.25+rand()*1.65;
    instance(boulder,i%4?materials.rock:materials.chalk,point.x,desertGroundHeight(point.x,point.z)+size*.17,point.z,size*(1+rand()),size*.55,size*(.8+rand()*.5),rand()*6);
  }
  const gravel=new THREE.InstancedMesh(geo(new THREE.IcosahedronGeometry(1,0)),materials.rock,1500),dummy=new THREE.Object3D();
  for(let i=0;i<1500;i++){
    const point=sampleTrack(rand(),(i%2?-1:1)*(TRACK_WIDTH/2+.4+rand()*5)).position,size=.045+rand()*.15;
    dummy.position.set(point.x,Math.max(-.04,desertGroundHeight(point.x,point.z))+.025,point.z);
    dummy.rotation.set(rand(),rand()*6,rand());dummy.scale.set(size,size*.42,size*.75);dummy.updateMatrix();gravel.setMatrixAt(i,dummy.matrix);
  }
  gravel.name='Valle / grava suelta en las banquinas';gravel.userData.sceneryManaged=true;gravel.receiveShadow=true;gravel.computeBoundingSphere();root.add(gravel);
  function update(position) {
    if (position) lastPosition.copy(position);
    const range = quality === 'ultra' ? 340 : quality === 'high' ? 240 : quality === 'medium' ? 150 : 0;
    for (const detail of details) {
      const distance = Math.hypot(detail.center.x-lastPosition.x, detail.center.z-lastPosition.z);
      // Hysteresis avoids changing silhouette repeatedly near the threshold.
      const threshold = range + (detail.mesh.geometry === detail.high ? 18 : -18);
      const near = quality !== 'low' && (detail.alwaysDetailed || distance < threshold);
      detail.mesh.geometry = near ? detail.high : detail.low;
    }
  }
  return {
    update,
    setQuality(tier) {
      quality = tier;
      gravel.count = tier === 'low' ? 500 : tier === 'medium' ? 950 : 1500;
      update();
    },
  };
}
