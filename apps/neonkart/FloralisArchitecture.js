import * as THREE from 'three';

// Architectural details share the scenery's spatial batches, including side facades.
function stoneCourses(canvas, tone) {
  return canvas(768, 256, (c, w, h) => {
    c.fillStyle = tone; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) for (let col = -1; col < 7; col++) {
      const x = col * 128 + row % 2 * 64, y = row * 64;
      c.fillStyle = `rgba(35,31,25,${.015 + .035 * (1 + Math.sin(col * 71 + row * 29))})`;
      c.fillRect(x, y, 128, 64);
      c.strokeStyle = '#625c5133'; c.lineWidth = 2; c.strokeRect(x, y, 128, 64);
      c.fillStyle = '#fff9e827'; c.fillRect(x + 2, y + 2, 124, 1.5);
    }
    for (let i = 0; i < 16000; i++) {
      c.fillStyle = i % 2 ? '#ffffff0e' : '#3b342614';
      c.fillRect(i * 73.13 % w, i * 43.71 % h, 1.4, 1.4);
    }
    for (let i = 0; i < 45; i++) {
      const x = i * 137.7 % w, gradient = c.createLinearGradient(0, 0, 0, h);
      gradient.addColorStop(0, '#403c3115'); gradient.addColorStop(1, '#403c3100');
      c.fillStyle = gradient; c.fillRect(x, 0, 2 + i % 5, h);
    }
  });
}

function windowMaterials(canvas, mat) {
  const variant = 0;
  const material = mat(new THREE.MeshStandardMaterial({
    map: canvas(256, 512, (c, w, h) => {
      const glass = c.createLinearGradient(0, 0, w, h);
      glass.addColorStop(0, ['#8aabb5', '#a0b7b5', '#536e7a'][variant]);
      glass.addColorStop(.4, '#527184'); glass.addColorStop(1, '#29363c');
      c.fillStyle = glass; c.fillRect(0, 0, w, h);
      c.fillStyle = '#121c2780'; c.fillRect(8, 290, w - 16, 212);
      c.fillStyle = ['#b3ad9466', '#ced1bd44', '#55606b66'][variant];
      c.fillRect(10, 8, variant === 1 ? 115 : 45, h - 15); c.fillRect(w - 48, 8, 38, h - 15);
      c.fillStyle = '#b6d9e326'; c.beginPath(); c.moveTo(0, 65); c.lineTo(w, 190); c.lineTo(w, 220); c.lineTo(0, 95); c.fill();
      c.strokeStyle = '#b5c1bc'; c.lineWidth = 10; c.strokeRect(4, 4, w - 8, h - 8);
      c.fillStyle = '#d6ddd126'; c.fillRect(14, 14, 4, h - 28);
    }), color: 0xd3dfdf, metalness: .25, roughness: .47,
  }));
  material.emissive.setHex(0xffd89b); material.emissiveIntensity = 1.15; material.emissiveMap = material.map;
  // Vary lit apartments per instance without extra materials or draw calls.
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float windowLight;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      windowLight=.35;
      #ifdef USE_INSTANCING
        windowLight=step(.48,fract(sin(dot(instanceMatrix[3].xyz,vec3(12.9898,78.233,31.17)))*43758.5453));
      #endif`);
    shader.fragmentShader = 'varying float windowLight;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= windowLight;');
  };
  material.customProgramCacheKey = () => 'floralis-night-windows';
  return [material, material, material];
}

function buildingFrame(instanceMatrix, box, plane) {
  const transform = new THREE.Matrix4(), object = new THREE.Object3D(), combined = new THREE.Matrix4();
  return {
    begin(x, z, angle = 0) { transform.makeRotationY(angle); transform.setPosition(x, 0, z); },
    put(g, m, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
      object.position.set(x, y, z); object.rotation.set(rx, ry, rz); object.scale.set(w, h, d); object.updateMatrix();
      instanceMatrix(g, m, combined.multiplyMatrices(transform, object.matrix));
    },
    block(m, x, y, z, w, h, d) { this.put(box, m, x, y, z, w, h, d); },
    panel(m, x, y, z, w, h) { this.put(plane, m, x, y, z, w, h, 1); },
  };
}

