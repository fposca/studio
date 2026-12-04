import { drawFootProduct } from './NeonBurguerFootArt.js';
import { drawPremiumProduct, isPremiumProduct } from './NeonBurguerPremiumArt.js';
import { shopItem } from './NeonBurguerCatalog.js';

const COLORS = { motor1: '#ffd666', motor2: '#57e8dc', motor3: '#ff7abe', jump: '#ffc863', water: '#51d8ef', winter: '#b4dfff', snowChains: '#d9f1ff', shrapnelMount: '#f6c967', bazookaMount: '#ff8d64', shrapnelAmmo: '#74e5c0', bazookaAmmo: '#ff9d74', waterMount: '#5eeaff', harpoonMount: '#9aefff', waterAmmo: '#4bd9ed', harpoonAmmo: '#a2dce5', neonSpoiler: '#5ffff0', holoCrown: '#ffde6d', sprintBoots: '#ef8bff', jumpModule: '#a8ff8d', shieldPack: '#86f3ff' };
const LABELS = { motor1: ['CALLEJERO', 'NIVEL I'], motor2: ['TURBO', 'NIVEL II'], motor3: ['COMPETICIÓN', 'NIVEL III'], jump: ['SALTADORAS', 'SALTO +18%'], water: ['ANFIBIAS', 'AGUA +15%'], winter: ['INVERNALES', 'AGARRE EN HIELO'], snowChains: ['CADENAS', 'ACCESO AL HIELO'], shrapnelMount: ['METRALLETA', 'MONTURA'], bazookaMount: ['BAZUCA', 'MONTURA'], shrapnelAmmo: ['CARGADOR', '10 DISPAROS'], bazookaAmmo: ['COHETE', '1 DISPARO'] };

function panel(c, x, y, w, h, radius, fill, stroke) {
  c.beginPath(); c.roundRect(x, y, w, h, radius); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
}
function poly(c, points, fill, stroke) {
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.2; c.stroke(); }
}
function gradient(c, x, y, x2, y2, colors) {
  const g = c.createLinearGradient(x, y, x2, y2); colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color)); return g;
}
function circle(c, x, y, r, fill, stroke) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.stroke(); }
}

