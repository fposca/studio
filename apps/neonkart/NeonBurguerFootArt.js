const TYPES = { footShotgun: 'shotgun', footShells: 'shotgun', footFlamethrower: 'flamethrower', footFuel: 'flamethrower', footRocketLauncher: 'rocketLauncher', footRockets: 'rocketLauncher' };
export function drawFootProduct(c, id, x, y, width, height) {
  const type = TYPES[id]; if (!type) return false;
  const ammo = ['footShells','footFuel','footRockets'].includes(id), accent = type === 'shotgun' ? '#ffd08a' : type === 'flamethrower' ? '#ff915c' : '#aaff8e';
  c.save(); c.translate(x, y); c.scale(width / 360, height / 252);
  const halo = c.createRadialGradient(180, 133, 12, 180, 133, 175); halo.addColorStop(0, accent + '35'); halo.addColorStop(1, accent + '00');
  c.fillStyle = halo; c.fillRect(0,0,360,252);
  const metal = c.createLinearGradient(0,80,0,170); metal.addColorStop(0,'#bbcbd0'); metal.addColorStop(.35,'#4f6574'); metal.addColorStop(.55,'#172737'); metal.addColorStop(1,'#647786');
  const box = (x,y,w,h,color,r=5) => { c.fillStyle=color; c.strokeStyle='#8dabb866'; c.lineWidth=1.3; c.beginPath(); c.roundRect(x,y,w,h,r); c.fill(); c.stroke(); };
  c.fillStyle='#03091380';c.beginPath();c.ellipse(185,212,130,11,0,0,Math.PI*2);c.fill();
  c.fillStyle=accent;c.font='bold 12px Arial';c.fillText(ammo?'RECARGA / A PIE':'ARSENAL / A PIE',20,28);
  c.save();c.translate(0,5);c.rotate(-.08);
  if(ammo) {
    const count=type==='rocketLauncher'?2:type==='shotgun'?5:3;
    for(let i=0;i<count;i++) {
      const px=65+i*(type==='rocketLauncher'?98:type==='shotgun'?40:70);
      box(px,82,type==='shotgun'?28:49,110,type==='shotgun'?'#9b3b32':metal,9);
      box(px,174,type==='shotgun'?28:49,16,type==='shotgun'?'#ceaa60':accent,3);
      if(type==='rocketLauncher') {c.fillStyle=accent;c.beginPath();c.moveTo(px,82);c.lineTo(px+24,42);c.lineTo(px+49,82);c.fill();}
      else box(px+6,71,type==='shotgun'?16:37,13,'#c3b88f',3);
      if(type==='flamethrower'){box(px+8,101,33,50,'#162738',4);c.fillStyle=accent;c.font='bold 22px Arial';c.fillText('F',px+17,133);}
    }
  } else {
    if(type==='rocketLauncher'){box(100,104,132,49,metal,10);box(115,148,26,51,'#1b2935',7);}
    if(type==='shotgun') {
      const steel=c.createLinearGradient(0,100,0,155);steel.addColorStop(0,'#acb4b2');steel.addColorStop(.18,'#56615f');steel.addColorStop(.53,'#252d2c');steel.addColorStop(1,'#59635f');
      // Same slim blued receiver, contoured stock and red shells as the in-game NB-12.
      box(192,111,144,8,steel,3);box(191,127,123,7,steel,3);
      c.fillStyle='#252b28';c.strokeStyle='#65716a';c.lineWidth=1.2;
      c.beginPath();c.moveTo(126,123);c.bezierCurveTo(95,123,71,125,30,129);c.lineTo(25,170);c.bezierCurveTo(65,173,85,145,117,143);c.closePath();c.fill();c.stroke();
      box(20,127,10,45,'#101513',4);box(41,131,49,7,'#343d36',3);
      box(116,112,88,34,steel,5);
      c.fillStyle='#232d27';c.beginPath();c.moveTo(124,142);c.lineTo(139,142);c.lineTo(128,182);c.lineTo(113,176);c.closePath();c.fill();c.stroke();
      c.strokeStyle='#131b17';c.lineWidth=4;c.beginPath();c.moveTo(144,145);c.bezierCurveTo(171,171,143,175,131,158);c.stroke();
      box(218,126,65,20,'#26332b',6);
      for(let i=0;i<10;i++)box(224+i*5.5,130,2,12,'#101d15',.6);
      box(133,107,66,4,'#1b2521',1);
      for(let i=0;i<5;i++){box(146+i*10,125,7,25,'#993e30',2);box(146+i*10,125,7,5,'#c9af74',1);}
      box(321,105,4,7,'#77837b',1);box(322,103,2,3,'#e2854e',.5);
      c.fillStyle='#a3afa5';c.font='bold 5px monospace';c.fillText('NB / 12',120,121);
    } else if(type==='flamethrower') {
      const enamel=c.createLinearGradient(62,0,112,0);enamel.addColorStop(0,'#3b3027');enamel.addColorStop(.35,'#ab8056');enamel.addColorStop(.72,'#785538');enamel.addColorStop(1,'#433b2b');
      const olive=c.createLinearGradient(105,0,147,0);olive.addColorStop(0,'#2e382c');olive.addColorStop(.4,'#859071');olive.addColorStop(1,'#3c4937');
      box(147,116,84,28,metal,5);box(163,139,19,43,'#202d25',5);
      box(211,116,119,12,metal,4);box(248,110,66,25,'#636b61',6);
      for(let i=0;i<7;i++)box(254+i*8,114,3,17,'#111b18',1);
      box(314,111,18,24,'#3d3a31',4);box(324,113,6,20,'#181e19',2);
      box(219,138,20,28,'#283429',5);box(226,137,99,3,'#a58b55',1);
      for(const [px,w,finish] of [[67,42,enamel],[112,35,olive]]) {
        box(px,91,w,98,finish,15);box(px+5,83,w-10,9,'#9e895e',3);
        box(px+12,77,w-24,6,'#884434',2);
        for(const py of [107,167])box(px,py,w,6,'#1b2821',2);
        box(px+7,122,w-14,33,'#b9ad88',2);
        c.fillStyle='#3a392b';c.textAlign='center';c.font='bold 5px Arial';c.fillText('NB-06',px+w/2,132);c.font='bold 6px Arial';c.fillText('FUEL',px+w/2,143);c.textAlign='start';
      }
      c.strokeStyle='#101b16';c.lineWidth=7;c.beginPath();c.moveTo(85,187);c.bezierCurveTo(118,221,165,210,217,155);c.stroke();
      c.strokeStyle='#4a5548';c.lineWidth=2;c.setLineDash([2,4]);c.stroke();c.setLineDash([]);
      c.strokeStyle='#777d6c';c.lineWidth=3;c.beginPath();c.moveTo(181,143);c.bezierCurveTo(207,163,190,177,174,161);c.stroke();
      c.fillStyle='#262f29';c.beginPath();c.arc(174,107,17,0,Math.PI*2);c.fill();c.strokeStyle='#bba579';c.lineWidth=2;c.stroke();
      c.fillStyle='#d4ceb0';c.beginPath();c.arc(174,107,12,0,Math.PI*2);c.fill();
      for(let i=0;i<9;i++){const a=i*Math.PI/6+Math.PI*.8;c.strokeStyle='#505b48';c.lineWidth=1;c.beginPath();c.moveTo(174+Math.cos(a)*8,107+Math.sin(a)*8);c.lineTo(174+Math.cos(a)*11,107+Math.sin(a)*11);c.stroke();}
      c.strokeStyle='#a14835';c.beginPath();c.moveTo(174,107);c.lineTo(180,100);c.stroke();
      c.fillStyle='#85c7ef';c.beginPath();c.moveTo(326,138);c.quadraticCurveTo(344,133,345,136);c.quadraticCurveTo(338,142,326,140);c.fill();
    } else {
      box(38,91,279,66,metal,20);box(50,99,242,50,'#587049',12);
      for(const px of [47,121,275])box(px,86,19,77,'#182c36',7);
      box(294,87,29,74,metal,9);box(309,97,12,54,'#091620',6);
      box(135,72,65,16,'#172b3b',5);box(148,65,42,9,accent,3);
      for(let i=0;i<5;i++)box(185+i*13,112,6,24,accent,2);
    }
  }
  c.restore();c.fillStyle=accent;c.font='bold 11px Arial';c.fillText(ammo?'MUNICIÓN PERSISTENTE':'Q ELEGIR    /    F DISPARAR',20,238);c.restore();return true;
}
