import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createCityLighting, cityLightPath } from "./buenosAiresLighting.js";

// Same holographic scan, telemetry and travelling LEDs as Avenida 9 de Julio.
// Only the artwork and housing belong to chapter 16; city signs stay unchanged.
function displayTexture(title, subtitle) {
  const canvas = document.createElement("canvas"); canvas.width = 1024; canvas.height = 256;
  const c = canvas.getContext("2d");
  const outline = () => {
    c.beginPath(); c.moveTo(10, 36); c.lineTo(38, 8); c.lineTo(730, 8); c.lineTo(752, 25);
    c.lineTo(985, 25); c.lineTo(1014, 52); c.lineTo(1014, 218); c.lineTo(988, 246);
    c.lineTo(225, 246); c.lineTo(204, 230); c.lineTo(36, 230); c.lineTo(10, 204); c.closePath();
  };
  outline(); c.save(); c.clip();
  const glass = c.createLinearGradient(0, 0, 950, 256);
  glass.addColorStop(0, "rgba(7,24,36,.98)"); glass.addColorStop(.6, "rgba(12,29,46,.96)"); glass.addColorStop(1, "rgba(14,37,54,.85)");
  c.fillStyle = glass; c.fillRect(0, 0, 1024, 256);
  const bloom = c.createRadialGradient(850, 128, 8, 850, 128, 200);
  bloom.addColorStop(0, "#63e2ea28"); bloom.addColorStop(1, "#7c6bff00"); c.fillStyle = bloom; c.fillRect(0, 0, 1024, 256);
  c.strokeStyle = "#80dded0c"; c.lineWidth = 1;
  for (let x = 24; x < 1024; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke(); }
  for (let y = 16; y < 256; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(1024, y); c.stroke(); }
  c.strokeStyle = "#88d9e735";
  for (let i = 0; i < 4; i++) {
    c.beginPath(); c.moveTo(52, 192+i*5); c.lineTo(540+i*19, 192+i*5); c.lineTo(560+i*19, 174+i*5); c.lineTo(710, 174+i*5); c.stroke();
  }
  c.fillStyle = "#83cfdd"; c.font = "600 17px monospace"; c.fillText("NEXO / MEMORIA RESIDUAL", 56, 49);
  c.fillStyle = "#edfaff"; let fontSize = 64;
  do { c.font = `700 ${fontSize--}px sans-serif`; } while (c.measureText(title).width > 660 && fontSize > 26);
  c.fillText(title, 53, 128);
  c.fillStyle = "#9db8cc"; c.font = "20px monospace"; c.fillText(subtitle, 56, 165);
  c.fillStyle = "#a9a1df"; c.font = "13px monospace"; c.fillText("SEÑAL / 016", 798, 235);
  // Orb emblem replaces the city Obelisco. The animated radar is drawn by the shared shader.
  c.save(); c.translate(850, 128); c.strokeStyle = "#b2effa8a";
  for (let i = 0; i < 36; i++) {
    const a = i*Math.PI/18, r = i%3 ? 86 : 82;
    c.beginPath(); c.moveTo(Math.cos(a)*r, Math.sin(a)*r); c.lineTo(Math.cos(a)*90, Math.sin(a)*90); c.stroke();
  }
  c.lineWidth = 1.5;
  for (const angle of [-.7, .7, Math.PI/2]) { c.beginPath(); c.ellipse(0,0,42,17,angle,0,Math.PI*2); c.stroke(); }
  c.fillStyle = "#dcfbff"; c.beginPath(); c.arc(0,0,4,0,Math.PI*2); c.fill(); c.restore();
  c.restore(); outline(); c.strokeStyle = "#7ee8f29c"; c.lineWidth = 2; c.stroke();
  c.strokeStyle = "#d2fbff"; c.lineWidth = 3;
  for (const side of [0, 1]) {
    c.beginPath(); c.moveTo(side ? 984 : 44, side ? 244 : 10); c.lineTo(side ? 1012 : 12, side ? 215 : 39); c.lineTo(side ? 1012 : 12, side ? 174 : 82); c.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
  return texture;
}

export function createChapter16Signage(palette) {
  const lighting = createCityLighting(); let count = 0;
  const normal = new THREE.Vector3(0, 0, 1);
  return {
    get count() { return count; },
    update(clock) { lighting.time.value = clock; },
    add(parent, title, subtitle, x, y, z, width = 1.9) {
      const group = new THREE.Group(); group.name = `chapter16-hologram:${title}`;
      group.position.set(x, y, z); group.userData.chapter16KeepGroup = true; parent.add(group);
      const height = width/3.8, edge = height*.09, phase = count++*.83;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), lighting.screenMaterial(displayTexture(title, subtitle), { phase }));
      face.position.z = .035; face.renderOrder = 2; group.add(face);
      const hardware = [];
      const part = (w,h,d,px,py,pz) => {
        const geometry = new THREE.BoxGeometry(w,h,d); geometry.translate(px,py,pz); hardware.push(geometry);
      };
      part(width*.43, height*.13, .12, 0, -height*.68, 0);
      for (const side of [-1,1]) {
        part(width*.032, height*.2, .09, side*width*.51, side*height*.2, .01);
        // Two broken brackets with clipped corners, like the 9 de Julio displays.
        for (const v of [-1,1]) {
          const path = [[side*width*.25,v*(height*.5+edge),.06],
            [side*(width*.5-edge),v*(height*.5+edge),.06],
            [side*(width*.5+edge),v*(height*.5-edge),.06],
            [side*(width*.5+edge),v*height*.16,.06]];
          lighting.strip(group, cityLightPath(path), { radius: width*.0028, halo: true, ribbonNormal: normal, phase: phase+v });
        }
      }
      const housing = new THREE.Mesh(mergeGeometries(hardware), palette.dark); hardware.forEach(g => g.dispose()); group.add(housing);
      lighting.strip(group, cityLightPath([[-width*.19,-height*.68,.067],[width*.19,-height*.68,.067]]), {radius:width*.003, ribbonNormal:normal,phase});
      // Finalize per sign so its circuits stay attached to the moving memory island.
      lighting.finalize(group);
      const beam = new THREE.BufferGeometry();
      beam.setAttribute("position", new THREE.Float32BufferAttribute([
        -width*.17,-height*.61,.015, width*.17,-height*.61,.015,
        width*.43,-height*.38,.015, -width*.43,-height*.38,.015,
      ],3));
      beam.setAttribute("uv", new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2)); beam.setIndex([0,1,2,0,2,3]);
      group.add(new THREE.Mesh(beam, lighting.projectionMaterial()));
      return group;
    },
  };
}
