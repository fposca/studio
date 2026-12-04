import React, { useId } from 'react';

// Lightweight vector artwork: one shared material library and a distinct sculpture
// per reward. No WebGL contexts or image downloads are needed by the inventory.
export const COLLECTIBLE_DESIGN = Object.freeze({
  casaRosada: { color: '#ffa8c1', dark: '#76425b', place: 'Casa Rosada', material: 'Esmalte rosa / plata / luz azul', detail: 'Una escarapela de la primera carrera, con cintas esmaltadas y una estrella luminosa sobre la plaza.' },
  city: { color: '#f78ec8', dark: '#72334e', place: '9 de Julio', material: 'Peluche / fibra luminosa', detail: 'Costuras a mano, visor de neón y un corazón eléctrico. El compañero de todas las carreras.' },
  cemetery: { color: '#bca8ff', dark: '#49406f', place: 'Cementerio', material: 'Piedra lunar / plata', detail: 'Un creciente de piedra violeta con cráteres tallados y pequeñas estrellas suspendidas.' },
  glacier: { color: '#8deaff', dark: '#176c9a', place: 'Glaciar Argentino', material: 'Cristal / hielo azul', detail: 'Facetas transparentes que guardan un destello azul en el centro del glaciar.' },
  iguazu: { color: '#8af0b1', dark: '#1a6655', place: 'Cataratas del Iguazú', material: 'Jade / oro cepillado', detail: 'Nervaduras de oro sobre jade esmeralda. Una gota conserva el reflejo de las cataratas.' },
  caminito: { color: '#ff8da8', dark: '#7a234c', place: 'Caminito', material: 'Laca / cromo / cuerdas de acero', detail: 'Una guitarra de colección con cuerpo laqueado, seis cuerdas y herrajes de metal.' },
  floralis: { color: '#a3e7ed', dark: '#34647d', place: 'Floralis', material: 'Titanio / cromo pulido', detail: 'Pétalos curvos de metal reflectante sobre un núcleo dorado. Una flor que nunca se marchita.' },
  sevenLakes: { color: '#b1d9ff', dark: '#375996', place: 'Siete Lagos', material: 'Zafiro / plata glaciar', detail: 'Una estrella de zafiro con aristas de plata y un pequeño paisaje andino en su interior.' },
  puertoMadero: { color: '#73eadb', dark: '#1b666e', place: 'Puerto Madero', material: 'Acero naval / esmalte neón', detail: 'Acero pulido, cuerda trenzada y señales de luz turquesa. Un recuerdo de los diques.' },
  puertoMadryn: { color: '#6dd9f4', dark: '#145778', place: 'Puerto Madryn', material: 'Vidrio oceánico / plata', detail: 'Una aleta de vidrio azul que captura las corrientes del mar patagónico.' },
  marDelPlata: { color: '#ffc6ab', dark: '#8b515d', place: 'Mar del Plata', material: 'Nácar / perla / oro rosa', detail: 'Relieves de nácar, bordes de oro rosa y una perla que brilla como la luna sobre el mar.' },
  valleDeLaLuna: { color: '#ffad75', dark: '#853f37', place: 'Valle de la Luna', material: 'Roca volcánica / núcleo incandescente', detail: 'Un fragmento irregular de otro mundo. Sus grietas todavía dejan escapar un resplandor naranja.' },
  space: { color: '#ba9cff', dark: '#533c8d', place: 'Estación Espacial', material: 'Cristal cósmico / anillos de titanio', detail: 'Una pequeña galaxia contenida en cristal, rodeada por órbitas metálicas y polvo de estrellas.' },
  infernal: { color: '#ff8966', dark: '#782c39', place: 'Infierno', material: 'Obsidiana / lava viva', detail: 'Una corteza de obsidiana protege un corazón de magma. El fuego sigue latiendo en sus grietas.' },
  fbiCar: { color: '#9bcaff', dark: '#344d85', place: 'Intercepción del FBI', material: 'Plata / esmalte azul', detail: 'Una placa grabada, con estrella central y corona de laurel. Trofeo de una persecución superada.' },
  armyTank: { color: '#e8d499', dark: '#746647', place: 'Ofensiva del ejército', material: 'Acero pavonado / latón', detail: 'Una condecoración de cinco puntas, aristas biseladas y cinta militar. La última línea de defensa.' },
});

