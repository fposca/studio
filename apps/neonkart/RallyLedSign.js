// Shared start/finish display artwork. Glyphs are drawn as individual LED diodes.
const GLYPHS = {
  A:['01110','10001','10001','11111','10001','10001','10001'],
  B:['11110','10001','10001','11110','10001','10001','11110'],
  C:['01111','10000','10000','10000','10000','10000','01111'],
  D:['11110','10001','10001','10001','10001','10001','11110'],
  E:['11111','10000','10000','11110','10000','10000','11111'],
  F:['11111','10000','10000','11110','10000','10000','10000'],
  G:['01111','10000','10000','10111','10001','10001','01111'],
  H:['10001','10001','10001','11111','10001','10001','10001'],
  I:['11111','00100','00100','00100','00100','00100','11111'],
  J:['00111','00010','00010','00010','10010','10010','01100'],
  K:['10001','10010','10100','11000','10100','10010','10001'],
  L:['10000','10000','10000','10000','10000','10000','11111'],
  M:['10001','11011','10101','10101','10001','10001','10001'],
  N:['10001','11001','10101','10011','10001','10001','10001'],
  O:['01110','10001','10001','10001','10001','10001','01110'],
  P:['11110','10001','10001','11110','10000','10000','10000'],
  Q:['01110','10001','10001','10001','10101','10010','01101'],
  R:['11110','10001','10001','11110','10100','10010','10001'],
  S:['01111','10000','10000','01110','00001','00001','11110'],
  T:['11111','00100','00100','00100','00100','00100','00100'],
  U:['10001','10001','10001','10001','10001','10001','01110'],
  V:['10001','10001','10001','10001','10001','01010','00100'],
  W:['10001','10001','10001','10101','10101','10101','01010'],
  X:['10001','10001','01010','00100','01010','10001','10001'],
  Y:['10001','10001','01010','00100','00100','00100','00100'],
  Z:['11111','00001','00010','00100','01000','10000','11111'],
  0:['01110','10011','10101','10101','11001','10001','01110'],
  1:['00100','01100','00100','00100','00100','00100','01110'],
  2:['01110','10001','00001','00010','00100','01000','11111'],
  3:['11110','00001','00001','01110','00001','00001','11110'],
  4:['00010','00110','01010','10010','11111','00010','00010'],
  5:['11111','10000','10000','11110','00001','00001','11110'],
  6:['01111','10000','10000','11110','10001','10001','01110'],
  7:['11111','00001','00010','00100','01000','01000','01000'],
  8:['01110','10001','10001','01110','10001','10001','01110'],
  9:['01110','10001','10001','01111','00001','00001','11110'],
  '/':['00001','00001','00010','00100','01000','10000','10000'],
  '-':['00000','00000','00000','11111','00000','00000','00000'],
  ' ':['00000','00000','00000','00000','00000','00000','00000'],
};
function ledText(c,value,cx,cy,maxWidth,maxHeight,color) {
  const text=String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
  const step=Math.min(maxHeight/7,maxWidth/Math.max(1,text.length*6-1));
  const left=cx-(text.length*6-1)*step/2,top=cy-3*step;
  c.save();c.fillStyle=color;c.shadowColor=color;c.shadowBlur=step*.7;
  for(let i=0;i<text.length;i++){
    const glyph=GLYPHS[text[i]] || GLYPHS[' '];
    for(let row=0;row<7;row++)for(let col=0;col<5;col++)if(glyph[row][col]==='1'){
      c.beginPath();c.arc(left+(i*6+col)*step,top+row*step,Math.max(1,step*.34),0,Math.PI*2);c.fill();
    }
  }
  c.restore();
}
export function paintRallyLedSign(c,w,h,{title,number,subtitle='',accent='#94f5ed',series='GRAND PRIX'}={}) {
  const scale=h/256;
  const bg=c.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,'#27343c');bg.addColorStop(.12,'#0d1820');bg.addColorStop(.82,'#071018');bg.addColorStop(1,'#27343c');
  c.fillStyle=bg;c.fillRect(0,0,w,h);
  c.fillStyle='#02080e';c.fillRect(12*scale,19*scale,w-24*scale,h-38*scale);
  c.fillStyle='#183039';
  for(let y=37*scale;y<h-24*scale;y+=13*scale)for(let x=27*scale;x<w-27*scale;x+=13*scale){
    c.beginPath();c.arc(x,y,1.35*scale,0,Math.PI*2);c.fill();
  }
  c.strokeStyle='#71868b';c.lineWidth=4*scale;c.strokeRect(5*scale,5*scale,w-10*scale,h-10*scale);
  c.strokeStyle=accent;c.lineWidth=3*scale;c.strokeRect(17*scale,17*scale,w-34*scale,h-34*scale);
  c.fillStyle=accent;c.fillRect(23*scale,22*scale,w-46*scale,5*scale);
  c.fillStyle='#21333c';c.fillRect(205*scale,30*scale,3*scale,h-60*scale);
  const numberX=Math.min(w*.115,138*scale);
  ledText(c,number,numberX,h*.51,190*scale,119*scale,'#ffca71');
  c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#b6ccd0';c.font='700 '+Math.max(9,19*scale)+'px monospace';c.fillText('CIRCUITO',numberX,h*.83);
  const titleCenter=w*.53,titleWidth=w*.67;
  c.fillStyle=accent;c.font='700 '+Math.max(11,28*scale)+'px monospace';
  c.fillText('NEONKART  //  '+series,titleCenter,h*.17,w*.63);
  ledText(c,title,titleCenter,h*.53,titleWidth,h*.5,accent);
  c.fillStyle='#e0d9b9';c.font='700 '+Math.max(11,28*scale)+'px monospace';
  c.fillText(subtitle || 'SALIDA  /  META',titleCenter,h*.84,w*.63);
  const flagX=w-125*scale,flagY=87*scale,size=17*scale;
  for(let row=0;row<4;row++)for(let col=0;col<6;col++){
    c.fillStyle=(row+col)%2?'#253846':'#d6e9e4';
    c.fillRect(flagX+col*size,flagY+row*size,size-1*scale,size-1*scale);
  }
  c.fillStyle=accent;c.fillRect(w-151*scale,h-35*scale,133*scale,4*scale);
  for(const x of [32*scale,w-32*scale])for(const y of [37*scale,h-35*scale]){
    c.fillStyle='#aab7b0';c.beginPath();c.arc(x,y,4*scale,0,Math.PI*2);c.fill();
    c.fillStyle='#23313a';c.fillRect(x-2*scale,y-.6*scale,4*scale,1.2*scale);
  }
  c.fillStyle='#0000002e';for(let y=0;y<h;y+=4*scale)c.fillRect(0,y,w,1*scale);
}
