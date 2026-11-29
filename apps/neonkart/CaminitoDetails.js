import * as THREE from 'three';
import { sampleTrack, TRACK_LENGTH, TRACK_WIDTH } from './track.js';

// All small parts enter shared, spatially culled batches owned by the scenery.
export function buildCaminitoNeighbourhood(ctx) {
  const { begin, put, block, beam, g, m, canvas, mat } = ctx;
  const signs = ['CAMINITO', 'LA BOCA', 'TANGO', 'ALMACÉN', 'GALERÍA', 'EL CONVENTILLO'].map((name, i) => {
    const map = canvas(1024, 256, (c, w, h) => {
      c.fillStyle = ['#173e4a','#703a31','#204a68'][i % 3]; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#cba561'; c.lineWidth = 7; c.strokeRect(12, 12, w - 24, h - 24);
      c.lineWidth = 1; c.strokeRect(25, 25, w - 50, h - 50);
      c.fillStyle = '#eedba7'; c.textAlign = 'center';
      c.font = 'bold 91px Georgia'; c.fillText(name, w / 2, 133, w - 70);
      c.font = '24px Georgia'; c.fillText(['ARTE  •  BUENOS AIRES', 'BARRIO DE COLORES', 'DESDE EL CORAZÓN DE LA BOCA'][i % 3], w / 2, 193);
      for (const x of [36,w-36]) for (const y of [36,h-36]) { c.fillStyle = '#84683d'; c.beginPath(); c.arc(x,y,5,0,Math.PI*2); c.fill(); }
    });
    return mat(new THREE.MeshStandardMaterial({ map, roughness: .72 }));
  });
  const mural = mat(new THREE.MeshStandardMaterial({ roughness: .95, map: canvas(512,512,(c,w,h) => {
    c.fillStyle='#e1c582'; c.fillRect(0,0,w,h);
    c.fillStyle='#345476'; c.fillRect(0,h*.55,w,h*.45);
    for(let i=0;i<7;i++){c.fillStyle=['#b54e39','#d79c3d','#5f8b86'][i%3];c.fillRect(i*78,180-i%3*32,68,160+i%3*32);}
    c.strokeStyle='#173d50';c.lineWidth=14;c.beginPath();c.moveTo(50,225);c.lineTo(50,65);c.lineTo(450,65);c.lineTo(450,230);c.stroke();
    c.lineWidth=5;for(let i=0;i<7;i++){c.beginPath();c.moveTo(60+i*62,65);c.lineTo(60+i*62,173);c.stroke();}
    c.fillStyle='#f2e3b5';c.font='bold 37px Georgia';c.textAlign='center';c.fillText('LA BOCA',w/2,443);
  }) }));

  function window(x, y, z, accent, index, balcony) {
    block(m.dark,x,y,z+.06,1.88,2.42,.22);
    block(m.glass,x,y,z+.19,1.5,2.12,.07);
    for(const sx of [-1,1]) {
      block(m.frame,x+sx*.84,y,z+.24,.14,2.43,.23);
      // Open louvred shutters: frames and angled slats have actual depth.
      const shutterX=x+sx*1.2;
      block(accent,shutterX,y,z+.14,.55,2.32,.1);
      for(let j=0;j<9;j++) put(g.box,accent,shutterX,y-.94+j*.235,z+.22,.48,.1,.1,-.35);
      block(m.iron,shutterX-sx*.19,y-.78,z+.3,.07,.16,.06);
      block(m.iron,shutterX-sx*.19,y+.78,z+.3,.07,.16,.06);
    }
    block(m.frame,x,y,z+.26,.065,2.13,.11);
    block(m.frame,x,y+.28,z+.26,1.57,.07,.11);
    block(m.frame,x,y+1.24,z+.25,2.07,.18,.32);
    block(m.frame,x,y-1.23,z+.32,2.18,.18,.55);
    if(!balcony) return;
    const y0=y-1.17, rail=index%4===0?m.yellow:m.iron;
    block(m.stone,x,y0-.06,z+.88,3.15,.19,1.6);
    for(const sx of [-1,1]) {
      beam(m.iron,[x+sx*1.05,y0-.65,z+.18],[x+sx*1.05,y0-.12,z+1.45],.08);
      block(rail,x+sx*1.48,y0+.97,z+.88,.075,.075,1.5);
      block(rail,x+sx*1.48,y0+.53,z+1.55,.09,1.05,.09);
    }
    for(const ry of [.2,.93,1.04])block(rail,x,y0+ry,z+1.58,3.05,.055,.065);
    for(let b=-4;b<=4;b++)block(rail,x+b*.33,y0+.58,z+1.58,.035,.85,.045);
    for(const bx of [-.95,0,.95])put(g.ring,rail,x+bx,y0+.6,z+1.59,.21,.27,.6);
    if(index%3===0){
      block(m.terracotta,x+.5,y0+.22,z+.8,1.3,.35,.4);
      for(let j=0;j<4;j++){
        put(g.foliage,m.green,x+.06+j*.3,y0+.51,z+.82,.27,.24,.29);
        put(g.sphere,m.flower,x+.08+j*.3,y0+.7,z+.84,.09,.08,.09);
      }
    }
  }

  function house(progress, side, index) {
    const sample=sampleTrack(progress,side*(TRACK_WIDTH/2+8.9));
    begin(sample.position.x,sample.position.z,sample.heading+side*Math.PI/2);
    const w=12+index%4*.8,d=9+index%3*.7,front=d/2;
    const stories=index%4===1?3:2,h=stories*3.35+.5;
    const color=m.walls[index%m.walls.length],accent=m.walls[(index+3)%m.walls.length];
    block(color,0,h/2+.18,0,w,h,d);
    block(index%3===0?m.brick:accent,0,1.67,front+.04,w,3.05,.12);
    block(m.stone,0,.35,front+.16,w+.1,.55,.3);
    for(const x of [-w/2+.1,w/2-.1]) {
      block(accent,x,h/2+.28,front+.16,.23,h,.26);
      block(m.iron,x-.2,h/2,front+.3,.08,h,.08);
      for(let y=1;y<h;y+=2.2)block(m.iron,x-.2,y,front+.35,.18,.06,.1);
    }
    for(const [y,width,height,depth] of [[3.44,w+.2,.19,.32],[3.58,w+.4,.09,.45],[h+.27,w+.6,.24,.48],[h+.47,w+.9,.12,.65]])
      block(accent,0,y,front+.15,width,height,depth);
    put(g.box,m.roof,0,h+.36,-.25,w+.8,.18,d+1.2,.045);
    block(m.iron,0,h+.5,front+.35,w+.9,.12,.15);
    // Roof equipment, flues, roof edging and the occasional masonry parapet.
    if(index%3===1){
      block(m.brick,-w*.3,h+1,-1,.85,1.3,.85);block(m.stone,-w*.3,h+1.7,-1,1.12,.2,1.12);
      put(g.cylinder,m.dark,w*.25,h+1.03,-1.5,.62,1.2,.62);
      put(g.cone,m.iron,w*.25,h+1.76,-1.5,.7,.27,.7);
    }
    const doorX=-w*.3;
    block(m.dark,doorX,1.64,front+.15,1.97,2.9,.2);
    for(const sx of [-1,1])block(m.frame,doorX+sx*1.05,1.65,front+.27,.13,3.05,.28);
    block(m.frame,doorX,3.2,front+.27,2.23,.18,.28);
    block(m.wood,doorX,1.48,front+.29,1.78,2.58,.1);
    block(m.glass,doorX,2.04,front+.36,1.45,1.1,.05);
    for(const x of [-.45,.45])block(accent,doorX+x,.83,front+.37,.61,.62,.05);
    block(m.yellow,doorX+.62,1.4,front+.43,.055,.28,.055);
    block(m.stone,doorX,.17,front+.61,2.6,.23,.85);
    block(m.stone,doorX,.08,front+1.03,2.86,.14,.5);
    for(let k=0;k<2;k++){
      const x=1+k*2.75;
      block(m.dark,x,1.9,front+.13,2.23,2.13,.22);
      block(m.glass,x,1.9,front+.27,1.99,1.88,.08);
      for(const sx of [-1,1])block(m.frame,x+sx*1.06,1.9,front+.32,.105,2.1,.13);
      for(const yy of [.89,1.83,2.93])block(m.frame,x,yy,front+.32,2.22,.09,.15);
      block(m.frame,x,1.9,front+.32,.07,2.04,.12);
    }
    for(let story=1;story<stories;story++)for(let k=0;k<3;k++)
      window((k-1)*w*.29,story*3.35+1.85,front,accent,index+k,story===1&&index%3!==2);
    // Striped fabric canopies, scalloped valances and iron supports.
    if(index%4!==0){
      const awningY=3.15;
      for(let j=0;j<12;j++){
        const x=-1.25+j*.49, fabric=j%2?m.frame:accent;
        put(g.box,fabric,x,awningY,front+.91,.5,.055,1.75,.2);
        block(fabric,x,awningY-.19,front+1.75,.49,.27,.07);
      }
      for(const x of [-1.4,4.5])beam(m.iron,[x,2.42,front+.2],[x,3,front+1.68],.045);
    }
    block(m.wood,1.6,3.77,front+.27,6.25,.99,.17);
    put(g.plane,signs[index%signs.length],1.6,3.77,front+.37,6.06,.85,1);
    if(index%8===3){
      // Ornate upper front, reminiscent of the brightly painted corner houses.
      block(accent,0,h+.81,front+.08,w*.82,.72,.31);
      put(g.arch,m.frame,0,h+.97,front+.3,1.75,.92,1);
      put(g.sphere,accent,0,h+1.91,front+.27,.24,.28,.16);
      for(const x of [-w*.38,w*.38]){
        block(m.frame,x,h+.89,front+.24,.24,.78,.24);
        put(g.sphere,m.frame,x,h+1.36,front+.24,.19,.24,.19);
      }
    }
    // Benches, framed street art and planters stay safely on the sidewalks.
    if(index%5===0){
      const x=-w*.19;
      for(let j=0;j<4;j++)block(m.wood,x,.58,front+1.35+j*.14,2.2,.075,.12);
      for(let j=0;j<3;j++)block(m.wood,x,.81+j*.16,front+1.25,2.2,.11,.09);
      for(const xx of [-.84,.84]){block(m.iron,x+xx,.31,front+1.55,.08,.57,.54);block(m.iron,x+xx,.87,front+1.44,.07,.07,.51);}
    }
    if(index%6===2){
      block(m.wood,-w*.33,2.25,front+.43,2.35,1.8,.14);
      put(g.plane,mural,-w*.33,2.25,front+.51,2.15,1.6,1);
    }
    if(index%3===2){
      put(g.pot,m.terracotta,w*.39,.44,front+.82,.48,.75,.48);
      for(let i=0;i<5;i++)put(g.foliage,i%2?m.green:m.leaf,w*.39+Math.cos(i*2)*.24,.98+i%2*.16,front+.82+Math.sin(i*2)*.22,.34,.45,.34);
    }
  }
  const count=Math.floor(TRACK_LENGTH/17);
  for(let i=0;i<count;i++)for(const side of [-1,1])house((i+.45)/count,side,i*2+(side>0?1:0));

  // Sparse festoons and utility wires add depth above the street, clear of karts.
  for(let i=4;i<count;i+=12){
    const sample=sampleTrack((i+.5)/count);begin(sample.position.x,sample.position.z,sample.heading);
    const span=TRACK_WIDTH+6;
    for(let j=0;j<12;j++){
      const x0=-span/2+span*j/12,x1=-span/2+span*(j+1)/12;
      const y0=8.7-.85*Math.sin(j/12*Math.PI),y1=8.7-.85*Math.sin((j+1)/12*Math.PI);
      beam(m.iron,[x0,y0,0],[x1,y1,0],.027);
      if(j%2===0){
        const x=(x0+x1)/2,y=(y0+y1)/2-.35;
        for(const face of [0,Math.PI])put(g.pennant,m.walls[(i+j)%m.walls.length],x,y,0,.55,.7,1,0,face);
      }
    }
  }

  for(let i=0;i<count;i+=3)for(const side of [-1,1]){
    const s=sampleTrack((i+.7)/count,side*(TRACK_WIDTH/2+2.25));
    begin(s.position.x,s.position.z,s.heading);
    put(g.cylinder,m.iron,0,.28,0,.22,.55,.22);
    put(g.cylinder,m.iron,0,2.65,0,.075,4.9,.075);
    for(const y of [.6,3.9,4.7])put(g.sphere,m.iron,0,y,0,.12,.16,.12);
    for(const sx of [-1,1]){
      beam(m.iron,[0,4.1,0],[sx*.72,4.68,0],.06);
      put(g.arch,m.iron,sx*.43,4.61,0,.4,.38,1);
      put(g.cylinder,m.iron,sx*.82,4.66,0,.06,.5,.06);
      block(m.lampGlass,sx*.82,4.75,0,.29,.45,.29);
      for(const dx of [-.18,.18])for(const dz of [-.18,.18])block(m.iron,sx*.82+dx,4.75,dz,.035,.52,.035);
      put(g.cone,m.iron,sx*.82,5.1,0,.34,.3,.34);
      put(g.sphere,m.iron,sx*.82,5.3,0,.065,.1,.065);
      block(m.iron,sx*.82,4.46,0,.4,.07,.4);
    }
  }
  for(let i=0;i<Math.floor(TRACK_LENGTH/9);i++)for(const side of [-1,1]){
    const s=sampleTrack(i*9/TRACK_LENGTH,side*(TRACK_WIDTH/2+.75));begin(s.position.x,s.position.z,s.heading);
    put(g.cylinder,m.iron,0,.08,0,.21,.14,.21);
    put(g.cylinder,i%2?m.yellow:m.blue,0,.47,0,.105,.83,.105);
    put(g.cylinder,m.frame,0,.75,0,.113,.12,.113);
    put(g.sphere,m.iron,0,.91,0,.13,.09,.13);
    if(i%3===0){
      block(m.dark,-.35,.115,0,.52,.055,1.1);
      for(let j=0;j<7;j++)block(m.iron,-.35,.151,-.44+j*.146,.49,.018,.035);
    }
  }
}

