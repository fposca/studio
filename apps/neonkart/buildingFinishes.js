import * as THREE from 'three';

function canvas(width, height = width) {
  const image = document.createElement('canvas'); image.width = width; image.height = height;
  return [image, image.getContext('2d')];
}
function texture(image, color = true, repeat = false) {
  const map = new THREE.CanvasTexture(image);
  if (color) map.colorSpace = THREE.SRGBColorSpace;
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4; return map;
}

// Four metres per tile. Fine grain, recessed mortar and rain marks are baked
// once, shared by every block, and use ordinary StandardMaterial lighting.
export function buildingSurface(kind) {
  const [image, c] = canvas(512), [height, h] = canvas(512), [rough, r] = canvas(512);
  let seed = 183 + kind.length;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const pixels = c.createImageData(512, 512), relief = h.createImageData(512, 512), finish = r.createImageData(512, 512);
  const metal = kind === 'metal', brick = kind === 'brick';
  for (let y=0;y<512;y++) for(let x=0;x<512;x++) {
    const i=(y*512+x)*4, grain=(random()-.5)*(metal?10:23), cloud=5*Math.sin(x*.031)*Math.cos(y*.027);
    const value=(metal?163:brick?171:193)+grain+cloud;
    pixels.data.set([value,value,value,255],i);
    const bump=150+grain*.7; relief.data.set([bump,bump,bump,255],i);
    const polish=(metal?155:226)+grain;finish.data.set([polish,polish,polish,255],i);
  }
  c.putImageData(pixels,0,0);h.putImageData(relief,0,0);r.putImageData(finish,0,0);
  const row=brick?32:128, width=brick?96:256;
  for(let y=0;y<512;y+=row) for(let x=-width;x<512;x+=width){
    const offset=!metal&&((y/row)%2)?width/2:0, left=x+offset;
    c.fillStyle=`rgba(20,24,29,${.015+random()*.065})`;c.fillRect(left+2,y+2,width-4,row-4);
    c.strokeStyle=metal?'#717b82':brick?'#676661':'#8e8c83';c.lineWidth=brick?2.4:1.5;c.strokeRect(left,y,width,row);
    h.strokeStyle=brick?'#454545':'#666666';h.lineWidth=brick?3:2;h.strokeRect(left,y,width,row);
    c.strokeStyle='rgba(255,255,245,.2)';c.lineWidth=1;c.beginPath();c.moveTo(left+2,y+row-2);c.lineTo(left+2,y+2);c.lineTo(left+width-2,y+2);c.stroke();
    if(metal) for(const dx of [7,width-7])for(const dy of [7,row-7]){c.fillStyle='#60696d';c.fillRect(left+dx,y+dy,2,2);h.fillStyle='#999';h.fillRect(left+dx,y+dy,2,2);}
  }
  for(let i=0;i<95;i++){
    const x=random()*512,y=random()*512,len=12+random()*90;
    const streak=c.createLinearGradient(0,y,0,y+len);streak.addColorStop(0,'rgba(24,31,34,.09)');streak.addColorStop(1,'rgba(24,31,34,0)');
    c.fillStyle=streak;c.fillRect(x,y,1+random()*4,len);
  }
  return {map:texture(image,true,true),bumpMap:texture(height,false,true),roughnessMap:texture(rough,false,true),bumpScale:metal?.018:.045};
}

