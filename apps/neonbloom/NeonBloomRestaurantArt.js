// Restaurant-only artwork. The shared NeonKart interior keeps its garage menus.
// Reuse the existing food photography: no additional image download or geometry.
const MENU = [
  {title:'HAMBURGUESAS',accent:'#ffcc77',image:'burger',tag:'A LA PLANCHA / HECHAS AL MOMENTO',items:[
    ['DOBLE NEON','Doble carne, cheddar y salsa de la casa'],
    ['LA CL\u00c1SICA','Carne, queso, lechuga y tomate'],
    ['INFERNO','Jalape\u00f1os, cheddar y salsa picante'],
  ],footer:'PAN BRIOCHE / CARNE A LA PLANCHA'},
  {title:'COMBOS',accent:'#ff6eae',image:'burger',tag:'EL COMBO DE MEDIANOCHE',items:[
    ['DOBLE + PAPAS','Nuestra favorita, con bebida bien fr\u00eda'],
    ['CAJA PARA DOS','Dos hamburguesas + papas para compartir'],
    ['EXTRA CHEDDAR','Papas doradas, queso y cebolla crocante'],
  ],footer:'SUM\u00c1 PAPAS / COMPART\u00cd LA NOCHE'},
  {title:'BEBIDAS',accent:'#75e8db',image:'drink',tag:'RECARG\u00c1 TU NOCHE',items:[
    ['NEON ENERGY','Bien fr\u00eda. Hasta la \u00faltima ronda.'],
    ['CAF\u00c9 DE LA CASA','Espresso o con leche, reci\u00e9n hecho'],
    ['MALTEADA NEON','Vainilla, chocolate o frutilla'],
  ],footer:'CAF\u00c9 / MALTEADAS / BEBIDAS FR\u00cdAS'},
];

function label(c,text,x,y,size,color,weight=800){
  c.fillStyle=color;c.font=`${weight} ${size}px Arial, sans-serif`;c.fillText(text,x,y);
}
function base(c,w,h,accent){
  const gradient=c.createLinearGradient(0,0,w,h);
  gradient.addColorStop(0,'#183638');gradient.addColorStop(.6,'#0a1c22');gradient.addColorStop(1,'#070f17');
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  let seed=1439;
  for(let i=0;i<w*h/65;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%w;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=seed%h;
    c.fillStyle=i%2?'#d7dfc309':'#00000018';c.fillRect(x,y,1,1);
  }
  c.strokeStyle='#8d9e8c66';c.lineWidth=1;c.strokeRect(12,12,w-24,h-24);
  c.fillStyle=accent;c.fillRect(30,28,70,4);
  for(const x of [22,w-22])for(const y of [22,h-22]){
    c.fillStyle='#c0b692';c.beginPath();c.arc(x,y,2,0,Math.PI*2);c.fill();
  }
}
function foodPhoto(c,img,kind){
  if(!img)return;
  // The right half of these established advertisements contains the product.
  const sx=kind==='drink'?.54:.48,sw=kind==='drink'?.45:.51;
  c.save();c.beginPath();c.roundRect(548,158,438,393,8);c.clip();
  c.drawImage(img,img.width*sx,img.height*.025,img.width*sw,img.height*.94,548,158,438,393);
  const shade=c.createLinearGradient(548,0,684,0);shade.addColorStop(0,'#0f252a');shade.addColorStop(1,'#0f252a00');
  c.fillStyle=shade;c.fillRect(548,158,438,393);c.restore();
}

export function createBloomRestaurantArtwork(){
  const canvases=new Set(),draws=[],images={};
  const make=(width,height,paint)=>{
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const draw=()=>{const c=canvas.getContext('2d');c.clearRect(0,0,width,height);paint(c,width,height);};
    canvases.add(canvas);draws.push(draw);draw();return canvas;
  };
  const ready=Promise.all([
    ['burger',new URL('./assets/posters/burger-v1.webp',import.meta.url).href],
    ['drink',new URL('./assets/posters/recharge-v1.webp',import.meta.url).href],
  ].map(([key,url])=>new Promise(resolve=>{
    const img=new Image();img.onload=()=>{images[key]=img;resolve();};img.onerror=()=>resolve();img.src=url;
  }))).then(()=>draws.forEach(draw=>draw()));
  return {
    canvases,ready,
    menuBoard(index){
      const menu=MENU[index];
      return make(1024,640,(c,w,h)=>{
        base(c,w,h,menu.accent);
        label(c,'NEONBURGUER / MEN\u00da DE LA CASA',46,65,17,menu.accent);
        c.textAlign='right';label(c,`0${index+1} / COCINA ABIERTA`,978,65,15,'#a4bab6');c.textAlign='left';
        label(c,menu.title,44,132,62,'#fff1d7',900);
        c.fillStyle=menu.accent;c.fillRect(46,151,440,3);
        foodPhoto(c,images[menu.image],menu.image);
        menu.items.forEach(([name,note],i)=>{
          const y=224+i*115;
          label(c,`0${i+1}`,46,y,16,menu.accent);
          label(c,name,82,y,30,'#fff4df',900);
          label(c,note,82,y+31,17,'#adc3c0',500);
          c.fillStyle='#9bb2a42b';c.fillRect(82,y+53,408,1);
        });
        c.fillStyle='#09171edc';c.fillRect(548,506,438,45);
        c.textAlign='center';label(c,menu.tag,767,535,15,menu.accent);c.textAlign='left';
        c.fillStyle=menu.accent;c.fillRect(44,577,936,2);
        label(c,menu.footer,46,609,18,'#e8dec7');
        c.textAlign='right';label(c,'NB / 24H',977,609,17,menu.accent);c.textAlign='left';
      });
    },
    counterGuide(side){
      return make(1024,160,(c,w,h)=>{
        base(c,w,h,side<0?'#ffcc77':'#75e8db');
        label(c,side<0?'01 / COCINA':'02 / MOSTRADOR',48,66,22,'#81d8cb');
        label(c,side<0?'HECHO AL MOMENTO':'RETIR\u00c1 TU PEDIDO',48,123,42,'#fff1d7',900);
        c.textAlign='right';label(c,side<0?'\u2192':'\u2190',972,119,67,'#ffcc77');c.textAlign='left';
      });
    },
    ticker(){
      return make(2048,64,(c,w,h)=>{
        c.fillStyle='#0b1a20';c.fillRect(0,0,w,h);
        ['HAMBURGUESAS A LA PLANCHA','PAPAS + CHEDDAR','CAF\u00c9 + MALTEADAS','PEDIDOS EN CAJA \u2192'].forEach((text,i)=>{
          const x=i*512;c.fillStyle=i%2?'#ff77ae':'#7ae4d5';c.fillRect(x+18,20,4,25);
          label(c,text,x+36,42,23,'#f8e9c7');
        });
      });
    },
    checkout(){
      return make(768,400,(c,w,h)=>{
        base(c,w,h,'#75e8db');
        c.textAlign='center';label(c,'NEONBURGUER',384,100,37,'#75e8db');
        label(c,'CAJA',384,240,104,'#fff1d7',900);
        label(c,'PEDIDOS Y RETIROS',384,316,32,'#ffcc77');c.textAlign='left';
      });
    },
  };
}