export function buildBombonera({ begin, put, block, beam, g, m, canvas, mat }) {
  begin(-105,-232);
  const paintedConcrete=mat(new THREE.MeshStandardMaterial({
    map:canvas(512,512,(c,w,h)=>{
      c.fillStyle='#1b5390';c.fillRect(0,0,w,h);
      for(let i=0;i<10500;i++){
        const x=(i*73)%w,y=(i*193)%h;
        c.fillStyle=i%3?'#071c3321':'#acd4fa12';c.fillRect(x,y,1+(i%3),1+(i%2));
      }
      for(let y=0;y<h;y+=64){c.fillStyle='#0b2b5248';c.fillRect(0,y,w,3);c.fillStyle='#abccea26';c.fillRect(0,y+4,w,1);}
      for(let x=0;x<w;x+=128){c.fillStyle='#102d524a';c.fillRect(x,0,3,h);}
    }),roughness:.82,metalness:.09,
  }));
  block(m.stone,0,.6,0,119,1.2,84);
  block(paintedConcrete,0,13.5,34,108,27,9);
  block(m.dark,0,4.5,38.7,106,5.7,.3);
  for(const x of [-52,52]){
    block(m.blue,x,12,-1,11,24,73);
    for(const y of [6.5,13.3,20.1])block(m.yellow,x+(x>0?5.6:-5.6),y,-1,.35,1.1,72);
  }
  block(m.blue,0,10,-35,103,20,10);
  block(m.green,0,1.25,-4,83,.05,51);
  for(const x of [-37,37])block(m.white,x,1.31,-4,.15,.035,44);
  for(const z of [-26,18])block(m.white,0,1.31,z,74,.035,.15);
  for(const y of [7.5,14,20.5]){
    block(m.yellow,0,y,39.1,109,1.12,.65);
    block(m.stone,0,y-.65,39.5,110,.23,1.15);
    block(m.dark,0,y+1.7,38.75,106,2.15,.13);
    for(let x=-51;x<=51;x+=4.25){
      block(m.stone,x,y+1.8,39.1,.23,2.5,.8);
      block(m.iron,x,y+1.1,39.6,.045,1.4,.05);
    }
    block(m.iron,0,y+1.72,39.62,107,.065,.06);
  }
  for(let x=-51;x<=51;x+=8.5){
    block(m.stone,x,13,39.7,.46,25.4,1.4);
    block(m.blue,x,3.1,40.5,1.1,5.7,1.5);
    block(m.yellow,x+3.8,5.55,39.1,5.4,.55,.24);
    for(let bar=0;bar<7;bar++)block(m.iron,x+1.5+bar*.62,3.1,39.32,.065,4.2,.14);
  }
  // Layered concrete terraces, recessed galleries and an overhanging roof make
  // the blue-and-gold silhouette legible from the racing street.
  for(const y of [9.2,16.1,22.8]){
    block(m.dark,0,y,39.41,105,2.2,.18);
    block(m.yellow,0,y-1.21,39.72,108,.24,.26);
    for(let x=-50;x<=50;x+=5){
      block(m.glass,x,y,39.55,3.7,1.42,.09);
      block(m.iron,x+2.2,y,39.77,.085,2.13,.1);
      block(m.iron,x,y+.77,39.76,4.6,.065,.1);
    }
  }
  block(m.roof,0,28.7,34.5,116,.9,15);
  block(m.iron,0,29.28,42.1,116,.26,.35);
  block(m.yellow,0,29.47,42.31,116,.12,.12);
  for(let x=-54;x<=54;x+=6){
    beam(m.stone,[x,25.3,39.8],[x,28.6,42.25],.22);
    block(m.iron,x,30.1,35.3,.16,1.6,10.8);
  }
  for(const side of [-1,1]){
    const x=side*58;
    block(m.stone,x,14.3,1,2,28,77);
    block(paintedConcrete,x+side*1.1,14.5,1,.2,27,76);
    for(let z=-34;z<36;z+=9){
      block(m.dark,x+side*1.3,13.4,z,.15,17,4.8);
      block(m.yellow,x+side*1.4,5,z,.18,.42,7.5);
      block(m.yellow,x+side*1.4,21.7,z,.18,.42,7.5);
      block(m.stone,x+side*1.45,14,z+4,.34,25,.55);
    }
  }
  // Entrance plaza, ticket gates and glass bays stay outside the drivable ribbon.
  block(m.stone,0,.18,48,113,.36,11);
  for(let stair=0;stair<3;stair++)block(m.stone,0,.3+stair*.23,45.7-stair*.75,107-stair*1.1,.24,1.1);
  for(let x=-48;x<=48;x+=8){
    block(m.dark,x,3.15,41.15,6.8,5.55,.28);
    block(m.glass,x,3.2,41.34,5.3,4.7,.1);
    for(const dx of [-2.5,0,2.5])block(m.iron,x+dx,3.2,41.5,.085,4.75,.09);
    block(m.iron,x,5.5,41.5,5.45,.12,.1);
    block(m.stone,x+3.85,3.1,41.1,.7,6.2,.85);
    block(m.yellow,x,6.35,41.61,6.7,.22,.14);
  }
  for(let x=-52;x<=52;x+=13){
    block(m.blue,x,7.05,41.55,10.2,.8,.4);
    block(m.yellow,x,7.5,41.76,10.3,.15,.16);
  }
  // Tiered terraces inside the stadium; kept behind the main facade.
  for(let i=0;i<10;i++){
    for(const side of [-1,1])block(i%3?m.blue:m.yellow,side*(44+i*.75),3.2+i*1.75,-1,1.3,.58,63);
    block(i%3?m.blue:m.yellow,0,3.2+i*1.55,-27-i*.78,86,.58,1.3);
  }
  // The upper facade uses unlettered blue-and-gold ribs, not a nameplate.
  block(paintedConcrete,0,25,40.6,62,5.1,.52);
  block(m.yellow,0,27.52,40.98,63,.19,.22);
  block(m.yellow,0,22.47,40.98,63,.19,.22);
  for(let i=0;i<=20;i++){
    const x=-29+i*2.9;
    block(i%2?m.dark:m.blue,x,25,41.06,1.78,3.96,.11);
    block(m.iron,x+1.43,25,41.13,.065,4.55,.09);
  }
  for(const x of [-33,33]){
    block(m.stone,x,24.9,40.9,1.2,6.3,.7);
    block(m.yellow,x,28.15,40.98,2.1,.3,.85);
  }
  for(const x of [-53,53])for(const z of [-34,34]){
    for(const dx of [-.8,.8])put(g.cylinder,m.iron,x+dx,35,z,.12,22,.12);
    for(let y=25;y<46;y+=2){
      beam(m.iron,[x-.8,y,z],[x+.8,y+2,z],.07);
      block(m.iron,x,y,z,1.6,.07,.1);
    }
    block(m.iron,x,46,z,7.8,3.6,.55);
    for(let row=0;row<3;row++)for(let j=-2;j<=2;j++){
      put(g.cylinder,m.frame,x+j*1.4,44.8+row*1.17,z+.38,.46,.25,.46,Math.PI/2);
      put(g.sphere,m.lampGlass,x+j*1.4,44.8+row*1.17,z+.54,.34,.34,.11);
    }
  }
}