export function buildFloralisSkyline({ instanceMatrix, box, plane, cylinder, cone, foliage, stone, dark, steel, canvas, mat }) {
  const facade = ['#c4bbab', '#b5c0bd', '#bca894', '#c6c4b8'].map((tone, index) => {
    const map = stoneCourses(canvas, tone);
    return mat(new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .035, roughness: .91, color: [0xb9b3a8,0xa4b5b7,0xc2b29f,0xaeb5b0][index] }));
  });
  const glass = windowMaterials(canvas, mat);
  const trim = mat(new THREE.MeshStandardMaterial({ color: 0xccc7b7, roughness: .86 }));
  const iron = mat(new THREE.MeshStandardMaterial({ color: 0x485455, metalness: .35, roughness: .65 }));
  const green = mat(new THREE.MeshStandardMaterial({ color: 0x42644b, roughness: .95 }));
  const awning = mat(new THREE.MeshStandardMaterial({ color: 0x55736d, roughness: .92 }));
  const ac = mat(new THREE.MeshStandardMaterial({ color: 0xa6aaa1, roughness: .8, map: canvas(256, 256, (c, w, h) => {
    c.fillStyle = '#c4c8be'; c.fillRect(0, 0, w, h); c.fillStyle = '#566365';
    for (let y = 40; y < 220; y += 13) c.fillRect(20, y, 210, 5);
    c.fillStyle = '#3a484a'; c.fillRect(195, 15, 30, 11);
  }) }));
  const f = buildingFrame(instanceMatrix, box, plane);
  const block = (...args) => f.block(...args);

  function window(x, y, z, type, balcony, detailed, width = 2.1) {
    // Side windows use their painted frames; railings and full reveals face the course.
    if (!detailed) {
      f.panel(glass[type % 3], x, y, z + .06, width + .22, 2.75);
      block(trim, x, y - 1.43, z + .2, width + .52, .16, .4);
      return;
    }
    block(dark, x, y, z + .04, width + .38, 2.85, .14);
    f.panel(glass[type % 3], x, y, z + .13, width, 2.52);
    for (const side of [-1, 1]) block(trim, x + side * (width / 2 + .09), y, z + .19, .12, 2.95, .3);
    block(iron, x, y, z + .18, .055, 2.55, .1);
    block(iron, x, y + .22, z + .19, width, .06, .1);
    block(trim, x, y + 1.45, z + .18, width + .52, .18, .36);
    block(trim, x, y - 1.43, z + .32, width + .65, .18, .68);
    if (!balcony) return;
    const base = y - 1.35, bw = width + .95;
    block(stone, x, base - .13, z + .86, bw, .23, 1.65);
    block(iron, x, base + 1.06, z + 1.65, bw, .075, .075);
    block(iron, x, base + .24, z + 1.65, bw, .06, .06);
    for (let j = -3; j <= 3; j++) block(iron, x + j * (bw - .15) / 6, base + .64, z + 1.65, .045, .85, .05);
    for (const side of [-1, 1]) block(iron, x + side * bw / 2, base + 1.06, z + .88, .065, .065, 1.5);
    if (type % 4 === 0) {
      block(awning, x + .4, base + .16, z + 1.1, 1.05, .28, .44);
      f.put(foliage, green, x + .4, base + .41, z + 1.1, .64, .25, .3);
    }
  }

  for (let i = 0; i < 18; i++) {
    const x = -237 + i * 25.4, z = -264 - i % 4 * 8;
    const w = 20 + i % 3 * 1.3, d = 18 + i % 4 * 2, floors = 6 + i * 5 % 7;
    const h = 4.1 + floors * 3.65, body = facade[i % facade.length];
    f.begin(x, z);
    block(stone, 0, 1.85, 0, w + .1, 3.7, d);
    for (let story = 0; story < floors; story++) {
      const y = 4.1 + story * 3.65;
      block(body, 0, y + 1.8, 0, w, 3.65, d);
      if (i % 3 !== 1 || story % 3 === 0) block(trim, 0, y, 0, w + .38, .18, d + .38);
    }
    for (const [y, extra, height] of [[3.85, .55, .38], [h + .12, .6, .36], [h + .46, 1.05, .22]])
      block(trim, 0, y, 0, w + extra, height, d + extra);
    block(dark, 0, h + .58, 0, w - .5, .16, d - .5);
    for (const side of [-1, 1]) {
      block(body, side * (w / 2 - .13), h + 1.04, 0, .32, .92, d);
      block(body, 0, h + 1.04, side * (d / 2 - .13), w, .92, .32);
      block(trim, 0, h + 1.54, side * (d / 2 - .13), w + .2, .16, .5);
    }
    block(body, -w * .15, h + 2.15, -d * .12, w * .56, 3.1, d * .48);
    block(trim, -w * .15, h + 3.78, -d * .12, w * .59, .24, d * .51);
    block(glass[1], -w * .15, h + 2.2, d * .12 + .04, w * .39, 1.65, .09);
    f.put(cylinder, dark, w * .31, h + 1.6, -d * .3, 1.1, 2.05, 1.1);
    f.put(cone, iron, w * .31, h + 2.76, -d * .3, 1.18, .34, 1.18);
    block(ac, -w * .31, h + 1.06, d * .27, 2.4, .9, 1.4);
    block(iron, w * .23, h + 4, d * .12, .08, 5.4, .08);
    for (const y of [h + 5.3, h + 6]) block(iron, w * .23, y, d * .12, 2.4, .045, .045);

    for (const face of [0, 1, 3]) {
      const angle = face * Math.PI / 2, width = face % 2 ? d : w, depth = face % 2 ? w : d;
      f.begin(x, z, angle);
      for (let j = 0; j < 4; j++) {
        const xx = (j - 1.5) * width / 4;
        block(dark, xx, 2, depth / 2 + .06, width / 4 - .8, 2.9, .12);
        f.panel(glass[(i + j) % 3], xx, 2, depth / 2 + .15, width / 4 - 1.03, 2.62);
        block(trim, xx + width / 8, 2, depth / 2 + .2, .23, 3.75, .36);
      }
      for (let floor = 0; floor < floors; floor++) for (let j = 0; j < 3; j++) {
        const xx = (j - 1) * width * .305, y = 5.9 + floor * 3.65;
        window(xx, y, depth / 2, i + j + floor, face === 0 && i % 3 !== 2 && j !== 1, face === 0);
        if (face === 0 && i % 3 === 2 && floor % 2 === 0) {
          f.put(box, awning, xx, y + 1.44, depth / 2 + .65, 2.8, .12, 1.3, .17);
          block(awning, xx, y + 1.28, depth / 2 + 1.25, 2.8, .32, .06);
        }
        if (face % 2 && (floor + j + i) % 5 === 0) block(ac, xx + 1.55, y - .55, depth / 2 + .32, .8, .65, .5);
      }
      for (const side of [-1, 1]) block(trim, side * (width / 2 - .18), h / 2 + 1.8, depth / 2 + .13, .35, h - 3.6, .3);
    }
  }
}

