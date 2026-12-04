import { SNOWMAN_GLASS_SECONDS, SNOWMAN_GLASS_POINT } from "./snowmanWindshield.js";

// Screen-space frost and transparent cracks around the actual 3D actor. The center of
// the road stays readable; the overlay uses simulation time and pauses with it.
export class KartSnowGlass {
  constructor(container) {
    this.canvas=document.createElement('canvas');this.canvas.className='nk-snow-glass';
    this.canvas.setAttribute('aria-hidden','true');container.appendChild(this.canvas);
    this.ctx=this.canvas.getContext('2d');this.freezeRemaining=0;this.impactRemaining=0;
  }
  freeze(seconds=2.6){this.freezeRemaining=Math.max(this.freezeRemaining,seconds);this.update(0);}
  impact(){this.impactRemaining=SNOWMAN_GLASS_SECONDS;this.update(0);}
  update(dt){
    this.freezeRemaining=Math.max(0,this.freezeRemaining-dt);
    this.impactRemaining=Math.max(0,this.impactRemaining-dt);
    if(!this.freezeRemaining&&!this.impactRemaining){this.canvas.style.opacity='0';return;}
    const width=this.canvas.clientWidth,height=this.canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);
    if(this.canvas.width!==Math.round(width*dpr)||this.canvas.height!==Math.round(height*dpr)){
      this.canvas.width=Math.round(width*dpr);this.canvas.height=Math.round(height*dpr);
    }
    const c=this.ctx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,width,height);
    if(this.freezeRemaining){
      const alpha=Math.min(1,this.freezeRemaining/.35,.65+(2.6-this.freezeRemaining)*.12);
      const edge=c.createRadialGradient(width*.5,height*.48,Math.min(width,height)*.24,width*.5,height*.48,Math.max(width,height)*.72);
      edge.addColorStop(0,'#d8faff00');edge.addColorStop(.7,`rgba(111,216,246,${.09*alpha})`);edge.addColorStop(1,`rgba(169,230,255,${.42*alpha})`);
      c.fillStyle=edge;c.fillRect(0,0,width,height);
      c.strokeStyle=`rgba(219,252,255,${.29*alpha})`;c.lineWidth=2;
      for(let i=0;i<18;i++){
        const x=(i*97.7)%width,y=(i*131.1)%height;
        if(x>width*.23&&x<width*.77&&y>height*.18&&y<height*.81)continue;
        c.beginPath();c.moveTo(x-7,y);c.lineTo(x+7,y);c.moveTo(x,y-7);c.lineTo(x,y+7);c.stroke();
      }
    }
    if(this.impactRemaining){
      // Cracks appear on the contact frame; only their disappearance fades.
      const alpha=Math.min(1,this.impactRemaining/.35);
      // Impact sits above the road's focal point, as if pressed against glass.
      const x=width*SNOWMAN_GLASS_POINT.x,y=height*SNOWMAN_GLASS_POINT.y,scale=Math.min(width,height)/750;
      c.save();c.translate(x,y);c.scale(scale,scale);c.globalAlpha=alpha;
      const halo=c.createRadialGradient(0,0,5,0,0,205);
      halo.addColorStop(0,'#f4ffff29');halo.addColorStop(.43,'#d8faff18');halo.addColorStop(1,'#d8faff00');
      c.fillStyle=halo;c.beginPath();c.arc(0,0,205,0,Math.PI*2);c.fill();
      // Jagged cracks branch from one impact point into transparent glass.
      c.lineCap='round';
      for(let i=0;i<19;i++){
        const angle=i*Math.PI*2/19,reach=74+(i*73)%102;
        c.beginPath();c.moveTo(0,0);
        for(let j=1;j<=5;j++){
          const r=reach*j/5,a=angle+Math.sin(i*18+j*9)*.075;
          c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
        }
        c.strokeStyle=i%3?'#f0ffffb8':'#517c8d9e';c.lineWidth=i%3?1.5:2.8;c.stroke();
        for(let j=2;j<5;j++){
          const r=reach*j/5,a=angle+Math.sin(i*18+j*9)*.075;
          c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r);
          c.lineTo(Math.cos(a+.13)*r*1.17,Math.sin(a+.13)*r*1.17);
          c.strokeStyle='#eaffffc2';c.lineWidth=1;c.stroke();
        }
      }
      for(const radius of [41,76,118]){
        c.beginPath();c.arc(0,0,radius,.18,Math.PI*1.78);
        c.strokeStyle='#f0ffff7f';c.lineWidth=radius===41?2.3:1.2;c.stroke();
      }
      c.restore();
    }
    this.canvas.style.opacity='1';
  }
  reset(){this.freezeRemaining=this.impactRemaining=0;this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);this.canvas.style.opacity='0';}
  dispose(){this.reset();this.canvas.remove();}
}
