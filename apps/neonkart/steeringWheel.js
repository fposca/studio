import * as THREE from "three";

// Small, deterministic PBR textures; no downloaded assets or per-frame textures.
export function wheelTextures() {
  const grain = document.createElement("canvas"); grain.width = grain.height = 256;
  const c = grain.getContext("2d"), pixels = c.createImageData(256, 256);
  let seed = 5137;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const value = 105 + (seed >>> 25);
    pixels.data.set([value, value, value, 255], i);
  }
  c.putImageData(pixels, 0, 0);
  c.strokeStyle = "#535353"; c.lineWidth = .65;
  for (let y = 3; y < 256; y += 6) for (let x = 3; x < 256; x += 7) {
    c.beginPath(); c.ellipse(x + (y % 4), y, 1.3, .7, y * .9, 0, Math.PI * 2); c.stroke();
  }
  const leather = new THREE.CanvasTexture(grain);
  leather.wrapS = leather.wrapT = THREE.RepeatWrapping; leather.repeat.set(5, 1);
  const brush = document.createElement("canvas"); brush.width = brush.height = 128;
  const b = brush.getContext("2d"); b.fillStyle = "#a6adb2"; b.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y++) {
    b.fillStyle = `rgba(28,37,45,${.08 + (y * 17 % 13) / 100})`; b.fillRect(0, y, 128, .6);
  }
  const metal = new THREE.CanvasTexture(brush); metal.colorSpace = THREE.SRGBColorSpace;
  return { leather, metal };
}

export function buildSteeringWheel({ leather, alloy, carbon, dark, cyan, thread, fastener }) {
  const wheel = new THREE.Group(); wheel.name = "Animated steering wheel";
  const mesh = (geometry, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); wheel.add(m); return m;
  };
  const ringPoint = angle => new THREE.Vector3(.282 * Math.cos(angle), Math.max(-.242, .282 * Math.sin(angle)), 0);
  // Contoured D-shaped leather rim, thicker at the two hand grips.
  const vertices = [], uv = [], indices = [], segments = 112, radial = 16;
  for (let i = 0; i <= segments; i++) {
    const a = i / segments * Math.PI * 2, p = ringPoint(a);
    const radius = .029 + .013 * Math.pow(Math.abs(Math.cos(a)), 6);
    for (let j = 0; j <= radial; j++) {
      const b = j / radial * Math.PI * 2;
      vertices.push(p.x + Math.cos(a) * Math.cos(b) * radius, p.y + Math.sin(a) * Math.cos(b) * radius, Math.sin(b) * radius * .87);
      uv.push(i / segments, j / radial);
      if (i < segments && j < radial) {
        const k = i * (radial + 1) + j;
        indices.push(k, k + radial + 1, k + 1, k + 1, k + radial + 1, k + radial + 2);
      }
    }
  }
  const rim = new THREE.BufferGeometry(); rim.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  rim.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); rim.setIndex(indices); rim.computeVertexNormals();
  mesh(rim, leather);
  // Cross stitches follow the front seam instead of oversized metallic tick marks.
  for (let i = 0; i < 120; i++) {
    const a = i / 120 * Math.PI * 2, p = ringPoint(a).multiplyScalar(.96);
    for (const side of [-1, 1]) {
      const stitch = mesh(new THREE.BoxGeometry(.008, .0015, .0014), thread, p.x, p.y, .029);
      stitch.rotation.z = a + side * .55;
    }
  }
  // Beveled alloy spokes with real cutouts and a carbon insert.
  for (const a of [0, 2.08, -2.08]) {
    const shape = new THREE.Shape();
    shape.moveTo(-.062, -.055); shape.lineTo(.062, -.055); shape.lineTo(.04, -.233);
    shape.quadraticCurveTo(0, -.25, -.04, -.233); shape.closePath();
    const hole = new THREE.Path(); hole.absellipse(0, -.16, .014, .039, 0, Math.PI * 2, true); shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth: .018, bevelEnabled: true, bevelThickness: .003, bevelSize: .003, bevelSegments: 3, steps: 1, curveSegments: 12 });
    const spoke = mesh(g, alloy, 0, 0, -.012); spoke.rotation.z = a;
  }
  for (const side of [-1, 1]) {
    const paddle = mesh(new THREE.BoxGeometry(.055, .15, .016), carbon, side * .19, -.02, -.055); paddle.rotation.z = -side * .12;
    // Thumb rests, beveled switch housings and tactile grooves in the grips.
    const rest = mesh(new THREE.SphereGeometry(.036, 16, 10), leather, side * .253, .074, .006); rest.scale.set(.75, 1, .65);
    const housing = mesh(new THREE.CylinderGeometry(.027, .031, .017, 24), dark, side * .14, .052, .027); housing.rotation.x = Math.PI / 2;
    mesh(new THREE.RingGeometry(.018, .0195, 24), cyan, side * .14, .052, .037);
    const button = mesh(new THREE.CylinderGeometry(.017, .017, .008, 24), alloy, side * .14, .052, .04); button.rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(.009, .0012, .0008), thread, side * .14, .047 + i * .005, .045);
    for (let i = 0; i < 5; i++) {
      const grip = mesh(new THREE.BoxGeometry(.023, .0015, .001), dark, side * (.278 - i * .001), -.03 + i * .014, .035);
      grip.rotation.z = side * .2;
    }
  }
  const cylinder = (r1, r2, depth, z, material, sides = 48) => {
    const m = mesh(new THREE.CylinderGeometry(r1, r2, depth, sides), material, 0, 0, z); m.rotation.x = Math.PI / 2; return m;
  };
  cylinder(.105, .115, .038, .014, alloy);
  cylinder(.096, .096, .018, .043, carbon);
  cylinder(.064, .068, .01, .058, dark);
  mesh(new THREE.RingGeometry(.060, .062, 48), alloy, 0, 0, .064);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const bolt = mesh(new THREE.CylinderGeometry(.0075, .008, .004, 6), fastener, Math.sin(a) * .083, Math.cos(a) * .083, .055); bolt.rotation.x = Math.PI / 2;
    mesh(new THREE.CircleGeometry(.003, 6), dark, bolt.position.x, bolt.position.y, .058);
  }
  // Narrow 12 o'clock marker and an etched, softly illuminated NeonBoy badge.
  mesh(new THREE.BoxGeometry(.012, .052, .061), cyan, 0, .282, 0);
  for (const x of [-.022, .022]) for (const angle of [-.65, .65]) {
    const eye = mesh(new THREE.BoxGeometry(.004, .023, .001), cyan, x, .013, .065); eye.rotation.z = angle;
  }
  const smile = mesh(new THREE.TorusGeometry(.031, .0018, 6, 24, Math.PI), cyan, 0, -.007, .065); smile.rotation.z = Math.PI;
  return wheel;
}
