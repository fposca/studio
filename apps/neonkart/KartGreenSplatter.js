// Small procedural lens splashes: simulation-time animation, no input capture,
// and a clear central view. They render below the HUD in both camera modes.
export class KartGreenSplatter {
  constructor(container) {
    this.canvas=document.createElement('canvas');this.canvas.className='nk-green-splatter';
    this.canvas.setAttribute('aria-hidden','true');container.appendChild(this.canvas);
    this.context=this.canvas.getContext('2d');this.splashes=[];this.cooldown=0;this.random=Math.random;
    this.stamp=document.createElement('canvas');this.stamp.width=this.stamp.height=384;
    const c=this.stamp.getContext('2d'),random=()=>this.random();
    const gradient=c.createRadialGradient(160,139,8,192,192,172);
    gradient.addColorStop(0,'#a6e348');gradient.addColorStop(.35,'#4d8c0b');gradient.addColorStop(1,'#123000');
    const blob=(x,y,size)=>{
      const points=18, outline=[];
      for(let i=0;i<points;i++){const angle=i/points*Math.PI*2,r=size*(.65+random()*.55);
        outline.push([x+Math.cos(angle)*r,y+Math.sin(angle)*r]);}
      const last=outline.at(-1),first=outline[0];c.beginPath();c.moveTo((last[0]+first[0])/2,(last[1]+first[1])/2);
      for(let i=0;i<points;i++){const p=outline[i],next=outline[(i+1)%points];
        c.quadraticCurveTo(p[0],p[1],(p[0]+next[0])/2,(p[1]+next[1])/2);}
      c.closePath();c.fillStyle=gradient;c.fill();
      c.strokeStyle='#142a05bb';c.lineWidth=2;c.stroke();
      c.fillStyle='#dbff8688';c.beginPath();c.ellipse(x-size*.22,y-size*.28,size*.2,size*.085,-.6,0,Math.PI*2);c.fill();
    };
    blob(192,180,66);
    for(let i=0;i<22;i++){const a=random()*Math.PI*2,r=75+random()*85;blob(192+Math.cos(a)*r,180+Math.sin(a)*r,3+random()*12);}
    c.lineCap='round';c.strokeStyle='#568b12dd';
    for(const [x,y,length,width] of [[166,213,93,8],[207,217,48,5],[239,195,70,4]]){
      c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-3,y+length*.6,x+2,y+length);c.stroke();blob(x+2,y+length,width*.8);
    }
  }
  splash(strength=1) {
    if(this.cooldown>0||this.random()>.55)return false;
    this.cooldown=.9;
    for(const side of [-1,1]){
      if(this.splashes.length>=6)this.splashes.shift();
      this.splashes.push({age:0,x:side<0?.12+this.random()*.16:.72+this.random()*.16,
        y:.35+this.random()*.35,size:.48+Math.min(1,strength)*.16,rotation:(this.random()-.5)*.8});
    }
    this.update(0);return true;
  }
  windshieldSplash() {
    this.cooldown = .9;
    this.splashes.length = 0;
    for(let i=0;i<11;i++)this.splashes.push({age:0,x:.03+(i%4)*.31+(this.random()-.5)*.12,
      y:.18+Math.floor(i/4)*.3,size:.95+this.random()*.45,rotation:(this.random()-.5)*1.5,life:4.5,glass:true});
    this.update(0);
  }
  update(dt) {
    this.cooldown=Math.max(0,this.cooldown-dt);
    if(!this.splashes.length){this.canvas.style.opacity="0";return;}
    const width=this.canvas.clientWidth,height=this.canvas.clientHeight;
    if(this.canvas.width!==width||this.canvas.height!==height){this.canvas.width=width;this.canvas.height=height;}
    const c=this.context;c.clearRect(0,0,width,height);
    this.splashes=this.splashes.filter(s=>s.age+dt<(s.life??2.6));
    for(const s of this.splashes){
      s.age+=dt;const enter=Math.min(1,s.age/.07),fade=Math.min(1,((s.life??2.6)-s.age)/(s.glass?1.5:.9));
      const size=Math.min(width,height)*s.size*(.86+.14*enter);
      c.save();c.globalAlpha=enter*fade*(s.glass?.76:.85);c.translate(width*s.x,height*(s.y+s.age*.012));c.rotate(s.rotation);
      c.drawImage(this.stamp,-size/2,-size/2,size,size);c.restore();
    }
    this.canvas.style.opacity=this.splashes.length?'1':'0';
  }
  reset(){this.splashes.length=0;this.cooldown=0;this.context.clearRect(0,0,this.canvas.width,this.canvas.height);this.canvas.style.opacity='0';}
  dispose(){this.reset();this.canvas.remove();this.stamp.width=this.stamp.height=0;}
}
