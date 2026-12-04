const PREMIUM = new Set(['waterMount','harpoonMount','waterAmmo','harpoonAmmo','neonSpoiler','holoCrown','sprintBoots','jumpModule']);
export const isPremiumProduct = id => PREMIUM.has(id);
const palettes = { neonSpoiler:'#5affde', holoCrown:'#ffd777', sprintBoots:'#dca3ff', jumpModule:'#b0ff9a', waterMount:'#55e9ff', waterAmmo:'#55e9ff', harpoonMount:'#93e4ff', harpoonAmmo:'#93e4ff' };
const gradient = (c,x,y,w,h,colors) => { const g=c.createLinearGradient(x,y,x+w,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g; };
function panel(c,x,y,w,h,r,fill,stroke) { c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();} }
function poly(c,points,fill,stroke) { c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();} }
function ellipse(c,x,y,rx,ry,fill,stroke) { c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=1.7;c.stroke();} }
function line(c,points,color,width=2,glow=0) { c.save();c.strokeStyle=color;c.lineWidth=width;c.shadowColor=color;c.shadowBlur=glow;c.lineJoin='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.restore(); }
function bolt(c,x,y,r=3) { ellipse(c,x,y,r,r,'#b4d4dd','#233846');line(c,[[x-r*.5,y],[x+r*.5,y]],'#284252',1); }
function carbon(c,points) {
 poly(c,points,gradient(c,40,80,400,180,['#384c59','#101d29','#243946']),'#89a1ac');
 c.save();c.clip();c.globalAlpha=.28;
 for(let y=60;y<340;y+=7) for(let x=40;x<560;x+=14) {
   c.fillStyle=((Math.floor(y/7)+Math.floor(x/14))%2)?'#77929e':'#07111d';c.fillRect(x,y,11,3);
 }c.restore();
}
function chamber(c,x,y,w,h,accent) {
 panel(c,x,y,w,h,h/3,gradient(c,x,y,0,h,['#afcbd5','#314c60','#152a3b','#627e8b']),'#93aab7');
 for(const px of [x+10,x+w-24])panel(c,px,y-5,14,h+10,4,'#122738','#7796a3');
 line(c,[[x+31,y+5],[x+w-32,y+5]],'#d1eaf0',2);
}
function spear(c,x,y,length,accent) {
 chamber(c,x,y-5,length-38,10,accent);
 poly(c,[[x+length-65,y-17],[x+length,y],[x+length-65,y+17],[x+length-53,y]],gradient(c,x,y-18,0,35,['#f5ffff','#82a7b6','#ecffff']),'#b6dbe6');
 for(const sign of [-1,1])poly(c,[[x+length-67,y],[x+length-90,y+sign*21],[x+length-81,y+sign*4]],'#a5c6cf','#efffff');
 for(let i=0;i<3;i++)panel(c,x+16+i*13,y-7,6,14,1,accent);
 poly(c,[[x+8,y],[x-10,y-18],[x+30,y-9],[x+47,y]],'#1b526c',accent);
 poly(c,[[x+8,y],[x-10,y+18],[x+30,y+9],[x+47,y]],'#234859',accent);
}
function weapon(c,harpoon,accent) {
 c.save();c.translate(20,20);c.rotate(-.12);
 poly(c,[[73,164],[222,130],[365,160],[220,204]],'#536e80','#93b3c2');
 panel(c,80,164,224,71,12,gradient(c,80,164,0,71,['#344d60','#0a1929']),'#66889a');
 for(let i=0;i<7;i++)panel(c,101+i*13,178,6,31,2,'#081421','#49677a');
 poly(c,[[137,235],[184,235],[169,310],[131,310],[119,298]],'#15283a','#698491');
 for(let i=0;i<5;i++)line(c,[[136,252+i*10],[172-i*1.6,252+i*10]],'#567384',3);
 line(c,[[191,235],[224,236],[218,273],[176,273]],'#6c8998',7);
 panel(c,202,125,79,18,5,'#142c40','#7b9cab');
 panel(c,221,115,38,10,3,accent);line(c,[[88,169],[190,169]],accent,3,9);
 if(harpoon) {
   poly(c,[[274,166],[492,150],[513,164],[286,185]],'#547789','#b3d4df');
   panel(c,286,183,224,18,4,'#152f44','#668c9e');
   line(c,[[300,190],[500,190]],accent,3,8);
   spear(c,267,158,274,accent);
   ellipse(c,273,238,36,35,'#152a3b','#a4c2ce');ellipse(c,273,238,27,26,'#617c88','#a9d6df');
   for(let i=0;i<5;i++)ellipse(c,273,238,11+i*3,10+i*3,null,'#263f51');
   ellipse(c,273,238,7,7,accent);line(c,[[292,217],[360,190],[444,164]],'#b8ccd3',1.7);
   for(const p of [[94,225],[190,224],[295,174],[474,158]])bolt(c,...p);
 } else {
   chamber(c,273,153,181,81,accent);
   panel(c,302,165,112,53,19,gradient(c,302,165,0,53,['#0c6c83','#42e5e1','#153958']),'#96ffff');
   for(let i=0;i<8;i++)line(c,[[311+i*12,173],[311+i*12,206]],'#b1ffff',2,4);
   for(const px of [292,411])panel(c,px,151,11,85,3,'#183449','#93b6c8');
   for(const py of [158,219])panel(c,287,py,146,8,3,'#829eac');
   chamber(c,437,147,52,95,accent);
   ellipse(c,491,194,31,49,'#688a9c','#daeff1');ellipse(c,494,194,25,40,'#0c2133','#395c74');
   ellipse(c,497,194,18,31,'#163850',accent);ellipse(c,499,194,10,20,'#071b2f',accent);
   chamber(c,228,245,134,32,accent);panel(c,258,248,58,23,6,accent);
   for(const p of [[94,225],[265,173],[441,155],[441,232]])bolt(c,...p);
 }
 c.restore();
}
function spoiler(c,accent) {
 for(const x of [188,372]){
   poly(c,[[x,242],[x+20,236],[x+12,318],[x-8,326]],gradient(c,x,235,25,90,['#bfd3dc','#294455','#9cb6c0']),'#adc6d0');
   poly(c,[[x-27,323],[x+13,310],[x+47,327],[x+5,342]],'#263e4e','#8fb2c1');
   bolt(c,x-7,324);bolt(c,x+20,326);
   line(c,[[x+6,255],[x,307]],accent,3,5);
 }
 carbon(c,[[74,202],[387,120],[525,173],[199,262]]);
 poly(c,[[199,262],[525,173],[523,194],[199,283]],gradient(c,190,240,0,43,['#304b59','#10202f']),'#708c9a');
 line(c,[[207,264],[516,181]],'#e6fffa',2);
 for(let i=0;i<29;i++){const t=i/29;line(c,[[209+t*302,273-t*82],[215+t*302,271-t*82]],accent,5,7);}
 for(const points of [[[69,165],[112,176],[204,242],[201,296],[157,289],[74,229]],[[481,134],[523,146],[547,188],[542,231],[503,219],[479,177]]]){
   carbon(c,points);line(c,[points[0],points[1],points[2]],'#c2d7df',2);
 }
 for(const p of [[89,214],[182,275],[514,184],[531,210]])bolt(c,...p,4);
 line(c,[[82,229],[155,280]],accent,3,7);line(c,[[513,211],[535,216]],accent,3,7);
}
function crown(c,accent) {
 ellipse(c,300,323,143,31,null,'#345869');ellipse(c,300,323,120,25,null,'#6feae0');
 for(let i=0;i<24;i++){const a=i*Math.PI/12;line(c,[[300+Math.cos(a)*134,323+Math.sin(a)*29],[300+Math.cos(a)*145,323+Math.sin(a)*32]],accent,2);}
 const triangle=(x,y,w,h,front)=>{
   const points=[[x-w,y],[x,y-h],[x+w,y]];
   poly(c,points,gradient(c,x,y-h,0,h,[front?'#297f8a99':'#18495855','#43bac52a']),front?'#ffe6a3':'#7c7865');
   c.save();c.clip();for(let sy=y-h;sy<y;sy+=5)line(c,[[x-w,sy],[x+w,sy]],'#8af7f035',1);c.restore();
   line(c,points,front?accent:'#8d8b77',front?5:3,front?6:0);
   poly(c,[[x,y-h-12],[x+9,y-h],[x,y-h+12],[x-9,y-h]],'#acffef','#e1fff7');
 };
 for(const [x,y,w,h] of [[195,218,37,115],[269,202,40,134],[352,205,40,127],[416,223,34,104]])triangle(x,y,w,h,false);
 ellipse(c,300,255,132,42,gradient(c,170,219,0,75,['#65736b','#e7b958','#795b2d']),accent);
 ellipse(c,300,239,123,30,'#102c3a','#be9d60');
 for(const [x,y,w,h] of [[199,266,41,134],[297,290,58,177],[404,269,43,137]])triangle(x,y,w,h,true);
 c.beginPath();c.ellipse(300,267,133,38,0,0,Math.PI);c.strokeStyle=accent;c.lineWidth=12;c.stroke();
 c.beginPath();c.ellipse(300,280,128,29,0,0,Math.PI);c.strokeStyle='#a2fff1';c.lineWidth=3;c.stroke();
 for(const [x,y] of [[211,288],[253,300],[300,306],[350,300],[391,287]])poly(c,[[x,y-8],[x+7,y],[x,y+8],[x-7,y]],'#a7fff0','#edffff');
}
function ammo(c,harpoon,accent) {
 if(harpoon){
   poly(c,[[92,191],[400,148],[507,240],[193,296]],'#203749','#526f81');
   for(const [x,y] of [[116,201],[158,256]]){c.save();c.translate(x,y);c.rotate(-.14);spear(c,0,0,353,accent);c.restore();}
   for(const x of [155,378])poly(c,[[x,180],[x+19,176],[x+63,266],[x+43,272]],'#203646','#91adbc');
 }else{
   poly(c,[[125,288],[393,266],[487,301],[210,335]],'#192f40','#698999');
   for(let i=0;i<3;i++){
     const x=177+i*104,y=150-i*9;
     panel(c,x-33,y,65,144,21,gradient(c,x-33,y,65,0,['#42687c','#9ce2e8','#0d586b','#233e54']),'#a0d8df');
     panel(c,x-22,y+30,43,75,14,gradient(c,x-22,y+30,43,0,['#177e91','#7bfff4','#24a1bd']),'#8ff7f2');
     for(const py of [y+7,y+115])panel(c,x-37,py,73,18,5,'#152f44','#92b4c2');
     for(let j=0;j<4;j++)ellipse(c,x+8-j*4,y+43+j*16,3,3,null,'#d7ffff');
     panel(c,x-23,y-12,46,18,4,'#5c7c8d','#bedfe6');
     line(c,[[x-24,y+27],[x-24,y+104]],accent,3,6);
   }
 }
}
function boots(c,accent) {
 for(const [x,y,scale] of [[270,113,.83],[125,127,1]]){
   c.save();c.translate(x,y);c.scale(scale,scale);
   poly(c,[[6,0],[103,-24],[129,15],[119,136],[191,164],[184,206],[72,227],[-5,188]],gradient(c,0,0,160,210,['#53677d','#16283e','#101d31']),'#8299af');
   poly(c,[[0,183],[76,214],[190,190],[184,219],[70,243],[-7,205]],'#111c2b','#677f93');
   for(let i=0;i<9;i++)line(c,[[78+i*12,222-i*2.7],[79+i*12,234-i*2.7]],'#54677b',4);
   for(const sy of [27,66,105]){poly(c,[[5,sy],[112,sy-22],[113,sy-4],[7,sy+18]],'#293c55','#788ba2');panel(c,62,sy-8,24,17,3,'#899cae','#b9c9d6');}
   poly(c,[[18,129],[91,113],[115,143],[90,170],[20,183]],'#30465d','#96adc1');
   ellipse(c,39,151,16,23,'#0c1b30',accent);ellipse(c,39,151,8,13,accent);
   line(c,[[1,190],[71,223],[180,202]],accent,5,9);
   bolt(c,24,124);bolt(c,87,116);c.restore();
 }
}
function jumpModule(c,accent) {
 poly(c,[[206,102],[345,83],[411,138],[406,280],[273,312],[202,261]],gradient(c,210,100,170,180,['#577083','#0e2237']),'#8babb7');
 for(const x of [190,407]){chamber(c,x,153,33,123,accent);for(const y of [170,231])panel(c,x-5,y,43,12,3,'#a6b9bf');}
 ellipse(c,306,203,77,86,'#0a2130','#9bd0cf');ellipse(c,306,203,64,73,'#21464c',accent);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;line(c,[[306+Math.cos(a)*52,203+Math.sin(a)*60],[306+Math.cos(a)*64,203+Math.sin(a)*73]],'#add6d3',6);}
 ellipse(c,306,203,46,54,gradient(c,262,150,89,108,['#071f2b','#386d56','#87df8c']),accent);
 poly(c,[[311,157],[281,208],[301,208],[292,249],[332,190],[311,190]],'#d0ffbc');
 for(const p of [[225,128],[374,144],[228,261],[374,270]])bolt(c,...p,5);
 line(c,[[211,115],[340,96],[390,137]],accent,4,9);
}
export function drawPremiumProduct(c,id,x,y,width,height) {
 if(!PREMIUM.has(id))return false;
 const accent=palettes[id];c.save();c.translate(x,y);c.scale(width/600,height/420);
 const bg=c.createRadialGradient(310,210,20,310,210,260);bg.addColorStop(0,accent+'20');bg.addColorStop(1,'#08132200');c.fillStyle=bg;c.fillRect(0,0,600,420);
 c.save();c.globalAlpha=.18;
 for(let i=0;i<10;i++)line(c,[[70+i*51,349],[116+i*42,301]],'#6791a4',1);
 for(const y of [308,321,335,350])line(c,[[70,y],[536,y]],'#6791a4',1);
 c.restore();
 ellipse(c,300,338,166,17,'#020a1688');
 c.fillStyle=accent;c.font='600 13px Arial';c.fillText(id.includes('Mount')?'ABISMO / ARMAMENTO':id.includes('Ammo')?'ABISMO / RECARGAS':id==='neonSpoiler'?'AERO / CARBON':id==='holoCrown'?'HOLO / SIGNATURE':'NEON / EXPLORADOR',30,35);
 line(c,[[30,48],[66,48]],accent,2);
 if(id==='waterMount'||id==='harpoonMount')weapon(c,id==='harpoonMount',accent);
 else if(id==='waterAmmo'||id==='harpoonAmmo')ammo(c,id==='harpoonAmmo',accent);
 else if(id==='neonSpoiler')spoiler(c,accent);
 else if(id==='holoCrown')crown(c,accent);
 else if(id==='sprintBoots')boots(c,accent);
 else jumpModule(c,accent);
 c.restore();return true;
}
