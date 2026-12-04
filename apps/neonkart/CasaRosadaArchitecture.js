import * as THREE from 'three';

export function createCasaRosadaArchitecture({ root, geo, mat, box, pillar, instance, ball, surfaces, gold }) {
  const { pink, deeperPink, trim, stone, copper, frame, glass, city } = surfaces;
  const iron = mat(new THREE.MeshStandardMaterial({ color: 0x333a37, metalness: .65, roughness: .48 }));
  const shadow = mat(new THREE.MeshStandardMaterial({ color: 0x171e22, roughness: .94 }));
  const roofStone = mat(new THREE.MeshStandardMaterial({ color: 0x89887c, roughness: .94 }));
  const arch = new THREE.Shape(); arch.moveTo(-.5, -1); arch.lineTo(.5, -1); arch.lineTo(.5, 0);
  arch.absarc(0, 0, .5, 0, Math.PI, false); arch.closePath();
  const archPane = geo(new THREE.ShapeGeometry(arch, 20));
  const paneUv = archPane.attributes.uv;
  for (let i = 0; i < paneUv.count; i++) paneUv.setXY(i, paneUv.getX(i) + .5, (paneUv.getY(i) + 1) / 1.5);
  const ring = new THREE.Shape(); ring.absarc(0, 0, .61, 0, Math.PI, false);
  ring.lineTo(-.5, 0); ring.absarc(0, 0, .5, Math.PI, 0, true); ring.closePath();
  const archRing = geo(new THREE.ExtrudeGeometry(ring, { depth: .24, bevelEnabled: true,
    bevelSegments: 1, bevelThickness: .035, bevelSize: .016, curveSegments: 20 }));
  const oval = geo(new THREE.TorusGeometry(1, .09, 5, 16));
  const sphere = geo(new THREE.SphereGeometry(1, 12, 8));
  function facade(cx, cz, angle = 0) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    return {
      box(m, x, y, z, w, h, d, fine = false) { box(m, cx + x * cos + z * sin, y, cz - x * sin + z * cos, w, h, d, angle, fine); },
      add(g, m, x, y, z, sx, sy, sz) { instance(g, m, cx + x * cos + z * sin, y, cz - x * sin + z * cos, sx, sy, sz, angle + Math.PI); },
    };
  }
  function railing(b, x, y, z, width, elaborate = false) {
    b.box(iron, x, y + .52, z, width, .1, .12);
    b.box(iron, x, y - .45, z, width, .08, .1);
    const count = Math.ceil(width / .45);
    for (let i = 0; i <= count; i++) {
      const dx = -width / 2 + i / count * width;
      b.box(iron, x + dx, y, z, .055, 1, .075, !elaborate);
      if (elaborate && i % 2) b.add(oval, iron, x + dx, y, z, .17, .32, .3);
    }
  }
  function palaceWindow(b, x, y, w, h, index, balcony = false) {
    // The recess is deliberately deeper than its jambs and projecting sill.
    const spring = y + h / 6;
    b.add(archPane, shadow, x, spring, -.03, w + .42, (h + .35) / 1.5, 1);
    b.add(archPane, glass[index % glass.length], x, spring, -.13, w, h / 1.5, 1);
    b.add(archRing, trim, x, spring, -.43, w, h / 1.5, 1);
    for (const side of [-1, 1]) b.box(trim, x + side * (w / 2 + .16), spring - h / 3, -.34, .25, h / 1.5, .65);
    b.box(frame, x, y - .08, -.28, .09, h - .25, .12);
    b.box(frame, x, spring - .05, -.29, w, .09, .15);
    b.box(frame, x, y - h * .24, -.29, w, .07, .13);
    b.box(trim, x, y - h / 2 - .14, -.48, w + .85, .28, 1.05);
    b.box(deeperPink, x, y - h / 2 - .38, -.16, w + .58, .18, .54);
    b.box(trim, x, y + h / 2 + .18, -.4, .48, .55, .62);
    if (balcony) {
      b.box(stone, x, y - h / 2 - .2, -.85, w + 1.1, .22, 1.65);
      railing(b, x, y - h / 2 + .47, -1.62, w + .85, true);
      for (const side of [-1, 1]) b.box(iron, x + side * (w / 2 + .42), y - h / 2 + 1, -.87, .08, .08, 1.45);
      for (const dx of [-w * .3, w * .3]) b.box(trim, x + dx, y - h / 2 - .55, -.57, .36, .6, .85);
    }
  }
  function rectangularWindow(b, x, y, w, h, index, ornate = false) {
    b.box(shadow, x, y, -.06, w + .3, h + .28, .17);
    b.box(glass[index % glass.length], x, y, -.18, w, h, .08);
    for (const side of [-1, 1]) b.box(frame, x + side * (w / 2 + .1), y, -.29, .17, h + .45, .32);
    b.box(frame, x, y + h / 2 + .13, -.31, w + .5, .2, .36);
    b.box(frame, x, y - h / 2 - .14, -.4, w + .65, .23, .65);
    b.box(frame, x, y, -.3, .075, h, .1, true);
    b.box(frame, x, y + h * .13, -.3, w, .075, .1, true);
    if (ornate) {
      b.box(stone, x, y + h / 2 + .4, -.38, w + .85, .22, .68, true);
      b.box(stone, x, y - h / 2 - .37, -.19, w + .38, .17, .35, true);
    }
  }
  function mansard(x, y, z, w, d, h, material = copper) {
    const inset = 2.5;
    const vertices = [[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,0,d/2],[-w/2,0,d/2],
      [-w/2+inset,h,-d/2+inset],[w/2-inset,h,-d/2+inset],[w/2-inset,h,d/2-inset],[-w/2+inset,h,d/2-inset]];
    const indices = [0,4,1,1,4,5,1,5,2,2,5,6,2,6,3,3,6,7,3,7,0,0,7,4,4,7,5,5,7,6];
    const pos = [], uv = [];
    for (const index of indices) { const p = vertices[index]; pos.push(...p); uv.push((p[0] + p[2]) / 4, (p[1] + p[2]) / 4); }
    const g = geo(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; root.add(m);
  }

  // Three projecting pavilions, a rusticated lower floor and a recessed arcade.
  box(pink, 0, 11.4, 111, 132, 22.8, 34);
  box(deeperPink, 0, 4.6, 93.65, 132, 9.2, .65);
  box(stone, 0, .22, 92.2, 138, .44, 6.6);
  for (const [y, height, depth] of [[.75,.48,1.2],[9.6,.48,1.1],[10.1,.2,1.5],[17.4,.38,1.1],[22.5,.55,1.6],[23.1,.36,2.1]]) {
    box(trim, 0, y, 93.45, 135, height, depth);
  }
  for (let x = -64; x <= 64; x += 2) box(trim, x, 22.01, 93.1, .55, .48, .8);
  for (const side of [-1, 1]) {
    mansard(side * 42, 23.1, 111, 49, 35, 3.6);
    box(pink, side * 53, 12.45, 93.2, 26, 24.9, 2.4);
    for (const y of [.8, 10, 17.4, 24.7, 25.2]) box(trim, side * 53, y, 92.1, 28, .38, 1.3);
  }
  box(pink, 0, 14.2, 92.35, 28, 28.4, 3.3);
  box(trim, 0, 28.3, 91.4, 30, .7, 2.9);
  box(trim, 0, 29, 92.3, 31, .38, 4.2);
  // Rectangular pieces are symmetric; use mirrored local X to keep placement clear.
  const palaceFront = (z) => ({
    box(m,x,y,d,w,h,depth) { box(m,x,y,z+d,w,h,depth); },
    add(g,m,x,y,d,sx,sy,sz) { instance(g,m,x,y,z+d,sx,sy,sz,Math.PI); },
  });
  for (let x = -62; x <= 62; x += 6.2) {
    if (Math.abs(x) < 16 || Math.abs(x) > 39) continue;
    const b = palaceFront(93.25), index = Math.round(x + 62);
    palaceWindow(b, x, 4.9, 3.1, 5.4, index);
    palaceWindow(b, x, 13.7, 3.05, 5.1, index + 1, true);
    rectangularWindow(b, x, 20, 2.5, 2.1, index);
  }
  for (const side of [-1,1]) {
    const b = palaceFront(91.95);
    for (let i = 0; i < 4; i++) {
      const x = side * (43.4 + i * 6.1);
      palaceWindow(b, x, 4.9, 3.4, 5.8, i);
      palaceWindow(b, x, 13.7, 3.4, 5.4, i + 1, true);
      rectangularWindow(b, x, 21, 2.8, 2.8, i);
    }
    for (const x of [side * 40, side * 65.8]) {
      box(trim,x,12.1,91.5,.8,24,1.1);
      for(let y=1.8;y<24;y+=1.5) box(trim,x,y,91.15,1.2,.58,1.1);
    }
  }
  const central = palaceFront(90.63);
  for (const x of [-9, -4.5, 0, 4.5, 9]) {
    palaceWindow(central, x, 22.4, 2.7, 4.3, 0);
    if (x !== 0) palaceWindow(central, x, 13.6, 2.8, 5.1, 2, false);
    palaceWindow(central, x, 4.5, 3.4, 7, 1);
  }
  // The portal is iron and timber with brass fittings, recessed behind the columns.
  box(shadow, 0, 4.2, 90.42, 3.5, 7.7, .18);
  for (const x of [-.85,.85]) {
    box(iron,x,3.9,90.24,1.58,6.5,.16);
    for(const y of [1.5,3.4,5.4]) box(deeperPink,x,y,90.12,1.12,1.35,.1);
    pillar(gold,x*.27,3.7,90.02,.065,.65);
  }
  box(trim,0,10.1,89.7,29,.55,2.9);
  box(stone,0,10.5,89.45,17,.38,3.4);
  railing(central,0,11.3,-2.8,16.2,true);
  for(const side of [-1,1]) for(const x of [side*12.9,side*6.8]) {
    pillar(trim,x,15.6,89.94,.36,9.5);
    box(trim,x,10.9,89.9,1.1,.45,1.1); box(trim,x,20.4,89.9,1.35,.55,1.3);
  }
  // Carved pediment, small crest and repeated stone balusters.
  const triangle = new THREE.Shape(); triangle.moveTo(-9,0); triangle.lineTo(9,0); triangle.lineTo(0,3.3); triangle.closePath();
  const pediment = new THREE.Mesh(geo(new THREE.ExtrudeGeometry(triangle,{depth:.6,bevelEnabled:true,bevelSize:.09,bevelThickness:.09,bevelSegments:1})),trim);
  pediment.position.set(0,29.05,91.15); pediment.castShadow=pediment.receiveShadow=true; root.add(pediment);
  instance(oval, gold, 0,30.25,90.95,.75,1.02,.8,Math.PI);
  instance(sphere,stone,0,30.25,91,.52,.75,.18);
  for(let x=-65;x<=65;x+=1.4) {
    if(Math.abs(x)<16 || Math.abs(x)>39) continue;
    pillar(trim,x,24,93,.12,1.2); ball(trim,x,24,93,.21,.28,.21);
  }
  for(const side of [-1,1]) box(trim,side*27.8,24.65,93,24,.22,.55);

  const domeGeo = geo(new THREE.SphereGeometry(1,40,22,0,Math.PI*2,0,Math.PI/2));
  const rimGeo = geo(new THREE.TorusGeometry(1,.024,8,48));
  for(const side of [-1,1]) {
    const x=side*53,z=104.5;
    pillar(pink,x,26.2,z,8.3,2.2);
    const dome=new THREE.Mesh(domeGeo,copper); dome.position.set(x,27.2,z); dome.scale.set(8.6,5.6,9.5);
    dome.castShadow=dome.receiveShadow=true; root.add(dome);
    const rim=new THREE.Mesh(rimGeo,copper); rim.rotation.x=Math.PI/2; rim.position.set(x,27.2,z);rim.scale.set(8.8,9.7,8.8);root.add(rim);
    for(let rib=0;rib<12;rib++) {
      const a=rib*Math.PI/6,points=[];
      for(let i=0;i<=12;i++) {const t=i/12*Math.PI/2;points.push(new THREE.Vector3(x+Math.cos(a)*Math.cos(t)*8.65,27.2+Math.sin(t)*5.65,z+Math.sin(a)*Math.cos(t)*9.55));}
      root.add(new THREE.Mesh(geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),16,.045,4,false)),copper));
    }
    pillar(copper,x,33.4,z,.22,1.8); instance(sphere,gold,x,34.4,z,.3,.42,.3);
    const b=palaceFront(94.85);
    palaceWindow(b,x,27.1,2.6,3.2,0);
    box(trim,x,25.4,94.45,4.3,.3,1.1);
  }
  // Side elevations are visible all around the circuit, so they receive the same joinery.
  for(const side of [-1,1]) {
    const b=facade(side*66,111,side<0?Math.PI/2:-Math.PI/2);
    for(const y of [.8,9.8,17.4,22.7]) b.box(trim,0,y,-.3,34,.4,.9);
    for(const x of [-12,-6,0,6,12]) {
      for(const y of [4.8,13.5]) rectangularWindow(b,x,y,3.1,4.6,Math.abs(x),true);
      rectangularWindow(b,x,20,2.5,2.1,0);
    }
  }

  // Cabildo: arcaded galleries, tile roof and a proper clock tower.
  box(stone,-2,5.5,-88,73,11,15);
  box(trim,-2,6.1,-79.9,75,.45,1.1);box(trim,-2,11.2,-88,75,.6,17);
  const cabildo=facade(-2,-80,Math.PI);
  for(let x=-31;x<=31;x+=7.75) {
    palaceWindow(cabildo,x,2.8,4.4,4.6,0);
    palaceWindow(cabildo,x,8.6,3.7,3.5,1);
    railing(cabildo,x,7.4,-.7,4.5);
  }
  mansard(-2,11.5,-88,76,18,2.2,deeperPink);
  box(stone,-2,17,-88,10,12,11);box(trim,-2,23.1,-88,12,.65,13);
  for(const side of [-1,1]) {box(trim,-2+side*4.7,17.5,-81.9,.65,10,.8);}
  rectangularWindow(cabildo,0,19,3.3,4.7,0,true);
  mansard(-2,23.4,-88,12.5,13.5,3,copper);
  pillar(iron,-2,28,-88,.075,4);

  // Surrounding blocks: masonry on all four sides, cornices, glazed street floors,
  // small balconies and rooftop equipment. Everything repeated remains instanced.
  for(const side of [-1,1]) for(let i=0;i<9;i++) {
    const x=side*(164+(i%3===1?3:0)),z=-182+i*40;
    const h=24+(i*7%24),w=22,d=26,m=city[(i+(side>0?1:0))%city.length];
    box(stone,x,.04,z,w+5,.18,d+5);
    box(m,x,h/2,z,w,h,d);
    box(stone,x,2.1,z,w+.2,4.2,d+.2);
    box(stone,x,.45,z,w+1,.9,d+1);
    box(frame,x,4.5,z,w+.8,.5,d+.8);
    box(frame,x,h-.4,z,w+1.3,.4,d+1.3);
    box(roofStone,x,h+.03,z,w-.4,.4,d-.4);
    for(const wall of [
      {x,z:z-d/2,angle:0,width:w}, {x,z:z+d/2,angle:Math.PI,width:w},
      {x:x-w/2,z,angle:Math.PI/2,width:d}, {x:x+w/2,z,angle:-Math.PI/2,width:d},
    ]) {
      const b=facade(wall.x,wall.z,wall.angle), columns=wall.width>23?4:3,spacing=wall.width/(columns+.6);
      b.box(stone,0,h+.62,.12,wall.width,.9,.45);b.box(frame,0,h+1.12,.1,wall.width+.5,.18,.7);
      for(let row=0,y=7;y<h-2;y+=4.2,row++) {
        if(row%2===1)b.box(frame,0,y-1.95,-.15,wall.width,.16,.3);
        for(let col=0;col<columns;col++) {
          const dx=(col-(columns-1)/2)*spacing;
          rectangularWindow(b,dx,y,2.7,2.65,row+col+i,i%3!==2);
          if(i%3===1 && row%2===0) {
            b.box(stone,dx,y-1.48,-.65,3.5,.2,1.1);railing(b,dx,y-1,-1.13,3.3);
          }
        }
      }
      for(let col=0;col<columns;col++) {
        const dx=(col-(columns-1)/2)*spacing;
        rectangularWindow(b,dx,2.1,spacing-1,3.25,col,true);
        b.box(iron,dx,3.96,-.48,spacing-.4,.38,.7);
      }
      for(const sx of [-1,1]) {
        b.box(frame,sx*(wall.width/2-.35),h/2,-.2,.45,h,.4);
        for(let y=5.8;y<h-1;y+=1.4)b.box(stone,sx*(wall.width/2-.6),y,-.27,1.15,.34,.48,true);
      }
    }
    box(roofStone,x+4,h+1.1,z+4,4,1.8,5);
    for(let slat=0;slat<6;slat++)box(iron,x+4,h+1.98,z+2+slat*.65,3.5,.05,.12);
    pillar(stone,x-5,h+1.1,z-6,.6,2);pillar(iron,x-5,h+2.2,z-6,.82,.22);
    if(i%3===0)mansard(x,h+.5,z,w+.5,d+.5,3.4);
  }
}
