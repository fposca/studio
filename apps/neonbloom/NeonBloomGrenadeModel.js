import * as THREE from 'three';
import { combatBuilder } from '../neonkart/kartCombatGeometry.js';
import { weaponSurface } from '../neonkart/kartWeaponMaterials.js';
import { createBloomChromeReflections } from './NeonBloomWeaponFinishes.js';

export function createBloomGrenadeModel(keep, shared=null, thrown=false) {
  const grain=shared?.steel.bumpMap||weaponSurface(keep),env=shared?.chromeEnvMap||createBloomChromeReflections(keep);
  const material=(color,roughness,metalness)=>keep(new THREE.MeshStandardMaterial({color,roughness,metalness,envMap:env,envMapIntensity:.75,roughnessMap:grain,bumpMap:grain,bumpScale:.00012}));
  const paint=material(0x65704a,.67,.52),edge=material(0x7b8158,.61,.6),seam=material(0x202a23,.86,.3);
  const steel=material(0xb0b9b4,.28,.96),dark=material(0x36413c,.49,.83),yellow=material(0xb0a04c,.7,.25);
  const b=combatBuilder(keep),center=.005;
  const profile=[[-.15,.044],[-.135,.07],[-.095,.096],[-.045,.108],[.01,.111],[.065,.103],[.108,.084],[.13,.057]];
  b.part(new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),40),seam);
  // Beveled armor cells follow the oval silhouette; the gaps remain dark recesses.
  for(const [row,y] of [-.113,-.065,-.016,.033,.081].entries()){
    const radius=[.079,.101,.109,.107,.095][row];
    for(let col=0;col<10;col++){
      const a=col*Math.PI/5;
      b.box([radius*.57,.043,.022],(row+col)%7===0?edge:paint,[Math.sin(a)*radius,y,Math.cos(a)*radius],[0,a,0],.0048);
      if((row*10+col)%9===0){
        const r=radius+.0113;
        b.box([.009,.0012,.0006],dark,[Math.sin(a)*r,y+.018,Math.cos(a)*r],[0,a,.13],.0002);
        b.box([.003,.004,.0006],edge,[Math.sin(a)*r,y-.015,Math.cos(a)*r],[0,a,0],.0002);
      }
    }
  }
  b.part(new THREE.CylinderGeometry(.055,.071,.026,32),paint,[0,.122,0]);
  b.part(new THREE.CylinderGeometry(.055,.055,.008,32),yellow,[0,.137,0]);
  b.part(new THREE.CylinderGeometry(.039,.046,.033,24),dark,[0,.157,0]);
  b.part(new THREE.CylinderGeometry(.035,.039,.024,24),steel,[0,.184,0]);
  b.part(new THREE.CylinderGeometry(.028,.028,.004,24),dark,[0,.198,0]);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;b.box([.007,.023,.006],steel,[Math.sin(a)*.039,.169,Math.cos(a)*.039],[0,a,0],.001);}
  b.part(new THREE.CylinderGeometry(.048,.046,.009,24),dark,[0,-.15,0]);
  // Stencil ink sits on an individual raised cell, without a floating nameplate.
  const c=document.createElement('canvas');c.width=256;c.height=256;const ctx=c.getContext('2d');
  ctx.fillStyle='#d0c793';ctx.font='900 70px Arial';ctx.textAlign='center';ctx.fillText('N-G4',128,83);
  ctx.font='bold 52px monospace';ctx.fillText('FRAG',128,147);ctx.font='26px monospace';ctx.fillText('NB / 04',128,199);
  const map=keep(new THREE.CanvasTexture(c));map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const ink=keep(new THREE.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.88,polygonOffset:true,polygonOffsetFactor:-1}));
  b.part(new THREE.PlaneGeometry(.052,.039),ink,[-.07065,-.016,.09724],[0,-Math.PI/5,0]);
  const body=b.finish('N-G4 / olive segmented grenade');
  const hardware=combatBuilder(keep);
  // Broad bent safety lever and a plain steel pull-ring replace the luminous hoop.
  const shape=new THREE.Shape(),points=[[-.038,.216],[.052,.216],[.132,.135],[.148,-.088],[.137,-.099],[.12,.128],[.047,.202],[-.038,.202]];
  points.forEach(([z,y],i)=>i?shape.lineTo(-z,y):shape.moveTo(-z,y));shape.closePath();
  const lever=new THREE.ExtrudeGeometry(shape,{depth:.035,steps:1,bevelEnabled:true,bevelSize:.0018,bevelThickness:.001,bevelSegments:2});
  lever.rotateY(Math.PI/2);lever.translate(-.0175,0,0);hardware.part(lever,steel);
  hardware.box([.018,.002,.052],dark,[0,.218,.004],undefined,.0005);
  hardware.part(new THREE.CylinderGeometry(.009,.009,.052,16),dark,[0,.193,-.031],[0,0,Math.PI/2]);
  for(const side of[-1,1])hardware.part(new THREE.CylinderGeometry(.006,.006,.003,16),steel,[side*.028,.193,-.031],[0,0,Math.PI/2]);
  const spoon=hardware.finish('N-G4 / safety lever');body.add(spoon);
  const pin=combatBuilder(keep);
  pin.part(new THREE.CylinderGeometry(.0032,.0032,.09,10),steel,[-.018,.183,.013],[0,0,Math.PI/2]);
  pin.part(new THREE.TorusGeometry(.032,.0032,8,48),steel,[-.083,.177,.013],[0,Math.PI/2,-.3]);
  pin.part(new THREE.TorusGeometry(.031,.0016,6,40,Math.PI*1.6),dark,[-.084,.177,.013],[0,Math.PI/2,.5]);
  const ring=pin.finish('N-G4 / steel pull-ring');body.add(ring);
  body.userData.muzzle=[0,center,0];body.userData.thrown=thrown;
  ring.visible=!thrown;spoon.visible=!thrown;
  body.userData.animate=age=>{
    if(thrown)return;
    body.visible=age<.075||age>.39;
    body.position.y=age>.39&&age<.66?-(.66-age)*.55:0;
  };
  body.visible=thrown;return body;
}