export function buildLawFaculty({ geo, instance, instanceMatrix, block, beam, mesh, box, plane, cylinder, stone, marble, dark, steel, green, canvas, mat }) {
  const z = -181, glass = windowMaterials(canvas, mat);
  const limestone = stoneCourses(canvas, '#c7bdac');
  const wall = mat(new THREE.MeshStandardMaterial({ map: limestone, bumpMap: limestone, bumpScale: .025, roughness: .9 }));
  const bronze = mat(new THREE.MeshStandardMaterial({ color: 0x73664c, metalness: .54, roughness: .57 }));
  const recess = mat(new THREE.MeshStandardMaterial({ color: 0x575956, roughness: 1 }));
  // Repeated masonry courses prevent a single stretched texture across the whole monument.
  for (let row = 0; row < 7; row++) for (let bay = 0; bay < 10; bay++)
    block(wall, (bay - 4.5) * 14, 2 + row * 4, -208, 14, 4, 46);
  block(marble, 0, 2.35, z, 148, 4.7, 15);
  block(recess, 0, 15.4, z + .4, 119, 20.5, .25);
  for (let stair = 0; stair < 16; stair++) {
    const front = -158.5 - stair * 1.12, y = .15 + stair * .28, width = 145 - stair * .65;
    block(stone, 0, y / 2, front, width, y, 1.16);
    block(marble, 0, y + .055, front + .46, width, .11, .18);
    // Expansion joints are visible along the large stone treads.
    for (let x = -60; x <= 60; x += 12) block(recess, x, y + .012, front, .022, .012, .95);
  }
  for (const side of [-1, 1]) {
    block(stone, side * 71.8, 2.75, -171, 3.1, 5.5, 24);
    block(marble, side * 71.8, 5.55, -171, 3.45, .24, 24.5);
    for (let course = 0; course < 7; course++) block(recess, side * 73.37, .58 + course * .71, -171, .018, .025, 23.6);
    for (const railX of [34, 64]) {
      const x = side * railX;
      beam(bronze, new THREE.Vector3(x, 1.16, -157.8), new THREE.Vector3(x, 5.7, -176), .07);
      for (let step = 0; step < 5; step++) block(bronze, x, .62 + step * 1.1, -158.5 - step * 4.4, .055, 1.08, .055);
    }
  }
  for (const [y, width, height, depth] of [[25.2,142,1.7,15.5],[26.4,145,.6,16.2],[27.1,147,.7,17],[27.75,149,.32,17.7],[28.2,147,.55,16.6]])
    block(y % 1 > .15 ? stone : marble, 0, y, z + 1, width, height, depth);
  const shaft = geo(new THREE.CylinderGeometry(.97, 1.14, 19.1, 64));
  const points = shaft.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), zz = points.getZ(i), radius = 1 - .04 * (1 + Math.cos(Math.atan2(zz, x) * 16));
    points.setXYZ(i, x * radius, points.getY(i), zz * radius);
  }
  shaft.computeVertexNormals(); shaft.userData.castShadow = true;
  for (let j = 0; j < 18; j++) {
    const x = (j - 8.5) * 6.25;
    instance(shaft, marble, x, 14.5, z + 8, 1, 1, 1);
    for (const [y, r, h] of [[4.78,1.36,.24],[5.04,1.2,.16],[23.86,1.19,.24],[24.08,1.4,.21]])
      instance(cylinder, stone, x, y, z + 8, r, h, r);
    block(marble, x, 4.57, z + 8, 2.85, .23, 2.85);
    block(marble, x, 24.25, z + 8, 2.9, .42, 2.8);
    block(stone, x, 24.61, z + 8, 3.18, .3, 3.1);
    block(marble, x + 3.1, 14.9, z + .82, .9, 19.3, .45);
    block(bronze, x, 7.3, z + .8, 3.75, 5.6, .27);
    for (const dx of [-.92,.92]) {
      instance(plane, glass[j % 3], x + dx, 7.4, z + .96, 1.65, 5.15, 1);
      instance(plane, glass[(j + 1) % 3], x + dx, 17.2, z + .96, 1.65, 7, 1);
      block(bronze, x + dx, 7.4, z + 1.02, .055, 5.2, .1);
      for (const y of [5.1,7,9.9,14.1,17.2,20.4]) block(bronze, x + dx, y, z + 1.03, 1.66, .08, .1);
      block(bronze, x + dx * .18, 6.9, z + 1.13, .06, .7, .1);
    }
    block(marble, x, 11.3, z + .93, 4.25, .42, .62);
    block(marble, x, 21.15, z + .93, 4.5, .32, .62);
    block(stone, x, 4.65, z + 1.08, 4.3, .18, .8);
  }
  const f = buildingFrame(instanceMatrix, box, plane);
  for (const side of [-1, 1]) {
    f.begin(side * 70.08, -208, side * Math.PI / 2);
    for (let j = 0; j < 10; j++) {
      const xx = (j - 4.5) * 4.35;
      f.block(marble, xx + 2, 14.5, .14, .44, 25.5, .4);
      for (const y of [7.3,12.3,17.3,22.3]) {
        f.block(recess, xx, y, .13, 2.7, 3.65, .13);
        f.panel(glass[j % 3], xx, y, .22, 2.28, 3.2);
        for (const dx of [-1.27,1.27]) f.block(stone, xx + dx, y, .32, .14, 3.72, .42);
        f.block(bronze, xx, y, .31, .07, 3.22, .13);
        f.block(bronze, xx, y + .16, .31, 2.3, .07, .13);
        f.block(marble, xx, y - 1.83, .43, 2.95, .22, .74);
        f.put(box, green, xx, y + 1.72, .89, 2.88, .09, 1.55, .16);
        f.block(green, xx, y + 1.49, 1.62, 2.88, .33, .07);
        for (const dx of [-1.18,1.18]) f.block(bronze, xx + dx, y + 1.15, .86, .055, .7, .055);
      }
    }
    for (const y of [4.9,9.8,14.8,19.8,25.5,27.8]) f.block(marble, 0, y, .25, 46.8, .26, .65);
  }
  for (let i = 0; i < 60; i++) {
    block(marble, -69 + i * 2.34, 26.9, z + 9.5, .48, .45, .5);
    if (i % 2 === 0) for (const dx of [-.25,0,.25]) block(stone, -69 + i * 2.34 + dx, 25.9, z + 8.96, .09, .66, .14);
  }
  // Roof parapet and clerestory are visible when the camera swings around the monument.
  for (const side of [-1,1]) {
    block(stone, side * 69.6, 28.75, -208, .8, 1.5, 46);
    block(marble, side * 69.6, 29.54, -208, 1.12, .2, 46.4);
    block(stone, 0, 28.75, -208 + side * 22.6, 139.5, 1.5, .8);
  }
  block(stone, 0, 29.5, -211, 87, 3, 20);
  block(marble, 0, 31.13, -211, 88, .32, 21);
  for (let i = 0; i < 18; i++) block(glass[2], (i - 8.5) * 4.55, 29.65, -200.94, 3.45, 1.6, .12);
  const map = canvas(2048, 160, (c, w, h) => {
    c.fillStyle = '#c9c0ad'; c.fillRect(0,0,w,h); c.textAlign = 'center';
    c.shadowColor = '#fff6d9'; c.shadowOffsetY = 2; c.shadowBlur = 0;
    c.fillStyle = '#736a59'; c.font = '48px Georgia'; c.fillText('UNIVERSIDAD DE BUENOS AIRES',w/2,58);
    c.fillStyle = '#514b40'; c.font = 'bold 65px Georgia'; c.fillText('FACULTAD DE DERECHO',w/2,130);
  });
  const sign = mesh(plane, mat(new THREE.MeshStandardMaterial({map,roughness:.93})), 'Facultad / inscripción tallada');
  sign.position.set(0,25.35,z+9.02); sign.scale.set(49,2.2,1);
}
