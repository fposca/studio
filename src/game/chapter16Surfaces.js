import * as THREE from "three";

const STEEL = new URL("../assets/environments/ship-forged-gunmetal-v1.png", import.meta.url).href;
const BRUSHED = new URL("../assets/environments/brushed-metal-texture.png", import.meta.url).href;
const clamp = (n,a=0,b=255) => Math.min(b,Math.max(a,n));
function canvas(size) {
  const image=document.createElement("canvas");image.width=image.height=size;
  return image;
}
function texture(image,color=false) {
  const map=new THREE.CanvasTexture(image);map.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;return map;
}
function surfaceSet(size) {
  const color=canvas(size),height=canvas(size),orm=canvas(size),normal=canvas(size);
  return {color,height,orm,normal,map:texture(color,true),ormMap:texture(orm),normalMap:texture(normal)};
}
function random(seed) { return () => { seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; }; }

// Bake shared PBR atlases once, from the project's existing steel photographs.
// R = occlusion, G = roughness, B = metalness. No image work runs per frame.
function paintSurface(set,steel,brushed,columns=false) {
  const size=set.color.width,tiles=columns?1:2,tileSize=size/tiles;
  const c=set.color.getContext("2d"),h=set.height.getContext("2d"),o=set.orm.getContext("2d");
  for(let index=0;index<tiles*tiles;index++) {
    const x=index%tiles*tileSize,y=Math.floor(index/tiles)*tileSize,rng=random(731+index*179+(columns?53:0));
    const sample=canvas(tileSize),s=sample.getContext("2d");
    s.fillStyle="#656565";s.fillRect(0,0,tileSize,tileSize);
    if(steel){
      s.save();s.translate(tileSize/2,tileSize/2);s.rotate(index*Math.PI/2);
      s.drawImage(steel,-tileSize/2,-tileSize/2,tileSize,tileSize);s.restore();
    }
    if(brushed){s.globalAlpha=columns?.35:.16;s.drawImage(brushed,0,0,tileSize,tileSize);s.globalAlpha=1;}
    const pixels=s.getImageData(0,0,tileSize,tileSize).data;
    const albedo=c.createImageData(tileSize,tileSize),relief=h.createImageData(tileSize,tileSize),packed=o.createImageData(tileSize,tileSize);
    for(let i=0;i<pixels.length;i+=4){
      const luminance=(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722)/255;
      const dirt=clamp((.43-luminance)*2.1,0,1);
      const value=(columns?38:64)+luminance*(columns?104:137)+(index-1)*3;
      albedo.data.set([value*.97,value,value*1.025,255],i);
      const bump=126+luminance*17;
      relief.data.set([bump,bump,bump,255],i);
      packed.data.set([250-dirt*38,125+dirt*82,220-dirt*100,255],i);
    }
    c.putImageData(albedo,x,y);h.putImageData(relief,x,y);o.putImageData(packed,x,y);
    for(const context of [c,h,o]) { context.save();context.translate(x,y);context.scale(tileSize/512,tileSize/512); }
    // Contact dirt accumulates at real panel joints, rather than a flat drawn border.
    const grime=c.createLinearGradient(0,0,0,512);
    grime.addColorStop(0,"#080b0fbb");grime.addColorStop(.035,"#0e111435");grime.addColorStop(.14,"#11171b00");
    grime.addColorStop(.83,"#11171b00");grime.addColorStop(.97,"#0b10194d");grime.addColorStop(1,"#070c11aa");
    c.fillStyle=grime;c.fillRect(0,0,512,512);
    if(!columns){
      for(const context of [c,h,o]) {
        context.lineWidth=5;context.strokeStyle=context===c?"#151b21":context===h?"#515151":"rgb(130,220,75)";
        context.strokeRect(14,14,484,484);
        context.lineWidth=2;context.strokeStyle=context===c?"#afb1b0":context===h?"#999999":"rgb(245,105,232)";
        context.strokeRect(18,18,476,476);
      }
      // Worn, embossed anti-slip lozenges: softer than the previous repeated bright stripes.
      for(let row=0;row<11;row++)for(let col=0;col<8;col++){
        const px=48+col*57+(row%2)*14,py=64+row*31;
        if(px>463)continue;
        for(const context of [c,h,o]){
          context.save();context.translate(px,py);context.rotate(row%2?.61:-.61);
          context.fillStyle=context===c?"#c0c4c02b":context===h?"#969696":"rgb(250,112,234)";
          context.beginPath();context.roundRect(-11,-2.3,22,4.6,2);context.fill();context.restore();
        }
      }
      // Chipped paint and exposed metal in the heavily travelled centre of each plate.
      for(let i=0;i<140;i++){
        const px=35+rng()*442,py=27+rng()*390,length=2+rng()*28;
        c.strokeStyle=i%4?"#d4d3c52b":"#151a2240";c.lineWidth=.5+rng()*.6;
        c.beginPath();c.moveTo(px,py);c.lineTo(px+length,py+length*.25);c.stroke();
        o.strokeStyle="rgb(248,95,230)";o.lineWidth=1;o.beginPath();o.moveTo(px,py);o.lineTo(px+length,py+length*.25);o.stroke();
      }
      c.fillStyle="#1a2329b8";c.fillRect(38,438,185,28);c.fillStyle="#b6c3c5b3";
      c.font="11px monospace";c.fillText(`NB / DECK ${String(index+1).padStart(2,"0")} - 016`,48,456);
      c.save();c.beginPath();c.rect(398,440,73,23);c.clip();c.fillStyle="#b4a47aaf";c.fillRect(398,440,73,23);
      c.strokeStyle="#222b34c0";c.lineWidth=8;
      for(let i=0;i<7;i++){c.beginPath();c.moveTo(390+i*19,435);c.lineTo(370+i*19,468);c.stroke();}c.restore();
      // Recessed bolt seats keep their dirt and roughness aligned with the physical fasteners.
      for(const px of [28,484])for(const py of [28,484]){
        const dirtHalo=c.createRadialGradient(px,py,2,px,py,10);dirtHalo.addColorStop(0,"#080c12bb");dirtHalo.addColorStop(1,"#080c1200");
        c.fillStyle=dirtHalo;c.fillRect(px-10,py-10,20,20);
        h.fillStyle="#555555";h.beginPath();h.arc(px,py,4,0,Math.PI*2);h.fill();
        o.fillStyle="rgb(140,230,70)";o.beginPath();o.arc(px,py,5,0,Math.PI*2);o.fill();
      }
    }else{
      // Anodized steel: long brushed grain, rubbed edges and small machining scratches.
      for(let i=0;i<330;i++){
        const px=rng()*512,py=rng()*512;
        c.fillStyle=i%5?"#c9c7bc19":"#0a111c35";c.fillRect(px,py,.5,8+rng()*95);
      }
      for(const px of [22,489]){
        c.fillStyle="#bdc0b54a";c.fillRect(px,0,2,512);
        h.fillStyle="#9b9b9b";h.fillRect(px,0,2,512);
        o.fillStyle="rgb(250,90,235)";o.fillRect(px,0,2,512);
      }
    }
    for(const context of [c,h,o])context.restore();
  }
  const heights=h.getImageData(0,0,size,size).data;
  const n=set.normal.getContext("2d"),data=n.createImageData(size,size);
  const sample=(x,y)=>heights[(((y+size)%size)*size+(x+size)%size)*4]/255;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(sample(x-1,y)-sample(x+1,y))*3,dy=(sample(x,y-1)-sample(x,y+1))*3;
    const length=Math.hypot(dx,dy,1),i=(y*size+x)*4;
    data.data.set([(dx/length*.5+.5)*255,(dy/length*.5+.5)*255,(1/length*.5+.5)*255,255],i);
  }
  n.putImageData(data,0,0);
  for(const map of [set.map,set.normalMap,set.ormMap])map.needsUpdate=true;
}

