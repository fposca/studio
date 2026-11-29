import * as THREE from "three";

export function createKartAura(scene) {
  const material = new THREE.ShaderMaterial({ name: "NeonBoy / proyeccion de energia", transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { uTime: { value: 0 }, uSpeed: { value: 0 }, uBoost: { value: 0 }, uStun: { value: 0 }, uJump: { value: 0 } },
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `varying vec2 vUv;uniform float uTime,uSpeed,uBoost,uStun,uJump;
      float ring(float r,float at,float width){return 1.0-smoothstep(width,width+.008,abs(r-at));}
      void main(){
        vec2 p=(vUv-.5)*2.0;float r=length(p), a=atan(p.y,p.x), turn=a/6.2831853+.5;
        float fine=ring(r,.79,.003)*(.28+.72*step(.18,fract(turn*64.0)));
        float sectors=step(.12,fract(turn*8.0+uTime*.022));
        float arc=ring(r,.73,.012)*sectors;
        float sweep=ring(r,.69,.004)*pow(fract(turn-uTime*.1),7.0);
        float ticks=step(.82,fract(turn*32.0))*smoothstep(.76,.78,r)*(1.0-smoothstep(.82,.84,r));
        float inner=ring(r,.61,.003)*step(.4,fract(turn*12.0-uTime*.045));
        float glow=exp(-pow((r-.73)*34.0,2.0))*.12;
        float pool=max(0.0,1.0-r/.67)*.055;
        vec3 cyan=vec3(.25,.85,.78),pink=vec3(1.0,.22,.61),lime=vec3(.64,.94,.27);
        vec3 color=mix(cyan,mix(pink,lime,step(.5,turn)),.65*step(.65,fract(turn*4.0)));
        color=mix(color,lime,uBoost*.85);color=mix(color,vec3(1.0,.65,.2),uStun*.8);
        float alpha=clamp(fine*.5+arc*.75+sweep*.75+ticks*.65+inner*.3+glow+pool,0.0,.94);
        alpha*=1.0-min(uJump*.22,.65);
        color*=.85+.15*sin(uTime*(2.0+uSpeed*.13));
        gl_FragColor=vec4(color,alpha);
      }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), material);
  mesh.name = "NeonBoy / aro holografico"; mesh.rotation.x = -Math.PI / 2; mesh.position.y = .065; scene.add(mesh);
  return mesh;
}

export function updateKartAura(mesh, { position, heading, time, speed, boost, stunned, jump }) {
  mesh.position.set(position.x, .065, position.z); mesh.rotation.set(-Math.PI / 2, 0, -heading);
  const u = mesh.material.uniforms; u.uTime.value = time; u.uSpeed.value = Math.abs(speed);
  u.uBoost.value = boost ? 1 : 0; u.uStun.value = stunned ? 1 : 0; u.uJump.value = jump;
}