// Shared illustrated product miniatures for the physical screens and purchase UI.
// Canvas artwork keeps the shop independent of additional model or image downloads.
export function drawShopProduct(c, id, x, y, width, height) {
  if (drawFootProduct(c, id, x, y, width, height) || drawPremiumProduct(c, id, x, y, width, height)) return;
  const accent = COLORS[id] || '#77ecdc';
  c.save(); c.translate(x, y); c.scale(width / 300, height / 210);
  const halo = c.createRadialGradient(150, 110, 4, 150, 110, 120); halo.addColorStop(0, `${accent}30`); halo.addColorStop(1, `${accent}00`);
  c.fillStyle = halo; c.fillRect(0, 0, 300, 210);
  c.fillStyle = '#00000065'; c.beginPath(); c.ellipse(153, 184, 99, 12, 0, 0, Math.PI * 2); c.fill();
  if (id === 'shieldPack') {
    c.save(); c.translate(150,105);
    for (let i=2;i>=0;i--) {
      const dx=(i-1)*34,dy=(1-i)*8;
      c.save();c.translate(dx,dy);
      const glow=c.createRadialGradient(0,0,4,0,0,76);glow.addColorStop(0,'#a6ffff5a');glow.addColorStop(1,'#4edfff00');c.fillStyle=glow;c.fillRect(-80,-80,160,160);
      poly(c,[[-32,-55],[0,-68],[32,-55],[34,-9],[21,31],[0,53],[-21,31],[-34,-9]],gradient(c,-34,-55,34,53,['#86f7ff','#245d8b','#092846']),'#a8fbff');
      poly(c,[[-23,-46],[0,-55],[23,-46],[24,-8],[15,24],[0,40],[-15,24],[-24,-8]],'#0b2440','#69f6ff');
      c.strokeStyle='#a4ffff';c.lineWidth=5;c.beginPath();c.moveTo(-10,-3);c.lineTo(-1,7);c.lineTo(17,-16);c.stroke();
      c.restore();
    }
    c.restore();
  } else if (id.startsWith('motor')) {
    const level = Number(id.at(-1));
    poly(c, [[57,99],[163,75],[240,111],[131,140]], '#8ca4ad', '#c1d0d2');
    poly(c, [[57,99],[131,140],[131,184],[57,143]], gradient(c,57,99,130,184,['#557381','#1c2d3d']), '#567480');
    poly(c, [[131,140],[240,111],[240,151],[131,184]], gradient(c,130,140,240,170,['#263d4a','#111a27']), '#5a7580');
    for (let i=0;i<6;i++) {
      const px=67+i*18, py=88-i*4;
      poly(c,[[px,py],[px+15,py-4],[px+46,py+19],[px+31,py+24]], gradient(c,px,py,px+34,py+25,['#e4edf0','#748e99']), '#d8e4e7');
      poly(c,[[px,py],[px+31,py+24],[px+31,py+42],[px,py+18]], '#4c6573','#9bb0b7');
    }
    for(let i=0;i<4;i++) { c.strokeStyle='#a2b5bb';c.lineWidth=3;c.beginPath();c.moveTo(145,147+i*7);c.lineTo(229,126+i*7);c.stroke(); }
    poly(c,[[88,63],[157,46],[203,68],[132,87]],gradient(c,90,48,170,90,[accent,'#536975']),accent);
    poly(c,[[88,63],[132,87],[132,98],[88,75]],'#233d4b',accent);
    for(const [bx,by] of [[94,65],[155,51],[190,68],[133,82]])circle(c,bx,by,2.4,'#f1f7f5');
    c.strokeStyle='#c7d2d4';c.lineWidth=8;c.lineJoin='round';c.beginPath();c.moveTo(68,132);c.lineTo(46,146);c.lineTo(46,169);c.lineTo(78,179);c.stroke();
    c.strokeStyle=accent;c.lineWidth=3;c.beginPath();c.moveTo(69,132);c.lineTo(47,146);c.lineTo(47,164);c.stroke();
    circle(c,158,153,14,'#111f2a','#9bb2ba');circle(c,158,153,7,'#607b89',accent);
    if(level>1){circle(c,219,98,23,gradient(c,198,75,237,120,['#d4e4e5','#294354']),accent);circle(c,219,98,13,'#0f1d2a',accent);for(let i=0;i<6;i++){const a=i*Math.PI/3;c.strokeStyle='#9bc6d3';c.lineWidth=3;c.beginPath();c.moveTo(219,98);c.lineTo(219+Math.cos(a)*11,98+Math.sin(a)*11);c.stroke();}}
    if(level===3){panel(c,73,39,14,33,4,'#344f61',accent);panel(c,94,33,14,32,4,'#344f61',accent);c.fillStyle=accent;c.fillRect(76,40,8,5);c.fillRect(97,34,8,5);}
  } else if (['jump','water','winter','snowChains'].includes(id)) {
    c.save();c.translate(151,111);c.rotate(-.2);
    c.fillStyle='#080f19';c.beginPath();c.ellipse(17,0,71,83,0,0,Math.PI*2);c.fill();
    c.fillStyle=gradient(c,-78,0,62,0,['#4a5c67','#111e2b','#08111b']);c.beginPath();c.ellipse(-7,0,71,83,0,0,Math.PI*2);c.fill();
    for(let i=0;i<26;i++){const a=i*Math.PI/13;const px=Math.cos(a)*66-7,py=Math.sin(a)*78;c.save();c.translate(px,py);c.rotate(a+Math.PI/2);panel(c,-5,-8,10,16,2,id==='winter'?'#627c8e':'#304755');c.restore();}
    c.fillStyle='#132532';c.beginPath();c.ellipse(-15,0,49,61,0,0,Math.PI*2);c.fill();c.strokeStyle=accent;c.lineWidth=4;c.stroke();
    c.save();c.translate(-15,0);c.scale(.79,1);
    circle(c,0,0,47,gradient(c,-40,-40,40,40,['#e0eff1','#4d6c7d','#b9d1dc']),'#e6eef2');circle(c,0,0,36,'#152939');
    for(let i=0;i<6;i++){c.save();c.rotate(i*Math.PI/3);poly(c,[[-5,8],[-9,37],[8,37],[5,8]],gradient(c,-9,0,9,0,['#6b8a99','#dcebef']),accent);c.restore();}
    circle(c,0,0,12,'#162d3e',accent);circle(c,0,0,5,accent);
    if(id==='winter')for(let i=0;i<12;i++){const a=i*Math.PI/6;circle(c,Math.cos(a)*55,Math.sin(a)*55,2,'#e4f7ff');}
    c.restore();c.restore();
    if(id==='snowChains'){
      c.save();c.translate(151,111);c.rotate(-.2);
      c.strokeStyle='#b6cfdb';c.lineWidth=5;c.setLineDash([9,6]);
      c.beginPath();c.ellipse(-7,0,70,82,0,0,Math.PI*2);c.stroke();c.setLineDash([]);
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8,px=Math.cos(a)*66-7,py=Math.sin(a)*78;
        c.save();c.translate(px,py);c.rotate(a+Math.PI/2);
        panel(c,-8,-5,16,10,3,'#728d9d','#edf8ff');
        c.restore();
      }
      c.restore();
    }
    if(id==='water'){for(let i=0;i<3;i++){c.strokeStyle=accent;c.lineWidth=3;c.beginPath();c.moveTo(215,142+i*11);c.bezierCurveTo(233,130+i*11,242,155+i*11,260,143+i*11);c.stroke();}}
    if(id==='jump'){c.strokeStyle=accent;c.lineWidth=5;for(let i=0;i<3;i++){c.beginPath();c.moveTo(235,153-i*21);c.lineTo(248,141-i*21);c.lineTo(261,153-i*21);c.stroke();}}
  } else if (id==='bazookaMount' || id==='bazookaAmmo') {
    c.save();c.translate(35,145);c.rotate(-.24);
    if(id==='bazookaMount') {
      panel(c,5,-45,195,61,17,gradient(c,0,-45,0,16,['#ccd9df','#536f7e','#1c3041']),'#a2c0cb');
      for(const px of [15,67,153])panel(c,px,-49,16,69,5,'#203748',accent);
      circle(c,205,-15,33,'#213746','#b7ced5');circle(c,205,-15,22,'#0b1521',accent);circle(c,205,-15,11,'#233d4a');
      poly(c,[[80,15],[105,15],[95,52],[73,52]],'#264458',accent);panel(c,100,-64,43,14,4,'#264458',accent);
    }else {panel(c,17,-29,156,37,9,gradient(c,0,-29,0,8,['#dce8e8','#546d7b']),'#bdd2d7');poly(c,[[172,-29],[216,-10],[172,8]],accent,'#ffe4c1');poly(c,[[35,-29],[7,-48],[12,-8],[7,26],[35,8]],'#536c7d',accent);panel(c,145,-31,12,41,2,'#263a4a',accent);}
    c.restore();
  } else if (id==='shrapnelAmmo') {
    for(let i=0;i<5;i++){const px=65+i*34,py=73+Math.abs(i-2)*9;panel(c,px,py,25,101,5,gradient(c,px,0,px+25,0,['#655137','#efd59a','#9d7c4b']),'#e3caa0');poly(c,[[px,py],[px+12.5,py-33],[px+25,py]],'#cfdce3','#f4e8cc');panel(c,px,py+83,25,9,2,'#223744',accent);}
  } else {
    c.save();c.translate(30,140);c.rotate(-.2);
    panel(c,25,-51,147,55,7,gradient(c,0,-50,0,5,['#91aebb','#263d50']),'#8ea6af');
    for(let i=0;i<3;i++)panel(c,170,-43+i*15,74,9,3,'#778f9c','#c0d2d8');
    poly(c,[[66,5],[92,5],[79,49],[56,49]],'#1d3042',accent);panel(c,115,4,27,41,4,'#35566b',accent);
    panel(c,58,-68,64,12,3,'#1a3040',accent);panel(c,0,-43,27,40,4,'#233a4b',accent);
    for(let i=0;i<4;i++)panel(c,110+i*12,-37,6,25,2,'#102230');
    c.fillStyle=accent;c.fillRect(39,-42,48,5);c.restore();
  }
  c.restore();
}