export function buildingWindowAtlas() {
  const [image,c]=canvas(1024,512);
  for(let id=0;id<8;id++){
    c.save();c.translate((id%4)*256,Math.floor(id/4)*256);
    c.fillStyle='#111d27';c.fillRect(0,0,256,256);
    const room=c.createLinearGradient(0,0,0,256);room.addColorStop(0,'#b7b9af');room.addColorStop(.55,'#727c7d');room.addColorStop(1,'#273e4a');
    c.fillStyle=room;c.fillRect(12,10,232,236);
    c.fillStyle='#5c696c';c.beginPath();c.moveTo(12,10);c.lineTo(48,46);c.lineTo(48,205);c.lineTo(12,246);c.fill();
    c.fillStyle='#354953';c.beginPath();c.moveTo(244,10);c.lineTo(211,46);c.lineTo(211,205);c.lineTo(244,246);c.fill();
    c.fillStyle='#a9aaa1';c.fillRect(49,46,161,159);
    const wash=c.createRadialGradient(130,67,3,130,100,110);wash.addColorStop(0,'rgba(255,247,206,.54)');wash.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=wash;c.fillRect(48,47,164,159);
    c.fillStyle='#f4e5c3';c.fillRect(98,37,64,5);
    c.fillStyle='#243642';c.fillRect(58,181,128,8);c.fillRect(63,188,7,25);c.fillRect(174,188,7,25);
    if(id%3===0){c.fillStyle='#324a58';c.fillRect(101,151,47,29);c.fillStyle='#7ea4ae';c.fillRect(105,154,39,22);}
    else if(id%3===1){c.fillStyle='#53695c';for(let i=0;i<5;i++){c.beginPath();c.ellipse(173+Math.sin(i)*12,159-i*5,5,13,i,0,Math.PI*2);c.fill();}c.fillStyle='#4c4140';c.fillRect(165,174,15,16);}
    else{c.fillStyle='#685a4d';c.fillRect(67,104,37,52);c.fillStyle='#c1b397';c.fillRect(72,109,27,42);}
    if(id%2){for(let y=16;y<(id>3?151:78);y+=9){c.fillStyle='rgba(24,38,45,.52)';c.fillRect(12,y,232,3);c.fillStyle='rgba(233,229,204,.33)';c.fillRect(12,y+3,232,2);}}
    else{for(let x=13;x<43+id*2;x+=6){c.fillStyle=x%12?'#8e9793':'#657576';c.fillRect(x,11,5,233);}}
    c.save();c.beginPath();c.rect(13,11,230,233);c.clip();
    c.fillStyle='rgba(143,207,228,.10)';c.beginPath();c.moveTo(115,0);c.lineTo(153,0);c.lineTo(20,256);c.lineTo(-18,256);c.fill();
    c.fillStyle='rgba(215,240,245,.10)';c.fillRect(221,20,4,212);c.restore();
    c.strokeStyle='#1a2b35';c.lineWidth=8;c.strokeRect(6,6,244,244);c.restore();
  }
  return texture(image);
}

// Select an atlas room from the instance's world position; no per-window
// material, extra draw call, animation or changing light is required.
export function variedRoomMaterial(material, map) {
  material.map=map;material.emissiveMap=map;
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vec4 roomOrigin = vec4(0.0,0.0,0.0,1.0);
      #ifdef USE_INSTANCING
        roomOrigin = instanceMatrix * roomOrigin;
      #endif
      roomOrigin = modelMatrix * roomOrigin;
      float roomId = floor(fract(sin(dot(floor(roomOrigin.xyz * 8.0), vec3(12.9898,78.233,39.425))) * 43758.5453) * 8.0);
      vec2 roomTile = vec2(mod(roomId,4.0),floor(roomId/4.0));
      vMapUv = (roomTile + vec2(.012) + vMapUv * .976) / vec2(4.0,2.0);
      vEmissiveMapUv = vMapUv;`);
  };
  material.customProgramCacheKey=()=> 'neonkart-rooms-v1';
  return material;
}

export function shopfrontAtlas() {
  const [image,c]=canvas(1024,1024);
  const names=['CAF\u00c9 / 2049','DISCOS / VINILOS','GALER\u00cdA NORTE','GARAGE / NEON'];
  names.forEach((name,id)=>{
    c.save();c.translate(0,id*256);c.fillStyle='#101e28';c.fillRect(0,0,1024,256);
    const light=c.createLinearGradient(0,70,0,256);light.addColorStop(0,id%2?'#52666d':'#9d8b69');light.addColorStop(1,'#122c39');c.fillStyle=light;c.fillRect(20,65,984,180);
    for(let i=0;i<10;i++){c.fillStyle=i%2?'#21353e':'#364951';c.fillRect(38+i*98,174,71,17);c.fillRect(45+i*98,191,6,44);}
    for(let x=130;x<960;x+=225){c.fillStyle='#fff0c0';c.fillRect(x,68,93,3);c.fillStyle='rgba(235,235,202,.15)';c.beginPath();c.moveTo(x,71);c.lineTo(x+93,71);c.lineTo(x+131,200);c.lineTo(x-38,200);c.fill();}
    c.fillStyle=id%2?'#8bc4cc':'#ecd0a0';c.font='600 31px Arial, sans-serif';c.textAlign='center';c.fillText(name,512,43);
    c.fillStyle='#90a8b0';c.font='12px Arial, sans-serif';c.textAlign='right';c.fillText('BUENOS AIRES  /  ABIERTO',984,43);
    c.strokeStyle='#141d25';c.lineWidth=13;for(let x=0;x<=1024;x+=256){c.beginPath();c.moveTo(x,62);c.lineTo(x,256);c.stroke();}
    c.strokeStyle='rgba(182,217,225,.22)';c.lineWidth=3;for(let x=50;x<1000;x+=256){c.beginPath();c.moveTo(x+85,69);c.lineTo(x,246);c.stroke();}c.restore();
  });
  return texture(image);
}
