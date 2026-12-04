import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function seeded(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

// Small shared maps and material-batched geometry keep all the place settings cheap.
export function createNeonBurguerDiningProps(root, renderer, resources, staticParts, base) {
  const cache = new Map();
  const material = options => {
    const m = new THREE.MeshStandardMaterial(options); resources.add(m); return m;
  };
  const texture = (key, paint, size = 256) => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
    paint(canvas.getContext('2d'), size, seeded(187 + key.length * 137));
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    resources.add(map); return map;
  };
  const foodMap = (name, colors) => texture(name, (c, s, rnd) => {
    const gradient = c.createLinearGradient(0, 0, 0, s);
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    c.fillStyle = gradient; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * s, y = rnd() * s, r = .3 + rnd() * 1.7;
      c.fillStyle = rnd() > .48 ? 'rgba(255,235,173,.16)' : 'rgba(38,16,6,.19)';
      c.beginPath(); c.ellipse(x, y, r, r * .6, 0, 0, Math.PI * 2); c.fill();
    }
    if (name === 'grilled') {
      for (let i = 0; i < 8; i++) {
        c.strokeStyle = '#1f100baa'; c.lineWidth = 3 + rnd() * 4;
        c.beginPath(); c.moveTo(i * 39 - 30, 0); c.lineTo(i * 39 + 18, s); c.stroke();
      }
    }
  });
  const bunMap = foodMap('brioche', ['#9c4517', '#c5752e', '#e2ad65', '#efd19a']);
  const meatMap = foodMap('grilled', ['#47251a', '#633520', '#392017']);
  const leafMap = foodMap('lettuce', ['#3e7620', '#73a838', '#8eb44c']);
  const friesMap = foodMap('fries', ['#ac6221', '#edc16a', '#f0d18d']);
  const tomatoMap = texture('tomato', (c, s, rnd) => {
    c.fillStyle = '#b82c17'; c.fillRect(0, 0, s, s);
    c.strokeStyle = '#f16c3e'; c.lineWidth = 12; c.beginPath(); c.arc(s/2,s/2,s*.44,0,Math.PI*2); c.stroke();
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3, x=s/2+Math.cos(a)*s*.25, y=s/2+Math.sin(a)*s*.25;
      c.fillStyle='#dc7233';c.beginPath();c.ellipse(x,y,s*.11,s*.18,a,0,Math.PI*2);c.fill();
      c.fillStyle='#c2aa57';
      for(let j=0;j<5;j++){c.beginPath();c.ellipse(x+(rnd()-.5)*28,y+(rnd()-.5)*29,2,4,a,0,Math.PI*2);c.fill();}
    }
    c.fillStyle='#eb9857';c.beginPath();c.arc(s/2,s/2,s*.10,0,Math.PI*2);c.fill();
  });
  const cupMap = texture('cup', (c, s) => {
    c.fillStyle='#eee5cd';c.fillRect(0,0,s,s);
    c.fillStyle='#234044';c.fillRect(0,s*.29,s,s*.40);
    c.fillStyle='#df518e';c.fillRect(0,s*.28,s,3);
    c.fillStyle='#c3a76b';c.fillRect(0,s*.69,s,3);
    for(const x of [s*.25,s*.75]){
      c.textAlign='center';c.fillStyle='#f4c96a';c.font='900 22px Arial';c.fillText('NEON',x,s*.46);
      c.fillStyle='#f3dfac';c.font='800 12px Arial';c.fillText('BURGUER',x,s*.54);
      c.font='8px Arial';c.fillText('RECARGA TU VUELTA',x,s*.62);
    }
    c.fillStyle='#a7a08b44';c.fillRect(0,0,2,s);
  });
  const linerMap = texture('liner', (c,s) => {
    c.fillStyle='#dfd1ac';c.fillRect(0,0,s,s);
    for(let y=0;y<s;y+=32)for(let x=0;x<s;x+=32){
      c.fillStyle=(x/32+y/32)%2?'#b58b7850':'#f1e5c130';c.fillRect(x,y,32,32);
    }
    c.save();c.translate(s/2,s/2);c.rotate(-.3);c.textAlign='center';
    c.fillStyle='#5d4f3e';c.font='900 20px Arial';c.fillText('NEONBURGUER',0,0);
    c.font='9px Arial';c.fillText('HECHO PARA TU PROXIMA VUELTA',0,17);c.restore();
  });
  const gaugeMap = texture('gauge', (c,s) => {
    c.fillStyle='#e8e4cd';c.fillRect(0,0,s,s);c.translate(s/2,s/2);
    for(let i=0;i<25;i++){
      const a=(i/24*1.5+.75)*Math.PI;c.strokeStyle=i>19?'#af412d':'#314249';c.lineWidth=i%4===0?4:2;
      c.beginPath();c.moveTo(Math.cos(a)*86,Math.sin(a)*86);c.lineTo(Math.cos(a)*(i%4===0?65:76),Math.sin(a)*(i%4===0?65:76));c.stroke();
    }
    c.fillStyle='#384448';c.textAlign='center';c.font='bold 23px Arial';c.fillText('BAR',0,57);
    c.strokeStyle='#b04f29';c.lineWidth=6;c.beginPath();c.moveTo(0,8);c.lineTo(31,-60);c.stroke();
    c.fillStyle='#263339';c.beginPath();c.arc(0,0,10,0,Math.PI*2);c.fill();
  });
  const displayMap = texture('display', (c,s) => {
    c.fillStyle='#0c252a';c.fillRect(0,0,s,s);c.textAlign='center';
    c.fillStyle='#97e1c7';c.font='900 55px monospace';c.fillText('93 C',s/2,128);
    c.fillStyle='#d4c28f';c.font='18px Arial';c.fillText('ESPRESSO / READY',s/2,166);
  });
  const m = {
    bun: material({map:bunMap,bumpMap:bunMap,bumpScale:.002,roughness:.76}),
    meat: material({map:meatMap,bumpMap:meatMap,bumpScale:.004,roughness:.92}),
    leaf: material({map:leafMap,bumpMap:leafMap,bumpScale:.0015,roughness:.65,side:THREE.DoubleSide}),
    tomato: material({map:tomatoMap,roughness:.35}),
    cheese: material({color:0xe9ad31,roughness:.48,side:THREE.DoubleSide}),
    seed: material({color:0xe6d3a0,roughness:.9}),
    fries: material({map:friesMap,bumpMap:friesMap,bumpScale:.0006,roughness:.76}),
    cup: material({map:cupMap,roughness:.73}),
    plastic: material({color:0xe2d9c3,roughness:.37}),
    ceramic: material({color:0xe8e4d4,roughness:.2}),
    coffee: material({color:0x302018,roughness:.19}),
    crema: material({color:0xbc8b4f,roughness:.43}),
    chrome: material({color:0xb3c4c8,metalness:.96,roughness:.22}),
    enamel: material({color:0x24494c,metalness:.38,roughness:.3}),
    tray: material({color:0x282d31,roughness:.48}),
    liner: material({map:linerMap,roughness:.91,side:THREE.DoubleSide}),
    gauge: material({map:gaugeMap,roughness:.34}),
    display: material({map:displayMap,emissiveMap:displayMap,emissive:0xffffff,emissiveIntensity:.3,roughness:.28}),
  };
  const mesh = (key, make, mat, x=0, y=0, z=0) => {
    let g=cache.get(key);if(!g){g=make();cache.set(key,g);resources.add(g);}
    const object=new THREE.Mesh(g,mat);object.position.set(x,y,z);root.add(object);staticParts.push(object);return object;
  };
  const box=(mat,x,y,z,w,h,d,r=.008)=>mesh('box/'+[w,h,d,r],()=>new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/4,h/4,d/4)),mat,x,y,z);
  const cyl=(mat,x,y,z,r,h,top=r)=>mesh('cyl/'+[r,h,top],()=>new THREE.CylinderGeometry(top,r,h,24),mat,x,y,z);
  const lathe=(key,profile,mat,x=0,y=0,z=0)=>mesh(key,()=>new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),40),mat,x,y,z);
  const ring=(mat,x,y,z,r,t=.004)=>{const o=mesh('ring/'+[r,t],()=>new THREE.TorusGeometry(r,t,6,32),mat,x,y,z);o.rotation.x=Math.PI/2;return o;};
  const sphere=(mat,x,y,z,sx,sy,sz)=>{const o=mesh('sphere',()=>new THREE.SphereGeometry(1,10,6),mat,x,y,z);o.scale.set(sx,sy,sz);return o;};
  const tube=(key,points,r,mat)=>mesh(key,()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),18,r,7,false),mat);
  const place=(x,y,z,angle,build)=>{
    const first=staticParts.length;build();
    const transform=new THREE.Matrix4().makeRotationY(angle);transform.setPosition(x,y,z);
    for(let i=first;i<staticParts.length;i++){staticParts[i].updateMatrix();staticParts[i].applyMatrix4(transform);}
  };

  const drink=(x,y,z,angle=0)=>place(x,y,z,angle,()=>{
    cyl(m.cup,0,.14,0,.068,.28,.096);
    ring(m.plastic,0,.008,0,.067,.004);
    lathe('drink-lid',[[0,0],[.096,0],[.104,.006],[.104,.019],[.093,.024],[.091,.036],[.075,.041],[0,.041]],m.plastic,0,.28,0);
    ring(m.plastic,0,.316,0,.081,.002);
    tube('straw',[[-.017,.315,0],[-.017,.43,0],[.014,.462,0],[.068,.475,0]],.006,m.plastic);
    for(let i=0;i<5;i++)cyl(base.pink,-.017,.335+i*.017,0,.0063,.006);
    cyl(base.dark,-.017,.323,0,.01,.003);
  });
  const coffeeCup=(x,y,z,angle=0,filled=true)=>place(x,y,z,angle,()=>{
    lathe('saucer',[[0,0],[.08,0],[.13,.012],[.135,.022],[.125,.029],[.083,.014],[0,.014]],m.ceramic);
    lathe('ceramic-cup',[[0,0],[.05,0],[.055,.012],[.072,.09],[.077,.115],[.07,.119],[.066,.108],[.047,.024],[0,.024]],m.ceramic,0,.016,0);
    if(filled){cyl(m.coffee,0,.118,0,.067,.002);ring(m.crema,0,.119,0,.059,.005);}
    const h=mesh('cup-handle',()=>new THREE.TorusGeometry(.034,.009,8,18),m.ceramic,.087,.082,0);h.scale.set(1,1.15,1);
    box(m.chrome,-.09,.039,.065,.10,.006,.014,.003).rotation.y=.65;
  });

  function burger() {
    lathe('bun-bottom',[[0,0],[.13,0],[.165,.014],[.174,.04],[.16,.055],[0,.055]],m.bun);
    mesh('ruffled-lettuce',()=>{
      const g=new THREE.PlaneGeometry(.40,.40,20,20),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const px=p.getX(i),pz=p.getY(i),a=Math.atan2(pz,px),r=Math.hypot(px,pz);
        const edge=Math.min(1,.204/Math.max(r,.0001));
        p.setXYZ(i,px*edge,.063+Math.sin(a*13+r*65)*.009+Math.cos(px*43+pz*32)*.004,pz*edge);
      }
      g.computeVertexNormals();return g;
    },m.leaf);
    mesh('charred-patty',()=>{
      const g=new THREE.CylinderGeometry(.164,.17,.058,40,3),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),v=1+Math.sin(a*11)*.021+Math.sin(a*23+y*140)*.018;
        p.setXYZ(i,x*v,y+Math.sin(a*15)*.003,z*v);
      }
      g.computeVertexNormals();return g;
    },m.meat,0,.094,0);
    mesh('melted-cheddar',()=>{
      const g=new THREE.PlaneGeometry(.32,.32,12,12),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),z=p.getY(i),edge=Math.max(0,(Math.hypot(x,z)-.169)/.06);
        p.setXYZ(i,x,.133-Math.pow(edge,1.3)*.038+Math.cos(x*34+z*27)*.001,z);
      }
      g.computeVertexNormals();return g;
    },m.cheese).rotation.y=.28;
    for(const [x,z] of [[-.06,.02],[.068,-.026]])cyl(m.tomato,x,.144,z,.096,.022);
    const profile=[[0,0],[.15,0],[.176,.01]];
    for(let i=0;i<=13;i++){const a=Math.PI/2*(1-i/13);profile.push([.18*Math.sin(a),.018+.10*Math.cos(a)]);}
    lathe('bun-crown',profile,m.bun,0,.157,0);
    const rnd=seeded(287);
    for(let i=0;i<54;i++){
      const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*.163,x=Math.cos(a)*r,z=Math.sin(a)*r;
      const y=.157+.018+.10*Math.sqrt(1-r*r/(.18*.18))+.002;
      const seed=sphere(m.seed,x,y,z,.009,.0026,.0035);
      seed.rotation.set(Math.sin(a)*r*3,rnd()*Math.PI,-Math.cos(a)*r*3);
    }
  }
  const meal=(x,y,z,angle=0)=>place(x,y,z,angle,()=>{
    box(m.tray,0,.014,0,.93,.028,.65,.02);
    for(const dz of [-.312,.312])box(m.tray,0,.04,dz,.93,.045,.026,.01);
    for(const dx of [-.452,.452])box(m.tray,dx,.04,0,.026,.045,.60,.01);
    const paper=mesh('tray-liner',()=>new THREE.PlaneGeometry(.86,.57,8,6),m.liner,0,.031,0);paper.rotation.x=-Math.PI/2;
    place(-.19,.036,.015,-.2,burger);
    // Individual fries, varied angles and toasted ends inside a low paper sleeve.
    box(base.paper,.235,.058,.015,.25,.045,.27,.015);
    const rnd=seeded(183);
    for(let i=0;i<18;i++){
      const fry=box(m.fries,.15+rnd()*.19,.08+Math.floor(i/6)*.027,-.04+rnd()*.13,.024,.023,.15+rnd()*.06,.004);
      fry.rotation.y=(rnd()-.5)*.8;fry.rotation.x=(rnd()-.5)*.2;
    }
    box(base.paper,.26,.055,-.20,.22,.011,.08,.003).rotation.y=.12;
  });
  const coffeeMachine=(x,y,z)=>place(x,y,z,0,()=>{
    for(const dx of [-.48,.48])for(const dz of [-.25,.25])cyl(base.rubber,dx,.025,dz,.045,.05);
    box(m.chrome,0,.075,0,1.22,.10,.74,.025);
    box(m.enamel,0,.44,-.13,1.19,.65,.52,.04);
    box(base.steel,0,.735,-.105,1.24,.065,.59,.02);
    box(m.chrome,0,.54,.15,1.13,.25,.07,.015);
    box(base.dark,0,.322,.163,1.10,.18,.035,.006);
    // Perforated drip tray, with recessed dark slots between polished bars.
    box(base.dark,0,.134,.26,1.13,.025,.38,.01);
    for(let i=0;i<22;i++)box(m.chrome,-.515+i*.049,.154,.26,.021,.012,.35,.003);
    for(const dx of [-.27,.27]){
      cyl(m.chrome,dx,.395,.245,.085,.10);
      cyl(base.dark,dx,.34,.25,.087,.024);
      const handle=cyl(base.dark,dx,.345,.36,.022,.20,.026);handle.rotation.x=Math.PI/2;
      cyl(m.chrome,dx,.312,.25,.014,.046);
      coffeeCup(dx,.16,.29,dx<0?-.3:.3);
      for(let j=0;j<3;j++){
        const button=cyl(j===0?base.cyan:base.dark,dx-.073+j*.073,.579,.196,.018,.014);
        button.rotation.x=Math.PI/2;
      }
    }
    const bezel=cyl(m.chrome,0,.568,.201,.067,.018);bezel.rotation.x=Math.PI/2;
    mesh('gauge-face',()=>new THREE.CircleGeometry(.057,32),m.gauge,0,.568,.212);
    box(base.dark,.39,.677,.174,.24,.075,.016,.006);
    mesh('coffee-display',()=>new THREE.PlaneGeometry(.22,.063),m.display,.39,.677,.184);
    tube('steam-wand',[[.50,.49,.20],[.57,.41,.25],[.56,.25,.35],[.49,.21,.35]],.012,m.chrome);
    const knob=cyl(base.dark,.52,.53,.195,.037,.055);knob.rotation.x=Math.PI/2;
    // Cup-warming rack, folded towel and two clean ceramic cups.
    for(const dz of [-.33,.11]){const rail=cyl(m.chrome,0,.82,dz,.009,1.12);rail.rotation.z=Math.PI/2;}
    for(const dx of [-.55,.55])cyl(m.chrome,dx,.782,.10,.008,.075);
    coffeeCup(-.32,.77,-.13,.2,false);coffeeCup(.03,.77,-.13,-.4,false);
    box(base.paper,.36,.784,-.12,.25,.025,.32,.004);
  });

  return { drink, coffeeCup, meal, coffeeMachine };
}
