import test from "node:test";
import assert from "node:assert/strict";
import {
  COIN_POINTS, coinStations, coinJumpRows, coinJumpLane, coinHitTime, padHitTime, TRAMPOLINE_SPOTS,
  TRAMPOLINE_VERTICAL_SPEED, TRAMPOLINE_GRAVITY, TRAMPOLINE_CRUISE_SPEED,
  TRAMPOLINE_AIR_SECONDS,
} from "./kartCoinRules.js";
import { setActiveTrack, sampleTrack, canDrive, TRACK_LENGTH } from "./track.js";

test("every circuit gets long ground rows and jump-only coin trails", () => {
  for (const [circuit, total] of [["city", 90], ["infernal", 76], ["space", 90], ["cemetery", 90], ["glacier", 90]]) {
    setActiveTrack(circuit);
    const stations = coinStations(circuit, TRACK_LENGTH);
    assert.equal(stations.length, total);
    assert.equal(stations.filter(coin => coin.kind === "ground").length, 64);
    assert.equal(stations.filter(coin => coin.kind === "jump").length, 12);
    assert.equal(stations.filter(coin => coin.kind === "flight").length, circuit === "infernal" ? 0 : 14);
    assert.equal(COIN_POINTS, 100);
    assert.ok(stations.every(coin => coin.progress > 0 && coin.progress < 1 && Math.abs(coin.lane) <= 6));
  }
  setActiveTrack("city");
});

test("all rows and trampolines sit on drivable road", () => {
  for (const circuit of ["city", "infernal", "space", "cemetery", "glacier"]) {
    setActiveTrack(circuit);
    for (const station of coinStations(circuit, TRACK_LENGTH)) {
      const { position } = sampleTrack(station.progress, station.lane);
      assert.equal(canDrive(position.x, position.z), true, circuit + " coin " + station.progress);
    }
    for (const pad of TRAMPOLINE_SPOTS[circuit]) {
      const { position } = sampleTrack(pad.progress, pad.lane);
      assert.equal(canDrive(position.x, position.z), true, circuit + " trampoline");
    }
  }
  setActiveTrack("city");
});

test("swept coins collect at speed, while raised rows require a jump", () => {
  const ground = { x: 0, z: 0, y: 1.2, radius: 1.7, collected: false };
  const raised = { x: 0, z: 0, y: 3.15, radius: 1.25, collected: false };
  const from = { x: -7, y: 0, z: 0 }, to = { x: 7, y: 0, z: 0 };
  assert.notEqual(coinHitTime(from, to, ground), null);
  assert.equal(coinHitTime(from, to, raised), null);
  assert.notEqual(coinHitTime({ ...from, y: 1.4 }, { ...to, y: 1.4 }, raised), null);
  assert.equal(coinHitTime({ ...from, z: 4 }, { ...to, z: 4 }, ground), null);
  ground.collected = true;
  assert.equal(coinHitTime(from, to, ground), null);
});

test("trampoline pads catch a fast kart and flight coins follow a two-second arc", () => {
  const pad = { x: 0, z: 0 };
  assert.notEqual(padHitTime({ x: -8, z: 0 }, { x: 8, z: 0 }, pad), null);
  assert.equal(padHitTime({ x: -8, z: 4 }, { x: 8, z: 4 }, pad), null);
  assert.equal(TRAMPOLINE_AIR_SECONDS, 2);
  const stations = coinStations("city", 700).filter(coin => coin.kind === "flight");
  assert.equal(stations.length, 14);
  for (const coin of stations) {
    const padProgress = coin.progress < .5 ? .275 : .62;
    const distance = (coin.progress - padProgress) * 700;
    const time = distance / TRAMPOLINE_CRUISE_SPEED;
    const expectedY = 1.17 + TRAMPOLINE_VERTICAL_SPEED * time - TRAMPOLINE_GRAVITY * time * time / 2;
    assert.ok(Math.abs(coin.y - expectedY) < 1e-8);
    assert.equal(coinHitTime(
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 0, z: 0, y: coin.y, radius: coin.radius, collected: false },
    ), null);
  }
});


test("each full circuit has a repeatable coin pattern and matching jump markers", () => {
  const circuits = ['city', 'cemetery', 'glacier', 'iguazu', 'caminito', 'floralis',
    'sevenLakes', 'puertoMadero', 'puertoMadryn', 'marDelPlata', 'valleDeLaLuna',
    'space', 'infernal', 'underwater'];
  const layouts = new Set();
  for (const circuit of circuits) {
    setActiveTrack(circuit);
    const stations = coinStations(circuit, TRACK_LENGTH);
    const repeat = coinStations(circuit, TRACK_LENGTH);
    assert.deepEqual(stations, repeat, circuit + ' changes between races');
    const signature = stations.filter(coin => coin.kind !== 'flight')
      .map(coin => [coin.progress.toFixed(5), coin.lane.toFixed(2)]).join(';');
    assert.equal(layouts.has(signature), false, circuit + ' repeats another circuit layout');
    layouts.add(signature);
    const jumps = stations.filter(coin => coin.kind === 'jump');
    for (const [row, progress] of coinJumpRows(circuit).entries()) {
      const lane = coinJumpLane(circuit, row);
      assert.equal(jumps.filter(coin => Math.abs(coin.lane - lane) < 1e-9
        && coin.progress > progress && coin.progress < progress + 30 / TRACK_LENGTH).length, 4);
    }
    for (const station of stations) {
      const point = sampleTrack(station.progress, station.lane).position;
      assert.ok(canDrive(point.x, point.z), circuit + ' coin outside road');
    }
  }
  setActiveTrack('city');
});