const thumbnails = new Map();
export function shopProductThumbnail(id) {
  if (!thumbnails.has(id)) {
    const canvas=document.createElement('canvas');canvas.width=isPremiumProduct(id)?720:360;canvas.height=isPremiumProduct(id)?504:252;
    drawShopProduct(canvas.getContext('2d'),id,0,0,canvas.width,canvas.height);thumbnails.set(id,canvas.toDataURL('image/png'));
  }
  return thumbnails.get(id);
}

export function createMenuBoardCanvas(index) {
  const definitions = [
    { title:'MOTORES', eyebrow:'01 / POTENCIA', subtitle:'ELEGÍ TU PRÓXIMA MARCHA', accent:'#ffd16b', ids:['motor1','motor2','motor3'], footer:'MEJORAS PERMANENTES · INSTALACIÓN POR NIVELES' },
    { title:'RUEDAS', eyebrow:'02 / TERRENO', subtitle:'CADA CIRCUITO, SU AGARRE', accent:'#6be4dd', ids:['jump','water','winter'], footer:'CADENAS 220 N / OBLIGATORIAS EN GLACIAR Y 7 LAGOS' },
    { title:'ARMAMENTO', eyebrow:'03 / EQUIPO', subtitle:'PREPARATE PARA LA CARRERA', accent:'#ff8eb6', ids:['shrapnelMount','bazookaMount','shrapnelAmmo'], footer:`COHETE EXTRA ${shopItem('bazookaAmmo').price} N · REQUIERE MONTURA` },
  ];
  const d=definitions[index],canvas=document.createElement('canvas');canvas.width=1280;canvas.height=800;const c=canvas.getContext('2d');
  c.fillStyle=gradient(c,0,0,1280,800,['#182a37','#09131e','#111b2a']);c.fillRect(0,0,1280,800);
  const glow=c.createRadialGradient(1160,40,0,1160,40,600);glow.addColorStop(0,`${d.accent}24`);glow.addColorStop(1,`${d.accent}00`);c.fillStyle=glow;c.fillRect(0,0,1280,800);
  c.fillStyle=d.accent;c.font='800 21px Arial';c.fillText(d.eyebrow,44,48);c.textAlign='right';c.fillStyle='#b0c6cf';c.font='700 18px Arial';c.fillText('NEONBURGUER / AUTO NEON',1236,48);c.textAlign='left';
  c.fillStyle='#f2f4ec';c.font='900 65px Arial Black, Arial';c.fillText(d.title,40,126);c.fillStyle='#abc0c9';c.font='600 19px Arial';c.fillText(d.subtitle,44,163);
  d.ids.forEach((id,i)=>{
    const item=shopItem(id),px=36+i*410,accent=COLORS[id];
    panel(c,px,198,388,500,20,'#1b2b38','#3c515e');
    panel(c,px+18,216,352,251,12,gradient(c,px,216,px,467,['#233b4c','#111e2a']));
    drawShopProduct(c,id,px+24,223,340,238);
    panel(c,px+25,477,142,30,15,`${accent}1b`);c.fillStyle=accent;c.font='800 14px Arial';c.fillText(LABELS[id][1],px+38,498);
    c.fillStyle='#f2f1e7';c.font='900 27px Arial';c.fillText(LABELS[id][0],px+25,548);
    c.fillStyle=accent;c.font='900 65px Arial';c.fillText(String(item.price),px+23,635);const textWidth=c.measureText(String(item.price)).width;c.font='800 21px Arial';c.fillText('N',px+31+textWidth,634);
    c.fillStyle='#8fa9b6';c.font='600 14px Arial';c.fillText('MONEDAS',px+25,665);
    for(let b=0;b<5;b++){c.fillStyle=b<(item.level||i+3)?accent:'#344c5b';c.fillRect(px+230+b*23,644,17,5);}
  });
  c.fillStyle='#34505c';c.fillRect(44,734,1192,1);c.fillStyle='#c0d0d1';c.font='700 19px Arial';c.fillText(d.footer,44,773);
  return canvas;
}

export function createBrandCanvas(title='NEONBURGUER', subtitle='COMBUSTIBLE PARA TU PRÓXIMA VUELTA') {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const c=canvas.getContext('2d');
  c.fillStyle='#121d25';c.fillRect(0,0,1024,256);c.fillStyle='#f1c667';c.fillRect(46,218,932,2);c.textAlign='center';
  c.font='900 85px Arial Black, Arial';c.fillStyle='#ff78b7';
  if(title==='NEONBURGUER'){
    const first=c.measureText('NEON').width,last=c.measureText('BURGUER').width,start=(1024-first-last)/2;c.textAlign='left';c.fillText('NEON',start,122);c.fillStyle='#ffd169';c.fillText('BURGUER',start+first,122);c.textAlign='center';
  }else c.fillText(title,512,122,935);
  c.fillStyle='#bdedda';c.font='700 24px Arial';c.fillText(subtitle,512,181,930);
  return canvas;
}
