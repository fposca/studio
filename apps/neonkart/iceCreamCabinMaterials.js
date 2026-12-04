import * as THREE from "three";
import { iceCreamSurfaceMaps } from "./iceCreamSurfaceMaps.js";

// The cabin uses a handful of shared maps; lettering stays sharp without per-part textures.
export function iceCreamCabinMaterials(renderer) {
  const { textures, surfaces, ready } = iceCreamSurfaceMaps(renderer);
  const atlas = document.createElement("canvas"); atlas.width = 2048; atlas.height = 1024;
  const c = atlas.getContext("2d");
  const titles = [
    ["NEON CREAM", "HELADOS SOBRE RUEDAS"], ["CONSERVACIÓN", "CADENA DE FRÍO / -18 °C"],
    ["CLIMA", "AIRE / CABINA"], ["SERVICIO", "FRÍO · LUCES · MÚSICA"],
    ["HECHO PARA DISFRUTAR", "FRUTILLA / VAINILLA / CHOCOLATE"], ["NC / 07", "NEONKART · EDICIÓN HELADERÍA"],
    ["NO OLVIDES SONREÍR", "EL MEJOR SABOR ES GANAR"], ["NEON CREAM", "ARTESANAL · DESDE 2049"],
  ];
  titles.forEach(([title, subtitle], i) => {
    const x = i % 4 * 512, y = Math.floor(i / 4) * 256;
    c.fillStyle = i === 0 || i === 7 ? "#fcd9e8" : "#e6dcd5";
    c.textAlign = "center"; c.font = `700 ${title.length > 18 ? 28 : 42}px sans-serif`;
    c.fillText(title, x + 256, y + 118);
    c.fillStyle = "#be9ba8"; c.font = "600 18px sans-serif"; c.fillText(subtitle, x + 256, y + 158);
    c.fillStyle = "#e670a2"; c.fillRect(x + 196, y + 187, 120, 3);
  });
  // Two white-on-ink precision dial faces, including minor ticks and warning sectors.
  for (let index = 0; index < 2; index++) {
    const x = index * 512 + 256, y = 768, radius = 215;
    c.fillStyle = "#111e24"; c.beginPath(); c.arc(x, y, 247, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#8ba6ae"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 237, 0, Math.PI * 2); c.stroke();
    for (let tick = 0; tick <= 40; tick++) {
      const a = (-225 + tick * 6.75) * Math.PI / 180;
      const major = tick % 5 === 0;
      c.strokeStyle = tick > 32 ? "#f29bbd" : "#e3eee9"; c.lineWidth = major ? 5 : 2;
      c.beginPath(); c.moveTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
      c.lineTo(x + Math.cos(a) * (radius - (major ? 25 : 12)), y + Math.sin(a) * (radius - (major ? 25 : 12))); c.stroke();
      if (major) {
        c.font = "500 30px sans-serif"; c.textAlign = "center";
        c.fillStyle = tick > 32 ? "#f29bbd" : "#e3eee9";
        c.fillText(String(index ? tick / 5 : tick * 4), x + Math.cos(a) * 163, y + Math.sin(a) * 163 + 10);
      }
    }
    c.textAlign = "center"; c.font = "600 22px sans-serif"; c.fillStyle = "#a0c8cb";
    c.fillText(index ? "RPM × 1000" : "KM/H", x, y + 94);
    c.font = "600 16px sans-serif"; c.fillStyle = "#d698b0"; c.fillText("NEON CREAM", x, y + 125);
  }
  textures.atlas = new THREE.CanvasTexture(atlas);
  textures.atlas.colorSpace = THREE.SRGBColorSpace;
  textures.atlas.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const e = document.createElement("canvas"); e.width = 512; e.height = 256;
  const ec = e.getContext("2d"), sky = ec.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, "#a9d4e0"); sky.addColorStop(.44, "#d0e4e5"); sky.addColorStop(.5, "#526773");
  sky.addColorStop(.64, "#2a3039"); sky.addColorStop(1, "#18191e");
  ec.fillStyle = sky; ec.fillRect(0, 0, 512, 256);
  ec.fillStyle = "#fef7e8"; ec.fillRect(18, 34, 90, 72); ec.fillRect(280, 39, 110, 68);
  ec.fillStyle = "#675363"; ec.fillRect(110, 150, 180, 10);
  const env = new THREE.CanvasTexture(e); env.colorSpace = THREE.SRGBColorSpace; env.mapping = THREE.EquirectangularReflectionMapping;
  const generator = new THREE.PMREMGenerator(renderer), environment = generator.fromEquirectangular(env);
  generator.dispose(); env.dispose();
  const physical = options => new THREE.MeshPhysicalMaterial({ envMap: environment.texture, envMapIntensity: .55, ...options });
  const materials = {
    cream: physical({ ...surfaces.paint, color: 0xd8cbb4, roughness: .44, metalness: .12, clearcoat: .55, clearcoatRoughness: .3 }),
    pink: physical({ ...surfaces.paint, color: 0xa53666, roughness: .4, metalness: .15, clearcoat: .65, clearcoatRoughness: .28 }),
    pad: physical({ ...surfaces.plastic, color: 0x41494d, normalScale: new THREE.Vector2(.65, .65), roughness: 1, metalness: 0 }),
    leather: physical({ ...surfaces.leather, color: 0x383a3d, normalScale: new THREE.Vector2(.65, .65), roughness: .9, clearcoat: .12, clearcoatRoughness: .65 }),
    upholstery: physical({ ...surfaces.leather, color: 0xb4788e, normalScale: new THREE.Vector2(.55, .55), roughness: .95, clearcoat: .08, clearcoatRoughness: .7 }),
    chrome: physical({ ...surfaces.steel, color: 0xc3c8ca, normalScale: new THREE.Vector2(.18, .18), roughness: .6, metalness: .92, clearcoat: .3, envMapIntensity: .85 }),
    brushed: physical({ ...surfaces.steel, color: 0x777f85, normalScale: new THREE.Vector2(.3, .3), roughness: .9, metalness: .86, envMapIntensity: .7 }),
    rubber: physical({ ...surfaces.plastic, color: 0x141a1c, normalScale: new THREE.Vector2(.4, .4), roughness: 1 }),
    floor: physical({ ...surfaces.floor, color: 0x31383c, roughness: 1 }),
    cloth: physical({ ...surfaces.cloth, color: 0x9c9c91, roughness: 1 }),
    speaker: physical({ ...surfaces.cloth, color: 0x151c20, roughness: 1 }),
    waffle: physical({ ...surfaces.leather, color: 0xb88846, normalScale: new THREE.Vector2(.35, .35), roughness: 1 }),
    thread: physical({ color: 0xd6b4bb, roughness: .95 }),
    glass: physical({ color: 0x9babaf, roughness: .065, metalness: 1, envMapIntensity: .85 }),
    dialGlass: physical({ color: 0x9ac1cb, transparent: true, opacity: .09, roughness: .13, metalness: .25, depthWrite: false }),
    mint: new THREE.MeshBasicMaterial({ color: 0x98dacb, toneMapped: false }),
    rose: new THREE.MeshBasicMaterial({ color: 0xf3a7c8, toneMapped: false }),
    atlas: new THREE.MeshBasicMaterial({ map: textures.atlas, transparent: true, alphaTest: .04, depthWrite: false, toneMapped: false }),
  };
  // UV density is meters, so a broad dashboard and a small switch have the same grain.
  for (const [name, density] of Object.entries({ cream: 2, pink: 2, pad: 1.7, leather: 2, upholstery: 1.7, chrome: 1.4, brushed: 1.4, rubber: 2.5, floor: 3, cloth: 2, speaker: 4 })) materials[name].userData.cabinDensity = density;
  return { textures, materials, environment, ready };
}