export function createChapter16SurfaceMaterials(p) {
  const mobile=matchMedia("(pointer:coarse)").matches;
  const deck=surfaceSet(mobile?512:1024),column=surfaceSet(mobile?256:512);
  let alive=true;
  const status={loaded:false,failed:false,atlasSize:deck.color.width};
  paintSurface(deck);paintSurface(column,null,null,true);
  Object.assign(p.floor,{map:deck.map,normalMap:deck.normalMap,roughnessMap:deck.ormMap,
    metalnessMap:deck.ormMap,aoMap:deck.ormMap,aoMapIntensity:.7,roughness:1,metalness:.88,bumpMap:null,envMapIntensity:.8});
  p.floor.color.setHex(0xf0f0f0);p.floor.normalScale.set(.85,.85);
  p.plateAlt=p.floor.clone();p.plateAlt.color.setHex(0xc7ced1);
  p.columnSteel=new THREE.MeshStandardMaterial({name:"Capitulo 16 / acero estructural desgastado",map:column.map,
    normalMap:column.normalMap,normalScale:new THREE.Vector2(.6,.6),roughnessMap:column.ormMap,
    metalnessMap:column.ormMap,aoMap:column.ormMap,aoMapIntensity:.6,roughness:.91,metalness:.94,envMapIntensity:1.15});
  const loader=new THREE.ImageLoader();
  Promise.all([loader.loadAsync(STEEL),loader.loadAsync(BRUSHED)]).then(([steel,brushed])=>{
    if(!alive)return;
    // Update the existing textures in place: Matrix material variants reference these too.
    paintSurface(deck,steel,brushed);paintSurface(column,steel,brushed,true);status.loaded=true;
  }).catch(()=>{if(alive)status.failed=true;});
  return {status,dispose(){alive=false;}}; // Textures are released by disposeObjects with the scene.
}

// UVs measured in metres keep scratches the same size on tall and short parts.
export function structuralSteelUV(geometry) {
  const position=geometry.attributes.position,normal=geometry.attributes.normal,uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++){
    const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i));
    uv.setXY(i,(nx>.6?position.getZ(i):position.getX(i))/.75+.5,
      (ny>.6?position.getZ(i):position.getY(i))/1.8+.5);
  }
  return geometry;
}