function starPoints(cx, cy, outer, inner, count = 5) {
  return Array.from({ length: count * 2 }, (_, i) => {
    const angle = i * Math.PI / count - Math.PI / 2, r = i % 2 ? inner : outer;
    return `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`;
  }).join(' ');
}

function ObjectShape({ id, fill, accent }) {
  const metal = fill('metal'), dark = fill('dark'), color = fill('color'), pale = fill('pale'), gold = fill('gold');
  const edge = '#d7f5ff';
  switch (id) {
    case 'casaRosada': return <g>
      <path d="M120 135 77 213l-8-43-37 16 48-83Z" fill={color} stroke={metal} strokeWidth="3"/>
      <path d="m120 135 43 78 8-43 37 16-48-83Z" fill={color} stroke={metal} strokeWidth="3"/>
      <path d="m78 151-10 25 16-6m77-19 10 25-16-6" fill="none" stroke={edge} strokeWidth="3"/>
      <circle cx="120" cy="99" r="72" fill={metal} stroke={edge} strokeWidth="3"/>
      <circle cx="120" cy="99" r="63" fill={color} stroke={gold} strokeWidth="7"/>
      <circle cx="120" cy="99" r="47" fill={pale} stroke={metal} strokeWidth="4"/>
      <circle cx="120" cy="99" r="34" fill={dark} stroke={edge} strokeWidth="2"/>
      <polygon points={starPoints(120,99,27,12,8)} fill={gold} stroke={edge} strokeWidth="2"/>
      <circle cx="120" cy="99" r="8" fill={accent}/>
      <path d="M62 74q38-50 97-37m-42 18q35 1 48 27" fill="none" stroke="white" strokeWidth="4" opacity=".58"/>
      {[0,1,2,3,4,5,6,7].map(i=><circle key={i} cx={120+55*Math.cos(i*Math.PI/4)} cy={99+55*Math.sin(i*Math.PI/4)} r="2.5" fill={gold}/>)}
    </g>;
    case 'city': return <g transform="rotate(-9 120 128)">
      <ellipse cx="80" cy="166" rx="23" ry="33" fill={color} transform="rotate(29 80 166)"/>
      <ellipse cx="161" cy="164" rx="23" ry="34" fill={color} transform="rotate(-32 161 164)"/>
      <ellipse cx="122" cy="149" rx="43" ry="48" fill={color} stroke="#e3a6c2" strokeWidth="1.2"/>
      <ellipse cx="120" cy="154" rx="25" ry="30" fill={pale} opacity=".8"/>
      <ellipse cx="91" cy="192" rx="23" ry="18" fill={color}/><ellipse cx="153" cy="192" rx="23" ry="18" fill={color}/>
      <ellipse cx="91" cy="194" rx="12" ry="9" fill={pale} opacity=".65"/><ellipse cx="153" cy="194" rx="12" ry="9" fill={pale} opacity=".65"/>
      <circle cx="80" cy="64" r="24" fill={color} stroke="#d9a5c1"/><circle cx="162" cy="64" r="24" fill={color} stroke="#d9a5c1"/>
      <circle cx="80" cy="64" r="14" fill={dark}/><circle cx="162" cy="64" r="14" fill={dark}/>
      <ellipse cx="121" cy="94" rx="54" ry="46" fill={color} stroke="#efb3cd" strokeWidth="1.2"/>
      <path d="M77 83 Q120 67 165 83 L164 105 Q120 123 78 104Z" fill={dark} stroke="#e8b1d0" strokeWidth="2"/>
      <path d="M89 87l14 15m0-15-14 15m45-15 14 15m0-15-14 15" stroke="#83ffed" strokeWidth="4" strokeLinecap="round"/>
      <path d="M83 81Q122 69 159 81" fill="none" stroke="white" opacity=".6"/>
      <ellipse cx="122" cy="119" rx="19" ry="12" fill={pale}/><path d="m115 115 14 0-7 6Z" fill="#3a263c"/>
      <path d="M122 121v5m-7-2q7 7 14 0" stroke="#89566b" fill="none" strokeWidth="1.4"/>
      <path d="M123 50v19m-28 65q-8 20-5 34m61-33q8 15 6 32M110 182q12 5 25 0" fill="none" stroke="#fbe0ea" strokeWidth="1.2" strokeDasharray="2 3"/>
      <path d="M111 153c-13-12-2-22 8-13 10-10 22 0 9 12l-9 9Z" fill="#67f5de" stroke="#eafffa"/>
      <rect x="158" y="148" width="13" height="21" rx="3" fill={dark} transform="rotate(-24 158 148)"/><path d="m159 151 7 10" stroke={accent}/>
    </g>;
    case 'cemetery': return <>
      <path d="M162 34C71 13 29 90 51 152c19 56 83 73 132 25-59 15-105-28-98-81 4-27 34-58 77-62Z" fill={color} stroke="#d9d5fa" strokeWidth="1.5"/>
      <path d="M157 36C90 28 49 83 58 137c5 29 25 51 53 58" fill="none" stroke={edge} strokeWidth="3" opacity=".8"/>
      <path d="M92 80c-18 49 6 101 64 104" fill="none" stroke="#30284e" strokeWidth="8" opacity=".45"/>
      {[[66,112,11],[87,156,15],[109,183,7],[91,61,7],[57,144,5],[72,84,5]].map(([x,y,r],i)=><g key={i}><circle cx={x} cy={y} r={r} fill={dark} opacity=".3"/><path d={`M${x-r} ${y}a${r} ${r} 0 0 0 ${r*1.8} ${r*.5}`} fill="none" stroke="#dedaff" opacity=".6"/></g>)}
      <polygon points={starPoints(160,101,25,11)} fill={gold} stroke="#fff4cf"/><polygon points={starPoints(187,151,12,5)} fill={metal}/>
      <path d="M160 68v-9m27 36 9-3m-54 41-7 6" stroke={accent} strokeWidth="1.6"/>
      <circle cx="181" cy="60" r="3" fill="white"/>
    </>;
    case 'glacier': return <>
      {[[62,137,-29,.72],[172,141,28,.75],[104,163,-16,.64]].map(([x,y,r,s],i)=><g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><path d="M-22-26 0-66 24-27 21 35 0 62-21 35Z" fill={color} stroke={edge}/><path d="M0-66 0 62-21 35-22-26Z" fill="white" opacity=".25"/><path d="m0-66 24 39-24 18-22-18M0-9v71" stroke={edge} fill="none" opacity=".7"/></g>)}
      <path d="m93 65 34-40 33 48-8 90-31 40-34-45Z" fill={color} stroke="#defbff" strokeWidth="2"/>
      <path d="m127 25-5 72-29-32Zm-5 72 30 66-31 40Z" fill="white" opacity=".55"/>
      <path d="m122 97 38-24-8 90Z" fill="#075186" opacity=".6"/><path d="m93 65 29 32-35 61Z" fill="#b8efff" opacity=".5"/>
      <path d="m127 25-5 72-1 106m-28-138 29 32 38-24M87 158l35-61 30 66" fill="none" stroke="#d4faff" strokeWidth="1.4"/>
      <path d="m108 77 10-14m-20 78 6-24" stroke="white" strokeWidth="4" opacity=".8"/>
      <path d="m169 49 0 22m-11-11h22" stroke="white" strokeWidth="2"/><circle cx="173" cy="184" r="3" fill={accent}/>
    </>;
    case 'iguazu': return <g transform="rotate(12 120 120)">
      <path d="M116 195C23 155 51 63 174 29c-3 38 25 71-5 120-14 24-29 33-53 46Z" fill={gold} stroke="#e7e4ae"/>
      <path d="M117 185C43 152 57 76 168 39c-4 37 18 66-9 106-12 18-25 30-42 40Z" fill={color}/>
      <path d="M117 185c-28-60 23-108 51-146-79 33-117 100-51 146Z" fill="#81f6c1" opacity=".22"/>
      <path d="M105 211c10-81 42-124 63-172M116 160l-42-38m49 16 44-19m-32-4-35-31m47 8 24-15m-56 99 28-9" fill="none" stroke={gold} strokeWidth="3" strokeLinecap="round"/>
      <path d="M74 118q-1-30 31-46" stroke="#e6ffe6" fill="none" strokeWidth="2" opacity=".6"/>
      <path d="M147 134c-16 21-17 35-2 38 16 2 21-11 2-38Z" fill={pale} stroke="#b4ffe5"/>
      <ellipse cx="142" cy="159" rx="3" ry="5" fill="white"/>
    </g>;
    case 'caminito': return <g transform="rotate(29 120 120)">
      <path d="M97 121c-18-19-37-5-29 15 5 14-18 18-15 39 3 28 31 43 57 33 24-9 31-30 20-48-10-16 5-29-3-39-8-11-15-2-16 8Z" fill={dark} stroke="#f4a6b9" strokeWidth="2"/>
      <path d="M92 129c-24-18-24-2-16 10 5 14-18 21-15 39 4 23 29 32 47 22 23-13 22-28 12-40-7-9 2-18-1-24Z" fill={color}/>
      <path d="M103 134c-21 12-12 25-31 30l4 21 31 7 15-21-15-19Z" fill="#efe6dc" stroke="#604b66"/>
      <path d="m96 144 17-106 13 2-15 110Z" fill={dark} stroke={metal} strokeWidth="2"/>
      <path d="m113 39-1-17 17-8 9 8-12 23Z" fill={color} stroke={edge}/>
      {[0,1,2,3,4,5,6,7,8].map(i=><path key={i} d={`m${112-i*1.7} ${49+i*10} 10 1.5`} stroke="#a3b0bf" strokeWidth="1"/>)}
      {[0,1,2,3,4,5].map(i=><path key={i} d={`M${117+i*1.25} 31 ${94+i*1.25} 178`} stroke="#e8f4f8" strokeWidth=".55" opacity=".85"/>)}
      <path d="m128 22 11 3m-12 4 10 3m-13 4 10 3" stroke={metal} strokeWidth="4" strokeLinecap="round"/>
      <path d="m90 148 18 3m-20 7 18 3m-20 14 18 3" stroke={metal} strokeWidth="5"/>
      <circle cx="116" cy="179" r="4" fill={gold}/><circle cx="108" cy="191" r="3" fill={gold}/>
      <path d="m99 180 10 12 12-1" stroke={metal} strokeWidth="2.5" fill="none"/><path d="M67 173q-3 15 9 22" fill="none" stroke="white" opacity=".65" strokeWidth="2"/>
    </g>;
    case 'floralis': return <>
      <ellipse cx="120" cy="200" rx="39" ry="9" fill={dark} stroke={metal}/><path d="m112 192 3-54 14-1 1 55" fill={metal}/>
      {[0,60,120,180,240,300].map((angle,i)=><g key={angle} transform={`rotate(${angle} 120 119)`}><path d="M120 131C86 110 80 69 108 30c34 3 54 62 12 101Z" fill={i%2?metal:color} stroke="#bde7ef" strokeWidth="1.2"/><path d="M108 31q28 50 12 99" fill="none" stroke="white" opacity=".65"/><path d="M118 49q24 42 5 70" fill="none" stroke="#102d4c" strokeWidth="7" opacity=".32"/></g>)}
      <circle cx="120" cy="119" r="19" fill={gold} stroke="#f6e3a5"/><circle cx="120" cy="119" r="10" fill={dark}/>
      {[[-12,-27],[5,-32],[20,-19]].map(([x,y],i)=><g key={i}><path d={`M120 120l${x} ${y}`} stroke={metal} strokeWidth="2.5"/><ellipse cx={120+x} cy={120+y} rx="5" ry="3" fill={gold}/></g>)}
    </>;
    case 'sevenLakes': return <>
      <polygon points={starPoints(120,122,96,47)} fill={metal} stroke="#e5f5ff" strokeWidth="1.5"/>
      <polygon points={starPoints(120,122,84,41)} fill={color} stroke="#4c9bda"/>
      {[0,1,2,3,4].map(i=>{const a=i*Math.PI*2/5-Math.PI/2,b=a+Math.PI/5;return <path key={i} d={`M120 122  ${120+Math.cos(a)*84} ${122+Math.sin(a)*84} ${120+Math.cos(b)*41} ${122+Math.sin(b)*41}Z`} fill="white" opacity=".3"/>;})}
      <circle cx="120" cy="123" r="32" fill={dark} stroke={metal} strokeWidth="3"/>
      <path d="m93 132 16-25 12 17 10-15 16 23Z" fill={metal}/><path d="m103 117 6-10 8 11-8-3Z" fill="white"/>
      <path d="M99 139h42m-35 5h29" stroke={accent} strokeWidth="2" opacity=".8"/>
      <path d="m116 39 4-13 4 13" stroke="white" fill="none"/>
    </>;
    case 'puertoMadero': return <g transform="rotate(-13 120 123)">
      <circle cx="120" cy="46" r="22" fill={metal} stroke="#c7eaf0"/><circle cx="120" cy="46" r="12" fill={dark}/>
      <path d="M110 65h20v88c12-3 25-14 31-24l-14-2 33-26 5 42-12-8c-10 29-31 42-53 57-24-17-44-28-53-57l-13 8 7-42 32 26-15 2c6 12 18 22 32 25Z" fill={metal} stroke="#cce9ee" strokeWidth="1.5"/>
      <rect x="79" y="80" width="82" height="14" rx="6" fill={metal} stroke="#e1ffff"/>
      <path d="M116 67v85m-43-21c6 21 23 36 47 52 25-15 41-31 48-52" stroke="#153949" fill="none" strokeWidth="4"/>
      <path d="M110 99h20m-20 8h20m-20 8h20" stroke="#61f8de" strokeWidth="3"/>
      <path d="M137 54c32 24 9 58-24 69-28 9-22 37 6 47" fill="none" stroke="#382c22" strokeWidth="9"/>
      <path d="M137 54c32 24 9 58-24 69-28 9-22 37 6 47" fill="none" stroke={gold} strokeWidth="7"/>
      <path d="M137 54c32 24 9 58-24 69-28 9-22 37 6 47" fill="none" stroke="#fff0c1" strokeWidth="6" strokeDasharray="1 4"/>
    </g>;
    case 'puertoMadryn': return <>
      <path d="M97 191c19-35 15-50-8-58C51 136 20 106 31 55c24 37 50 6 85 54l6 12 6-13c34-48 62-18 84-53 10 49-17 80-57 78-23 8-28 24-8 58Z" fill={color} stroke="#a6effa" strokeWidth="2"/>
      <path d="M32 58c12 62 54 32 86 81l-21 52h18c14-34 17-58-2-80C81 72 59 92 32 58Z" fill="#062d59" opacity=".47"/>
      <path d="M130 122c29-39 59-18 80-58-3 31-24 55-55 56Z" fill="#d1ffff" opacity=".38"/>
      <path d="M41 72c23 25 49 12 73 43m15 18c25-41 62-21 76-53M116 185q13-28 8-46" stroke="#c1fcff" fill="none" strokeWidth="2" opacity=".8"/>
      <path d="M92 193q30-10 60 0l-4 12H97Z" fill={metal}/>
      <ellipse cx="123" cy="202" rx="42" ry="9" fill={dark} stroke={metal}/>
      {[[64,151,4],[178,156,6],[164,177,3]].map(([x,y,r],i)=><circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#b1f4ff" opacity=".7"/>)}
    </>;
    case 'marDelPlata': return <>
      <path d="M85 185 40 123Q20 98 40 79q-8-27 21-37 9-25 34-19 26-15 49 2 27-5 37 21 29 10 22 38 18 22-2 46l-47 55Z" fill={gold} stroke="#ffe2cd"/>
      <path d="M90 182 46 121Q28 99 48 81q-7-25 20-32 8-23 28-18 25-14 45 2 24-4 34 22 27 8 20 32 17 19-2 39l-43 56Z" fill={pale}/>
      {[[-74,57],[-55,25],[-30,7],[0,1],[30,12],[54,35],[73,63]].map(([x,y],i)=><path key={i} d={`M120 182Q${120+x*.8} 134 ${120+x} ${36+y}`} fill="none" stroke={color} strokeWidth="9" opacity=".65"/>)}
      {[[-70,58],[-51,27],[-26,8],[3,2],[34,15],[58,38],[76,65]].map(([x,y],i)=><path key={i} d={`M120 182Q${120+x*.8} 134 ${120+x} ${36+y}`} fill="none" stroke="white" strokeWidth="2" opacity=".7"/>)}
      <path d="M91 184q28-16 59 0l5 18q-35 14-70 0Z" fill={gold} stroke="#ffe9cf"/>
      <ellipse cx="120" cy="174" rx="31" ry="9" fill="#643956" opacity=".35"/>
      <circle cx="120" cy="159" r="23" fill={fill('pearl')} stroke="#ffebda"/><ellipse cx="113" cy="150" rx="9" ry="5" fill="white" opacity=".8" transform="rotate(-30 113 150)"/>
    </>;
    case 'valleDeLaLuna': return <>
      <path d="M72 129 185 27 147 112 214 58 173 153Z" fill={color} opacity=".35"/>
      <path d="m99 135 66-78-35 70 57-38-34 65" fill={gold} opacity=".7"/>
      <path d="m52 107 46-28 55 27 29 49-24 41-52 17-53-31-18-41Z" fill={dark} stroke="#b67d76" strokeWidth="1.5"/>
      <path d="m52 107 45 16 1-44Zm45 16 56-17-27 49Zm29 32 56 0-24 41Z" fill="#9b6461"/>
      <path d="m52 107-17 34 45 18 17-36Zm28 52-27 23 53 31 20-58Z" fill="#573f4d"/>
      <path d="m98 79-1 44-17 36 26 54m-9-90 29 32 56 0m-56 0 32 41M80 159l-27 23" fill="none" stroke="#ec6945" strokeWidth="5"/>
      <path d="m98 79-1 44-17 36 26 54m-9-90 29 32 56 0m-56 0 32 41" fill="none" stroke="#ffe6a5" strokeWidth="1.5"/>
      <path d="m119 109 15 7-9 13-9-6Zm-66 23 12-7 10 9-13 7Z" fill="#251d2d"/>
      <path d="m171 33 10-15m14 72 15-14m-17 61 10-4" stroke={accent} strokeWidth="3" strokeLinecap="round"/>
    </>;
    case 'space': return <>
      <ellipse cx="121" cy="120" rx="104" ry="35" transform="rotate(-28 121 120)" fill="none" stroke={metal} strokeWidth="9"/>
      <circle cx="121" cy="119" r="64" fill={color} stroke="#d8c5ff" strokeWidth="1.5"/>
      <path d="M69 88c24-24 85-15 97 14-45-9-61 44-101 27m6 27c40 10 64-24 100-13" fill="none" stroke="#efd0ff" strokeWidth="12" opacity=".3"/>
      <path d="M84 76c20-20 47-17 61-9" fill="none" stroke="white" strokeWidth="4" opacity=".65"/>
      <path d="M80 169c47 16 90-19 94-59" fill="none" stroke="#26164e" strokeWidth="12" opacity=".3"/>
      {[[107,94,2],[145,104,2],[116,126,3],[94,139,1.5],[144,152,2],[158,124,1]].map(([x,y,r],i)=><circle key={i} cx={x} cy={y} r={r} fill="white"/>)}
      <path d="M34 143c-26 45 104 18 158-38 18-19 20-31 10-33" fill="none" stroke={metal} strokeWidth="9"/>
      <path d="M34 143c-26 45 104 18 158-38 18-19 20-31 10-33" fill="none" stroke="#ebd6ff" strokeWidth="1.5"/>
      <ellipse cx="121" cy="119" rx="46" ry="96" transform="rotate(39 121 119)" stroke="#bdeaff" fill="none" opacity=".6"/>
      <circle cx="187" cy="53" r="10" fill={gold} stroke="#ffeccc"/><circle cx="59" cy="184" r="5" fill={pale}/>
    </>;
    case 'infernal': return <>
      <path d="M120 207C91 178 38 143 38 94c0-48 55-62 82-20 29-43 82-27 82 20 0 47-54 86-82 113Z" fill={color} stroke="#ffc295" strokeWidth="1.5"/>
      <path d="m44 87 24-31 34 8 16 21-21 23-35 2Zm84-5 32-26 29 17 8 28-28 20-34-15Zm-68 36 36-3 20 26-8 37-35-28Zm44-7 19-21 9 24 27 15-17 27-22-18Zm65 19 23-20-14 43-48 46 20-39Zm-52 20 16 15-14 30-9-15Z" fill={dark}/>
      <path d="m69 59 29 9 14 16m52-23 22 15 6 20M65 120l25 0 19 21" stroke="#996776" strokeWidth="2" fill="none"/>
      <path d="m120 84 3 24-21 9 18 26-6 39m9-74 12 13 29 5-20 32" stroke="#fff0b5" strokeWidth="2" fill="none"/>
      <path d="m66 39-4-14m107 13 8-14m34 111 12 6m-184 0-11 6" stroke={accent} strokeWidth="2" strokeLinecap="round"/>
    </>;
    case 'fbiCar': return <>
      <path d="m120 24 26 15 39 5 11 27-3 73c-4 32-43 55-73 70-30-15-69-38-73-70l-3-73 11-27 39-5Z" fill={metal} stroke="#e5f3ff" strokeWidth="2"/>
      <path d="m120 39 23 13 31 5 10 17-4 68c-3 26-36 46-60 58-24-12-57-32-60-58l-4-68 10-17 31-5Z" fill={dark} stroke="#798eb4" strokeWidth="1.5"/>
      <path d="M76 145q-12-27 3-52m85 52q12-27-3-52" stroke={gold} strokeWidth="2" fill="none"/>
      {[0,1,2,3,4].map(i=><g key={i}><ellipse cx={72+i*.3} cy={100+i*10} rx="4" ry="8" fill={gold} transform={`rotate(-40 72 ${100+i*10})`}/><ellipse cx={168-i*.3} cy={100+i*10} rx="4" ry="8" fill={gold} transform={`rotate(40 168 ${100+i*10})`}/></g>)}
      <circle cx="120" cy="115" r="33" fill={metal}/><circle cx="120" cy="115" r="27" fill={color}/>
      <polygon points={starPoints(120,115,24,11)} fill={metal} stroke="#fff" strokeWidth=".7"/>
      <path d="M80 61h80l-3 17H83Z" fill={metal}/><text x="120" y="74" fill="#24374d" textAnchor="middle" fontFamily="Arial,sans-serif" fontWeight="900" fontSize="11" letterSpacing="4">N K</text>
      <path d="M85 157h70v14H85Z" fill={metal}/><path d="M96 161v6m4-6v6m5-6v6m5-6v6m4-6v6m5-6v6m4-6v6m5-6v6m7-6v6m4-6v6m5-6v6" stroke="#3b5271" strokeWidth="1.4"/>
      <circle cx="120" cy="184" r="3" fill={accent}/>
    </>;
    case 'armyTank': return <>
      <path d="M79 26h82l-7 68-34 21-34-21Z" fill={dark} stroke="#a29c7b"/>
      <path d="M91 27h11v70l-10-7Zm47 0h11l-1 63-10 7Z" fill={color}/><path d="M111 27h17v76l-8 6-9-6Z" fill={gold}/>
      <rect x="75" y="24" width="90" height="10" rx="3" fill={metal} stroke="#d5dbd3"/>
      <circle cx="120" cy="98" r="12" fill="none" stroke={gold} strokeWidth="5"/>
      <polygon points={starPoints(120,150,69,34)} fill={gold} stroke="#fff4c6" strokeWidth="1.5"/>
      {[0,1,2,3,4].map(i=>{const a=i*Math.PI*2/5-Math.PI/2,b=a+Math.PI/5;return <path key={i} d={`M120 150 ${120+Math.cos(a)*69} ${150+Math.sin(a)*69} ${120+Math.cos(b)*34} ${150+Math.sin(b)*34}Z`} fill="#fff9da" opacity=".45"/>;})}
      <circle cx="120" cy="150" r="26" fill={dark} stroke={metal} strokeWidth="4"/>
      <path d="m105 146 15-10 15 10m-30 8 15-10 15 10m-30 8 15-10 15 10" fill="none" stroke={gold} strokeWidth="3"/>
      <path d="M63 172q-15-31 0-59m114 59q15-31 0-59" fill="none" stroke={metal} strokeWidth="2"/>
      {[0,1,2,3].map(i=><g key={i}><ellipse cx={59+i*.6} cy={122+i*12} rx="4" ry="8" fill={metal} transform={`rotate(-35 59 ${122+i*12})`}/><ellipse cx={181-i*.6} cy={122+i*12} rx="4" ry="8" fill={metal} transform={`rotate(35 181 ${122+i*12})`}/></g>)}
    </>;
    default: return null;
  }
}

export default function KartCollectibleArt({ id, className = '' }) {
  const uid = `nk-art-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const design = COLLECTIBLE_DESIGN[id] || COLLECTIBLE_DESIGN.city;
  const fill = name => `url(#${uid}-${name})`;
  return <svg className={`nk-collectible-art ${className}`} viewBox="0 0 240 240" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${uid}-metal`} x1=".08" y1="0" x2=".85" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#f6ffff"/><stop offset=".22" stopColor="#a9c3d0"/><stop offset=".44" stopColor="#e2f4f6"/><stop offset=".48" stopColor="#708a9d"/><stop offset=".7" stopColor="#294358"/><stop offset=".87" stopColor="#b9d8df"/><stop offset="1" stopColor="#eefaff"/></linearGradient>
      <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2=".85" y2="1"><stop stopColor="#fff5c7"/><stop offset=".28" stopColor="#d4b478"/><stop offset=".47" stopColor="#fff0bc"/><stop offset=".51" stopColor="#8e6743"/><stop offset=".83" stopColor="#caa268"/><stop offset="1" stopColor="#ffe3a4"/></linearGradient>
      <linearGradient id={`${uid}-dark`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#4c5064"/><stop offset=".4" stopColor="#232c40"/><stop offset="1" stopColor="#080f1e"/></linearGradient>
      <radialGradient id={`${uid}-color`} cx=".28" cy=".18" r=".92"><stop stopColor="#e5ffff"/><stop offset=".28" stopColor={design.color}/><stop offset=".72" stopColor={design.dark}/><stop offset="1" stopColor="#102032"/></radialGradient>
      <linearGradient id={`${uid}-pale`} x1="0" y1="0" x2=".7" y2="1"><stop stopColor="#fffce9"/><stop offset=".55" stopColor={design.color}/><stop offset="1" stopColor={design.dark}/></linearGradient>
      <radialGradient id={`${uid}-pearl`} cx=".3" cy=".25" r=".75"><stop stopColor="white"/><stop offset=".32" stopColor="#ffead5"/><stop offset=".62" stopColor="#e2bad0"/><stop offset=".86" stopColor="#797d9f"/><stop offset="1" stopColor="#e5f0ee"/></radialGradient>
      <radialGradient id={`${uid}-shadow`}><stop stopColor="#020710" stopOpacity=".65"/><stop offset="1" stopColor="#020710" stopOpacity="0"/></radialGradient>
      <filter id={`${uid}-depth`} x="-30%" y="-25%" width="160%" height="170%" colorInterpolationFilters="sRGB"><feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#000819" floodOpacity=".5"/></filter>
    </defs>
    <ellipse cx="120" cy="216" rx="83" ry="15" fill={fill('shadow')}/>
    <g filter={fill('depth')} strokeLinejoin="round" strokeLinecap="round"><ObjectShape id={id} fill={fill} accent={design.color}/></g>
  </svg>;
}
