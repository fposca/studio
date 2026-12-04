import * as THREE from 'three';

// Contrast in the reflected environment is what makes polished steel read as
// metal. This small local map is filtered by Three once, with no runtime probe.
export function createBloomChromeReflections(keep){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const c=canvas.getContext('2d'),base=c.createLinearGradient(0,0,0,256);
  for(const [stop,color]of[[0,'#18232c'],[.22,'#929da2'],[.4,'#bac0bc'],[.49,'#343b40'],[.55,'#10161b'],[.72,'#49433a'],[1,'#161b20']])base.addColorStop(stop,color);
  c.fillStyle=base;c.fillRect(0,0,512,256);
  // Broad ceiling strips and narrower side panels produce continuous highlights
  // on the barrel and distinct light/dark transitions along the receiver bevels.
  for(const [x,y,w,h,tint]of[[24,29,174,24,'#f5f2e8'],[283,43,186,16,'#dbe8f1'],[84,71,27,92,'#edf2f1'],[338,64,16,95,'#f2e8d5']]){
    c.fillStyle='#151c22';c.fillRect(x-5,y-3,w+10,h+6);
    const light=c.createLinearGradient(x,y,x+w,y);light.addColorStop(0,'#899294');light.addColorStop(.15,tint);light.addColorStop(.85,tint);light.addColorStop(1,'#7f898e');
    c.fillStyle=light;c.fillRect(x,y,w,h);
  }
  const map=keep(new THREE.CanvasTexture(canvas));map.colorSpace=THREE.SRGBColorSpace;map.mapping=THREE.EquirectangularReflectionMapping;return map;
}