export function buildCaminitoStart({ begin, put, block, beam, g, m, canvas, mat, root }) {
  const start=sampleTrack(0),edge=TRACK_WIDTH/2+1.65;
  begin(start.position.x,start.position.z,start.heading);
  for(const side of [-1,1]){
    const x=side*edge;
    block(m.stone,x,.2,0,2.2,.4,3);
    for(const xx of [-.55,.55])for(const z of [-.7,.7]){
      put(g.cylinder,m.iron,x+xx,.43,z,.08,.18,.08);
      block(m.iron,x+xx,3.85,z,.16,7,.16);
    }
    for(let y=.7;y<6.9;y+=1.1){
      for(const z of [-.7,.7])beam(m.iron,[x-.55,y,z],[x+.55,y+1.05,z],.085);
      for(const xx of [-.55,.55])beam(m.iron,[x+xx,y,-.7],[x+xx,y+1.05,.7],.085);
    }
    block(m.blue,x,3.6,0,.72,5.9,1.25);
    block(m.yellow,x,3.65,.78,.15,5.65,.1);block(m.yellow,x,3.65,-.78,.15,5.65,.1);
    block(m.blue,x,7.33,0,2,1.5,2.3);
    for(const z of [-1.17,1.17]){
      block(m.iron,x,7.33,z,1.78,1.27,.1);
      for(let j=0;j<4;j++)block(m.yellow,x,6.92+j*.25,z*1.02,1.28,.095,.05);
    }
    for(const z of [-.76,.76])block(m.led,x-side*.57,3.55,z,.055,5.7,.05);
  }
  for(const y of [6.55,8.1])for(const z of [-.82,.82])block(m.iron,0,y,z,edge*2,.16,.16);
  for(let x=-edge;x<edge;x+=1.65){
    for(const z of [-.82,.82])beam(m.iron,[x,6.55,z],[Math.min(x+1.65,edge),8.1,z],.095);
    block(m.iron,x,8.1,0,.1,.13,1.64);
  }
  const map=canvas(3072,224,(c,w,h)=>{
    const bg=c.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#11354e');bg.addColorStop(.55,'#102a41');bg.addColorStop(1,'#0c192c');
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    c.strokeStyle='#81cbd12b';c.lineWidth=1;
    for(let x=0;x<w;x+=24){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
    for(let y=0;y<h;y+=24){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
    c.fillStyle='#e9bd3d';c.fillRect(0,0,12,h);c.fillRect(w-12,0,12,h);c.fillRect(28,12,w-56,3);
    c.strokeStyle='#73d7df';c.lineWidth=2;c.strokeRect(23,23,w-46,h-46);
    c.textAlign='left';c.fillStyle='#f7d165';c.font='bold 111px Arial';c.fillText('07',65,144);
    c.font='22px Arial';c.fillStyle='#9cc1cd';c.fillText('GRAN PREMIO',67,181);
    c.fillStyle='#6a9cae';c.fillRect(278,48,2,130);
    c.font='bold 31px Arial';c.fillStyle='#c7dfe1';c.fillText('NEONKART',350,107);
    c.font='20px Arial';c.fillStyle='#8fb6bf';c.fillText('CIRCUITO URBANO',350,145);
    c.textAlign='center';c.fillStyle='#fff0c4';c.font='bold 137px Arial';c.fillText('CAMINITO',w/2,148);
    c.fillStyle='#83d5df';c.font='bold 25px Arial';c.fillText('LA BOCA  ·  BUENOS AIRES',w/2,189);
    c.textAlign='right';c.fillStyle='#f3cf6b';c.font='bold 35px Arial';c.fillText('SALIDA / META',w-66,101);
    c.font='23px Arial';c.fillStyle='#9bc6d4';c.fillText('03 VUELTAS',w-66,140);
    for(let i=0;i<12;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#d8e0dc':'#253c49';c.fillRect(w-271+i*17,159+j*16,16,15);}
    for(const side of [-1,1])for(let i=0;i<7;i++){
      c.fillStyle=['#d6ac39','#56c6d7','#d05b51','#629b69'][i%4];
      c.fillRect(w/2+side*(700+i*37),79,13,64);
    }
  });
  const sign=mat(new THREE.MeshBasicMaterial({map,toneMapped:false}));
  // A separate front/back surface keeps the lettering readable from both sides.
  for(const face of [-1,1]){
    block(m.blue,0,7.38,face*.99,edge*2-1.5,1.95,.26);
    block(m.yellow,0,8.4,face*1.12,edge*2-1.25,.12,.14);
    put(g.plane,sign,0,7.38,face*1.14,edge*2-1.85,1.83,1,0,face<0?Math.PI:0);
    block(m.iron,0,5.98,face*.9,6.2,.8,.48);
    for(const x of [-4.8,4.8]){block(m.iron,x,6.15,face*.91,.18,.8,.18);block(m.frame,x,5.78,face*.95,1.2,.22,.52);}
  }
  const lamps=[];
  const transform=new THREE.Matrix4().makeRotationY(start.heading);transform.setPosition(start.position);
  for(const face of [-1,1])for(let i=0;i<3;i++){
    const x=(i-1)*1.7;
    put(g.cylinder,m.dark,x,5.98,face*1.22,.34,.22,.34,Math.PI/2);
    put(g.ring,m.frame,x,5.98,face*1.35,.36,.36,1);
    const material=mat(new THREE.MeshBasicMaterial({color:0x263547,toneMapped:false}));
    const light=new THREE.Mesh(g.sphere,material);light.scale.set(.27,.27,.09);
    light.position.set(x,5.98,face*1.38).applyMatrix4(transform);light.rotation.y=start.heading;
    light.userData.index=i;root.add(light);lamps.push(light);
  }
  for(let row=0;row<3;row++)for(let i=0;i<32;i++)block((i+row)%2?m.white:m.dark,(i-15.5)*TRACK_WIDTH/32,.011,row*.66-.66,TRACK_WIDTH/32-.018,.025,.64);
  for(const z of [-1.22,1.22])block(m.yellow,0,.019,z,TRACK_WIDTH,.025,.11);
  for(let row=0;row<4;row++)for(const side of [-1,1]){
    const x=side*4.8,z=5.5+row*5;
    block(m.white,x,.015,z,3.1,.025,.12);
    for(const sx of [-1,1])block(m.white,x+sx*1.49,.015,z+.55,.12,.025,1.1);
  }
  return lamps;
}

