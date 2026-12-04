import * as THREE from 'three';
import { combatBuilder } from '../neonkart/kartCombatGeometry.js';

function sideProfile(builder, points, width, material, bevel = .003, holes = []) {
  const shape = new THREE.Shape();
  points.forEach(([z, y], i) => i ? shape.lineTo(-z, y) : shape.moveTo(-z, y)); shape.closePath();
  for(const outline of holes){
    const hole=new THREE.Path();outline.forEach(([z,y],i)=>i?hole.lineTo(-z,y):hole.moveTo(-z,y));hole.closePath();shape.holes.push(hole);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: true, bevelThickness: Math.min(bevel,.003), bevelSize: bevel, bevelSegments: 3, steps: 1, curveSegments: 4 });
  geometry.rotateY(Math.PI / 2); geometry.translate(-width / 2, 0, 0);
  const position=geometry.attributes.position,uv=geometry.attributes.uv;
  const zs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const minZ=Math.min(...zs),minY=Math.min(...ys),spanZ=Math.max(...zs)-minZ,spanY=Math.max(...ys)-minY;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(position.getZ(i)-minZ)/spanZ,(position.getY(i)-minY)/spanY);
  builder.part(geometry, material);
}

// Oval cross-sections give the stock continuous ergonomic surfaces and highlights.
function contour(builder, sections, material, power = .75) {
  const points = [], uv = [], indices = [], steps = 24;
  const span = sections.at(-1)[0] - sections[0][0];
  for (const [z, low, high, width] of sections) for (let j = 0; j <= steps; j++) {
    const angle = j / steps * Math.PI * 2, x = Math.cos(angle), y = Math.sin(angle);
    points.push(Math.sign(x) * Math.abs(x) ** power * width / 2, (low + high) / 2 + Math.sign(y) * Math.abs(y) ** power * (high - low) / 2, z);
    uv.push(j / steps, (z - sections[0][0]) / span);
  }
  for (let i = 0; i < sections.length - 1; i++) for (let j = 0; j < steps; j++) {
    const a = i * (steps + 1) + j, b = a + steps + 1;
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  // Independent cap vertices keep the end faces flat without pinching the sides.
  for (const [section, reverse] of [[0, true], [sections.length - 1, false]]) {
    const [z, low, high] = sections[section], center = points.length / 3;
    points.push(0, (low + high) / 2, z); uv.push(.5, .5);
    for (let j = 0; j <= steps; j++) {
      const offset = (section * (steps + 1) + j) * 3;
      points.push(...points.slice(offset, offset + 3)); uv.push(j / steps, 0);
      if (j) reverse ? indices.push(center, center + j + 1, center + j) : indices.push(center, center + j, center + j + 1);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(indices); g.computeVertexNormals(); builder.part(g, material);
}


function markings(keep){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const c=canvas.getContext('2d');
  c.fillStyle='#7c878c';c.font='600 57px Arial';c.strokeStyle='#c1c8c9';c.lineWidth=.8;c.strokeText('BREACH / 12',24,72);c.fillText('BREACH / 12',24,72);
  c.fillStyle='#758185';c.font='20px monospace';c.fillText('NEON INDUSTRIES   /   FIELD SERIES',26,108);
  c.font='17px monospace';c.fillText('12 GA   /   NB-0248',27,139);
  c.strokeStyle='#3d494e';c.lineWidth=2;c.strokeRect(540,25,60,43);c.font='bold 26px Arial';c.fillText('NB',548,56);
  c.font='18px monospace';c.fillText('INSPECT CHAMBER',624,45);c.fillText('BEFORE HANDLING',624,72);
  c.fillStyle='#c9bb97';c.font='bold 37px Arial';c.fillText('12 GA',22,205);c.font='16px monospace';c.fillText('BUCKSHOT',25,231);
  c.fillStyle='#777f7e';c.font='bold 23px Arial';c.fillText('NEON',300,197);c.font='17px monospace';c.fillText('FIELD / 12',299,225);
  c.fillStyle='#b5b4a5';c.font='bold 27px Arial';c.fillText('BREACH / TACTICAL',580,194);c.font='18px monospace';c.fillText('REINFORCED  //  NB-12',580,224);
  const map=keep(new THREE.CanvasTexture(canvas));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
}
function metalWear(keep){
  const size=512,height=256,pixels=new Uint8Array(size*height*4);let seed=1248;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<height;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4,v=186+Math.sin(y*2.2)*4+random()*12;
    pixels[i]=pixels[i+1]=pixels[i+2]=v;pixels[i+3]=255;
  }
  // Fine machining lines vary roughness rather than painting grey scratches.
  for(let n=0;n<95;n++){
    const x=random()*size|0,y=random()*height|0,length=3+(random()*48|0);
    for(let j=0;j<length;j++){
      const i=(y*size+(x+j)%size)*4;pixels[i]=pixels[i+1]=pixels[i+2]=216+random()*20;
    }
  }
  const map=keep(new THREE.DataTexture(pixels,size,height));map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.anisotropy=4;map.needsUpdate=true;return map;
}

// Dedicated close-up model. Mechanical details share material batches and only
// the fore-end, bolt and spent shell move; the combat timings remain unchanged.
export function createBloomShotgunModel(keep,shared){
  const wear=metalWear(keep),reflections=shared.chromeEnvMap,atlas=markings(keep);
  const finish=(base,color,roughness,metalness=base.metalness)=>{
    const material=keep(base.clone());material.color.setHex(color);material.roughness=roughness;material.metalness=metalness;return material;};
  const chrome=finish(shared.steel,0xd9dfe1,.23,1),steel=finish(shared.edge,0xe2e4e1,.15,1);
  for(const m of[chrome,steel]){
    m.name=m===chrome?'BREACH / polished nickel-chrome':'BREACH / bright machined edges';
    m.map=null;m.roughnessMap=wear;m.bumpMap=wear;m.bumpScale=.000035;m.envMap=reflections;m.envMapIntensity=1.15;
  }
  const dark=finish(shared.dark,0x242c31,.43,.8);
  const polymer=finish(shared.grip,0x23292c,.84,0),rubber=finish(shared.grip,0x141a1d,.96,0);
  polymer.bumpScale=.00042;rubber.bumpScale=.00065;
  const cavity=shared.black,brass=shared.brass;
  const red=finish(shared.paint,0x973526,.65,.05),bead=finish(shared.amber,0xe99a49,.4,.05);bead.emissiveIntensity=.16;
  const print=keep(new THREE.MeshStandardMaterial({map:atlas,transparent:true,depthWrite:false,roughness:.69,metalness:.22,
    polygonOffset:true,polygonOffsetFactor:-1,side:THREE.DoubleSide}));
  function decal(builder,region,width,height,position,rotation){
    const g=new THREE.PlaneGeometry(width,height),uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(region[0]+uv.getX(i)*region[2])/1024,1-(region[1]+(1-uv.getY(i))*region[3])/256);
    builder.part(g,print,position,rotation);
  }
  function screw(builder,x,y,z){
    const side=Math.sign(x);
    builder.part(new THREE.CylinderGeometry(.0048,.0048,.003,12),steel,[x,y,z],[0,0,Math.PI/2]);
    builder.box([.0014,.0016,.006],cavity,[x+side*.002,y,z],undefined,.0003);
  }
  const b=combatBuilder(keep);
  sideProfile(b,[[-.322,.025],[-.322,.105],[-.294,.135],[-.045,.135],[.025,.117],[.057,.073],[.05,.017],[-.018,-.009],[-.286,-.009]],.116,chrome,.009);
  // Separate receiver cover, rolled edges, pins and the lower loading gate.
  b.box([.105,.012,.29],chrome,[0,.142,-.15],undefined,.004);
  b.box([.082,.006,.17],cavity,[0,-.018,-.178],undefined,.01);
  b.box([.058,.004,.13],steel,[0,-.022,-.182],[.06,0,0],.008);
  for(const side of [-1,1]){
    b.box([.0025,.0025,.257],steel,[side*.0625,.119,-.157],undefined,.0006);
    b.box([.003,.003,.2],dark,[side*.059,.027,-.171],undefined,.0007);
    for(const [z,y] of [[-.27,.046],[-.035,.046],[.016,.08]])screw(b,side*.064,y,z);
    b.box([.006,.019,.031],rubber,[side*.06,-.003,-.027],undefined,.003);
  }
  // The port is a real opening between the raised frame and recessed bolt.
  b.box([.005,.044,.131],cavity,[.064,.085,-.182],undefined,.006);
  b.box([.004,.004,.122],steel,[.068,.062,-.182],undefined,.001);
  b.box([.004,.003,.122],steel,[.068,.11,-.182],undefined,.001);
  decal(b,[0,0,520,152],.165,.048,[-.0635,.103,-.158],[0,-Math.PI/2,0]);
  decal(b,[536,14,400,75],.11,.022,[.07,.029,-.17],[0,Math.PI/2,0]);
  const furniture=combatBuilder(keep);
  // A shorter, rounded stock with a tapered wrist, raised comb and rubber pad.
  contour(furniture,[[.032,-.013,.087,.07],[.067,-.03,.079,.069],[.116,-.064,.06,.06],[.158,-.088,.064,.063],
    [.21,-.12,.075,.08],[.266,-.151,.069,.092],[.313,-.161,.049,.095],[.344,-.157,.023,.092]],polymer,.88);
  contour(furniture,[[.177,.028,.064,.055],[.205,.032,.083,.068],[.257,.031,.083,.077],[.29,.024,.07,.077],[.314,.014,.049,.062]],rubber,.9);
  contour(furniture,[[.339,-.156,.025,.094],[.35,-.167,.03,.104],[.365,-.167,.027,.106],[.377,-.158,.015,.098]],rubber,.7);
  for(let i=0;i<10;i++)furniture.box([.083,.002,.003],dark,[0,.007-i*.016,.377],undefined,.0006);
  // Palm swell and inset textured grip panels, with a molded seam around each.
  sideProfile(furniture,[[-.037,.008],[.022,.011],[.043,-.038],[.091,-.174],[.072,-.202],[.008,-.199],[-.015,-.128]],.078,polymer,.012);
  furniture.box([.081,.019,.075],rubber,[0,-.202,.052],[-.19,0,0],.007);
  for(const side of [-1,1]){
    furniture.box([.004,.117,.045],dark,[side*.043,-.116,.035],[-.26,0,0],.008);
    furniture.box([.003,.1,.035],rubber,[side*.046,-.116,.035],[-.26,0,0],.008);
    for(let i=0;i<13;i++)for(let j=0;j<4;j++)furniture.part(new THREE.BoxGeometry(.002,.0017,.002),polymer,[side*.048,-.069-i*.0065,.012+j*.007+i*.0019]);
  }
  const guard=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.008,-.148),new THREE.Vector3(0,-.066,-.154),
    new THREE.Vector3(0,-.092,-.11),new THREE.Vector3(0,-.092,-.063),new THREE.Vector3(0,-.062,-.019),new THREE.Vector3(0,-.01,-.022)]);
  b.part(new THREE.TubeGeometry(guard,28,.0065,8),dark);
  const trigger=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.009,-.072),new THREE.Vector3(0,-.041,-.087),new THREE.Vector3(0,-.067,-.071)]);
  b.part(new THREE.TubeGeometry(trigger,12,.004,8),steel);
  b.tube(.006,.124,dark,[0,.012,-.027],[0,0,Math.PI/2]);b.tube(.005,.003,red,[-.064,.012,-.027],[0,0,Math.PI/2]);
  // Polished barrel and magazine share fine directional machining marks.
  b.part(new THREE.CylinderGeometry(.025,.028,.59,48),chrome,[0,.105,-.621],[Math.PI/2,0,0]);
  b.tube(.0185,.54,chrome,[0,.041,-.587]);b.ring(.019,.003,steel,[0,.041,-.859]);
  b.tube(.02,.017,chrome,[0,.041,-.87]);b.tube(.012,.003,steel,[0,.041,-.88]);
  // The bore is recessed; no flat cap over the muzzle.
  b.part(new THREE.LatheGeometry([new THREE.Vector2(.017,-.023),new THREE.Vector2(.017,.022),
    new THREE.Vector2(.0265,.022),new THREE.Vector2(.0265,-.023)].reverse(),40),steel,[0,.105,-.923],[Math.PI/2,0,0]);
  b.tube(.0168,.003,cavity,[0,.105,-.901]);
  for(const z of [-.91,-.918,-.926])b.ring(.0265,.0008,dark,[0,.105,z]);
  b.box([.052,.083,.026],dark,[0,.072,-.801],undefined,.007);
  screw(b,-.029,.072,-.801);screw(b,.029,.072,-.801);
  // Low ribs and small protective ears keep the sight line clear.
  b.box([.029,.009,.235],dark,[0,.153,-.17],undefined,.002);
  for(let i=0;i<13;i++)b.box([.036,.005,.007],chrome,[0,.16,-.066-i*.018],undefined,.0008);
  b.box([.033,.018,.026],dark,[0,.153,-.023],undefined,.003);
  b.ring(.008,.0023,steel,[0,.173,-.025]);
  for(const side of [-1,1])b.box([.004,.026,.024],dark,[side*.017,.171,-.022],undefined,.002);
  b.box([.017,.022,.035],dark,[0,.141,-.877],undefined,.003);
  b.tube(.0027,.019,bead,[0,.156,-.878]);
  // Five shells have individual brackets, brass rims and recessed primers.
  b.box([.008,.067,.213],rubber,[-.071,.048,-.157],undefined,.008);
  for(let i=0;i<5;i++){
    const z=-.075-i*.04;
    b.tube(.012,.06,red,[-.088,.049,z],[0,0,0]);
    b.tube(.0124,.013,brass,[-.088,.086,z],[0,0,0]);
    b.tube(.0136,.002,steel,[-.088,.094,z],[0,0,0]);
    b.tube(.004,.001,cavity,[-.088,.096,z],[0,0,0]);b.tube(.0028,.001,brass,[-.088,.0968,z],[0,0,0]);
    b.ring(.012,.0025,rubber,[-.088,.039,z],[Math.PI/2,0,0]);
    for(const y of [.025,.0275,.03])b.part(new THREE.TorusGeometry(.012,.0006,4,12),dark,[-.088,y,z],[Math.PI/2,0,0]);
    decal(b,[0,164,180,84],.015,.023,[-.101,.057,z],[0,-Math.PI/2,0]);
  }
  b.box([.024,.045,.022],dark,[-.028,.017,-.798],undefined,.004);
  b.tube(.004,.017,steel,[-.048,.005,-.798],[0,0,Math.PI/2]);b.ring(.01,.002,dark,[-.059,.005,-.798],[0,Math.PI/2,0]);
  furniture.tube(.004,.017,steel,[-.048,-.023,.274],[0,0,Math.PI/2]);furniture.ring(.01,.002,dark,[-.059,-.023,.274],[0,Math.PI/2,0]);
  const root=b.finish('BREACH-12 / polished chrome shotgun');
  const standardFurniture=furniture.finish('BREACH / standard stock and grip');root.add(standardFurniture);
  let tacticalFurniture=null;
  // The purchased stock is built once and shares the barrel, action and animation.
  root.userData.setReinforced=enabled=>{
    const reinforced=!!enabled;
    if(root.userData.reinforced===reinforced)return;
    if(reinforced&&!tacticalFurniture){
      const field=finish(polymer,0x716b56,.83,0),grip=finish(rubber,0x242923,.93,0);
      field.bumpScale=.00026;grip.bumpScale=.00052;
      const t=combatBuilder(keep);
      // Metal receiver adapter, exposed extension tube and castellated locking collar.
      t.box([.102,.083,.049],dark,[0,.047,.049],undefined,.009);
      t.part(new THREE.CylinderGeometry(.024,.024,.245,32),dark,[0,.05,.192],[Math.PI/2,0,0]);
      t.ring(.028,.005,steel,[0,.05,.08]);t.ring(.028,.004,dark,[0,.05,.091]);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;t.box([.007,.007,.012],dark,[Math.cos(a)*.03,.05+Math.sin(a)*.03,.082],[0,0,a],.001);
      }
      for(const side of [-1,1]){
        screw(t,side*.053,.052,.045);
        for(let i=0;i<4;i++)t.box([.001,.007,.002],steel,[side*.024,.051,.107+i*.011],undefined,.0003);
      }
      // A real open triangular frame gives the stock a distinct tactical silhouette.
      sideProfile(t,[[.146,.077],[.358,.085],[.396,.065],[.397,-.143],[.367,-.161],[.129,-.047],[.111,-.025],[.146,-.011]],.08,field,.004,
        [[[.183,-.018],[.345,-.018],[.345,-.107],[.21,-.043]]]);
      contour(t,[[.151,.055,.078,.068],[.172,.052,.096,.087],[.213,.052,.103,.094],
        [.318,.052,.105,.094],[.35,.048,.097,.086],[.363,.044,.08,.071]],grip,.85);
      // Reinforced lower brace, adjustment lever and a recessed pivot pin.
      t.box([.058,.013,.105],dark,[0,-.047,.168],[.39,0,0],.004);
      t.box([.052,.009,.052],field,[0,-.068,.192],[.39,0,0],.003);
      for(let i=0;i<6;i++)t.box([.052,.0025,.003],grip,[0,-.072+i*.0023,.171+i*.006],[.39,0,0],.0006);
      t.tube(.006,.088,steel,[0,-.029,.145],[0,0,Math.PI/2]);
      for(const side of [-1,1]){
        for(const [z,y] of [[.358,.033],[.374,-.115]])screw(t,side*.045,y,z);
        t.part(new THREE.CylinderGeometry(.011,.011,.003,24),cavity,[side*.044,-.114,.37],[0,0,Math.PI/2]);
        t.ring(.011,.0025,steel,[side*.046,-.114,.37],[0,Math.PI/2,0]);
        decal(t,[570,160,440,85],.107,.021,[side*.0445,.025,.273],[0,side*Math.PI/2,0]);
      }
      // A broad contoured rubber shoulder pad, molded edge and recessed screw heads.
      contour(t,[[.393,-.151,.067,.083],[.399,-.164,.077,.102],[.416,-.165,.078,.107],[.427,-.155,.067,.099]],grip,.7);
      for(let i=0;i<13;i++){
        const y=.052-i*.016,ny=(y+.044)/.111;
        const width=.099*Math.pow(1-Math.pow(Math.abs(ny),2/.7),.7/2)*.9;
        t.box([width,.0028,.002],dark,[0,y,.427],undefined,.0007);
      }
      for(const y of [.057,-.142]){
        t.tube(.005,.0015,cavity,[0,y,.428]);t.box([.005,.001,.001],steel,[0,y,.429],undefined,.0002);
      }
      // Separate textured pistol grip with a curved backstrap and flared base cap.
      sideProfile(t,[[-.036,.008],[.025,.009],[.049,-.029],[.101,-.168],[.098,-.195],[.075,-.21],[.027,-.205],[.002,-.121]],.078,field,.011);
      t.box([.09,.019,.073],grip,[0,-.204,.065],[-.18,0,0],.007);
      for(const side of [-1,1]){
        const inset={part:(geometry,material)=>t.part(geometry,material,[side*.045,0,0])};
        sideProfile(inset,[[.013,-.044],[.037,-.048],[.08,-.167],[.068,-.184],[.04,-.181],[.019,-.111]],.002,grip,.002);
        // Small molded diamonds catch grazing light without a large texture download.
        for(let row=0;row<17;row++)for(let col=0;col<4;col++){
          const y=-.06-row*.0064,z=.021+row*.0024+col*.0054;
          t.part(new THREE.BoxGeometry(.001,.0019,.0019),field,[side*.047,y,z],[Math.PI/4,0,0]);
        }
        screw(t,side*.046,-.184,.06);
      }
      const backstrap=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.04,.055),new THREE.Vector3(0,-.098,.076),new THREE.Vector3(0,-.165,.105),new THREE.Vector3(0,-.188,.102)]);
      t.part(new THREE.TubeGeometry(backstrap,24,.012,12),grip,undefined,undefined,[2.7,1,1]);
      tacticalFurniture=t.finish('BREACH / reinforced tactical stock and grip');
    }
    standardFurniture.removeFromParent();tacticalFurniture?.removeFromParent();
    root.add(reinforced?tacticalFurniture:standardFurniture);root.userData.reinforced=reinforced;
    root.name=reinforced?'BREACH-12 / reinforced tactical shotgun':'BREACH-12 / polished chrome shotgun';
  };
  root.userData.reinforced=false;
  // Oval, scalloped fore-end replaces the rectangular pump block.
  const pump=combatBuilder(keep);
  contour(pump,[[-.702,-.034,.07,.072],[-.687,-.044,.074,.099],[-.656,-.049,.075,.107],
    [-.476,-.049,.075,.107],[-.451,-.043,.071,.097],[-.438,-.024,.063,.077]],polymer,.8);
  for(let i=0;i<12;i++){
    const z=-.47-i*.0175;
    // Wrap-around ribs follow the oval surface, leaving tapered shoulders.
    const geo=new THREE.TorusGeometry(.057,.0032,6,24);geo.scale(1,1.08,1);pump.part(geo,rubber,[0,.012,z]);
  }
  for(const side of [-1,1]){
    pump.box([.004,.009,.237],steel,[side*.033,.045,-.341],undefined,.001);
    pump.box([.004,.027,.078],rubber,[side*.056,.013,-.57],undefined,.005);
  }
  const foreEnd=pump.finish('BREACH / ribbed sliding fore-end');root.add(foreEnd);
  const bolt=combatBuilder(keep);bolt.box([.004,.032,.088],steel,[.069,.085,-.177],undefined,.004);
  bolt.box([.007,.009,.033],dark,[.073,.071,-.155],undefined,.002);
  for(let i=0;i<4;i++)bolt.box([.002,.025,.001],dark,[.072,.084,-.2+i*.007],undefined,.0002);
  const movingBolt=bolt.finish('BREACH / moving chamber bolt');root.add(movingBolt);
  const shell=combatBuilder(keep);shell.tube(.01,.048,red,[0,0,0],[0,0,0]);shell.tube(.011,.011,brass,[0,-.029,0],[0,0,0]);
  shell.ring(.01,.0018,steel,[0,-.035,0],[Math.PI/2,0,0]);shell.tube(.0085,.002,cavity,[0,.025,0],[0,0,0]);
  const spent=shell.finish('BREACH / ejected spent shell');spent.visible=false;root.add(spent);
  root.userData.muzzle=[0,.105,-.95];
  root.userData.animate=age=>{
    const pull=THREE.MathUtils.smoothstep(age,.12,.29)*(1-THREE.MathUtils.smoothstep(age,.37,.59));
    foreEnd.position.z=pull*.105;movingBolt.position.z=pull*.065;
    const t=age-.23;spent.visible=t>=0&&t<.43;
    if(spent.visible){spent.position.set(.079+t*.85,.087+t*.7-t*t*2.6,-.16+t*.13);spent.rotation.set(t*17,.3+t*13,t*19);}
  };
  root.visible=false;return root;
}
