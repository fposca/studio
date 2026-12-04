import * as THREE from 'three';

// Physical trim stays below the windshield. Shared materials are batched by the cabin.
export function iceCreamCabinDetails(cabin, h) {
  const { mesh, box, round, rod, ring, disk, decal, screw, materials: m } = h;
  cabin.buildParent = cabin.dashboard;

  // Stitched dash lip and an inset brushed-steel fascia with narrow shadow gaps.
  round(3.45, .072, .018, 0, 1.367, -.881, m.rubber, .006);
  round(3.42, .052, .019, 0, 1.371, -.867, m.brushed, .005);
  rod([-1.72, 1.514, -.921], [1.72, 1.514, -.921], .007, m.leather);
  for (let x = -1.68; x < 1.69; x += .031) {
    rod([x, 1.534, -.928], [x + .014, 1.534, -.928], .0015, m.thread);
    rod([x + .007, 1.534, -.95], [x + .021, 1.534, -.95], .0015, m.thread);
  }
  for (const x of [-1.11, .14, .96]) rod([x, 1.535, -1.61], [x, 1.535, -.982], .002, m.rubber);

  // Instrument hood, recessed rings, glass covers and a stamped serial plate.
  round(1.225, .052, .32, -.48, 1.845, -1.25, m.leather, .023);
  round(1.155, .025, .012, -.48, 1.81, -1.083, m.rubber, .004);
  for (const x of [-.83, -.13]) {
    ring(.151, .009, x, 1.67, -1.107, m.rubber);
    ring(.143, .004, x, 1.67, -1.079, m.brushed);
    mesh(new THREE.CircleGeometry(.137, 64), m.dialGlass, x, 1.67, -1.074);
  }
  round(.35, .186, .012, -.48, 1.735, -1.107, m.rubber, .012);
  round(.46, .045, .009, -.48, 1.441, -1.107, m.brushed, .003);
  decal(5, .35, .17, -.48, 1.428, -1.098);
  for (const x of [-.688, -.272]) screw(x, 1.44, -1.095);
  for (const x of [-1.59, -1.19, 1.21, 1.64]) screw(x, 1.365, -.852);

  // Service switches gain engraved labels and a separate hazard button.
  decal(3, .42, .10, .48, 1.092, -.813);
  round(.115, .082, .018, -.012, 1.234, -.865, m.rubber, .006);
  round(.086, .059, .021, -.012, 1.234, -.85, m.pink, .006);
  const triangle = new THREE.Shape(); triangle.moveTo(0, .015); triangle.lineTo(-.017, -.013); triangle.lineTo(.017, -.013); triangle.closePath();
  const hole = new THREE.Path(); hole.moveTo(0, .009); hole.lineTo(.009, -.008); hole.lineTo(-.009, -.008); hole.closePath(); triangle.holes.push(hole);
  mesh(new THREE.ShapeGeometry(triangle), m.thread, -.012, 1.234, -.838);
  for (const x of [.3, .48, .66]) for (let i = 0; i < 13; i++) {
    const a = (-215 + i * 20) * Math.PI / 180;
    const mark = box(.002, i % 3 ? .006 : .011, .001, x + Math.cos(a) * .061, 1.185 + Math.sin(a) * .061, -.838, m.thread); mark.rotation.z = a - Math.PI / 2;
  }
  for (const x of [.207, .753]) for (const y of [1.095, 1.535]) screw(x, y, -.843);

  // Passenger fascia: recessed glovebox, seam, lock, and a compact service badge.
  round(.64, .008, .006, 1.18, .962, -.87, m.rubber, .002);
  disk(.014, .008, 1.36, 1.123, -.862, m.brushed);
  box(.012, .002, .002, 1.36, 1.123, -.857, m.rubber);
  round(.75, .20, .01, 1.17, 1.59, -1.238, m.rubber, .007);
  for (const x of [.835, 1.505]) screw(x, 1.59, -1.197);

  // Lidded paper cup in a recessed holder, safely to the passenger side.
  ring(.083, .012, 1.5, 1.545, -1.36, m.rubber).rotation.x = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(.067, .049, .17, 32), m.cream, 1.5, 1.635, -1.36);
  mesh(new THREE.CylinderGeometry(.07, .068, .022, 32), m.rubber, 1.5, 1.728, -1.36);
  mesh(new THREE.CylinderGeometry(.061, .056, .062, 32), m.pink, 1.5, 1.626, -1.36);
  cabin.buildParent = cabin.root;

  // Thumb pads, column stalks and a bellows around the shifter.
  for (const side of [-1, 1]) {
    const grip = mesh(new THREE.SphereGeometry(.056, 20, 12), m.leather, side * .302, .097, 0, cabin.wheel); grip.scale.set(.8, 1.5, .67);
    rod([-.48 + side * .2, 1.31, -.98], [-.48 + side * .47, 1.37, -.89], .011, m.rubber);
    round(.105, .034, .039, -.48 + side * .47, 1.37, -.89, m.pad, .009);
    for (let i = 0; i < 3; i++) box(.002, .018, .002, -.48 + side * .47 - .02 + i * .02, 1.37, -.868, m.thread);
  }
  for (let i = 0; i < 5; i++) {
    const r = .052 - i * .006;
    const boot = mesh(new THREE.CylinderGeometry(r - .004, r, .018, 20), m.rubber, -.01 + i * .002, 1.18 + i * .017, -1.08 + i * .004);
    boot.rotation.z = -.09;
  }

  for (const side of [-1, 1]) {
    round(.045, .425, 1.535, side * 1.752, 1.12, .02, m.rubber, .012);
    for (let z = -.67; z < .71; z += .034) {
      rod([side * 1.697, 1.275, z], [side * 1.697, 1.275, z + .015], .0016, m.thread);
      rod([side * 1.697, .968, z], [side * 1.697, .968, z + .015], .0016, m.thread);
    }
    rod([side * 1.57, 1.35, -.48], [side * 1.57, 1.35, .5], .003, m.thread);
    // Separate speaker insert with a rubber surround, woven grille and small rivets.
    const speaker = new THREE.Group(); speaker.position.set(side * 1.676, .89, -.56); speaker.rotation.y = -side * Math.PI / 2; cabin.root.add(speaker);
    disk(.121, .015, 0, 0, 0, m.rubber, speaker);
    ring(.111, .006, 0, 0, .012, m.brushed, speaker);
    const grille = mesh(new THREE.CircleGeometry(.104, 40), m.speaker, 0, 0, .014, speaker);
    for (let i = 0; i < grille.geometry.attributes.uv.count; i++) {
      const uv = grille.geometry.attributes.uv; uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 2);
    }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; disk(.004, .003, Math.cos(a) * .113, Math.sin(a) * .113, .018, m.chrome, speaker); }
    cabin.batchStatic(speaker);
    // Door lock pin, inset grab-handle backing and window winding spindle.
    rod([side * 1.71, 1.47, .73], [side * 1.71, 1.535, .73], .009, m.chrome);
    round(.04, .11, .29, side * 1.69, 1.4, -.36, m.rubber, .012);
    rod([side * 1.64, 1.18, -.91], [side * 1.64, 1.09, -.82], .012, m.chrome);
    mesh(new THREE.SphereGeometry(.024, 12, 8), m.rubber, side * 1.625, 1.09, -.82);
  }

  // Floor mats have a molded border, foot grooves and pedal plates with real treads.
  for (const x of [-.48, 1.02]) {
    round(.89, .025, 1.24, x, .593, -.56, m.rubber, .01);
    round(.84, .012, 1.19, x, .614, -.56, m.floor, .004);
    for (const z of [-1.08, -.04]) for (const offset of [-.33, .33]) disk(.014, .004, x + offset, .622, z, m.rubber).rotation.x = 0;
  }
  for (const [x, w] of [[-.72, .13], [-.48, .13], [-.21, .09]]) {
    rod([x, .62, -1.32], [x, .76, -1.29], .013, m.brushed);
    const pedal = new THREE.Group(); pedal.position.set(x, .75, -1.26); pedal.rotation.x = -.32; cabin.root.add(pedal);
    round(w, .17, .025, 0, 0, 0, m.brushed, .012, pedal);
    for (let y = -.055; y <= .06; y += .028) round(w - .028, .009, .009, 0, y, .016, m.rubber, .003, pedal);
    cabin.batchStatic(pedal);
  }
  // Passenger seat piping, stitched cushion pleats and belt hardware.
  for (const x of [.7, 1.34]) rod([x, .98, .584], [x, 1.64, .584], .005, m.thread);
  rod([.71, 1.65, .584], [1.33, 1.65, .584], .005, m.thread);
  for (let i = 0; i < 7; i++) rod([.77 + i * .085, .963, -.01], [.77 + i * .085, .963, .58], .002, m.thread);
  round(.055, .27, .035, .61, .94, .42, m.rubber, .01);
  round(.07, .055, .045, .61, 1.08, .42, m.pink, .009);

  // A restrained warm courtesy light reveals grain at night without extra shadow passes.
  round(.30, .018, .11, 0, 3.004, -.35, m.rubber, .007);
  round(.25, .009, .075, 0, 2.99, -.35, m.thread, .004);
  const light = new THREE.PointLight(0xffe3be, 2.4, 3.8, 2); light.position.set(0, 2.83, -.35); cabin.root.add(light);
  cabin.courtesyLight = light;
}
