import { synthesizeEffect } from "../../src/game/gameSound.js";

import { KartStormAudio } from "./KartStormAudio.js";
import { KartVoiceLines } from "./KartVoiceLines.js";

const sirenUrl = new URL('../../src/assets/neonboy-animaciones/neonkart/Efecto de sonido sirena policia.mp3', import.meta.url).href;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

// Procedural engine/effects with the supplied police siren MP3. Countdown uses KartCountdownTrack.
export class KartAudio {
  constructor(context) {
    this.context = context; this.voices = new Set(); this.last = new Map(); this.disposed = false; this.duckUntil = 0;
    this.master = context.createGain(); this.master.gain.value = 0;
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -17; compressor.knee.value = 14;
    compressor.ratio.value = 4; compressor.attack.value = .006; compressor.release.value = .2;
    this.master.connect(compressor); compressor.connect(context.destination); this.compressor = compressor;
    this.noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const noise = this.noiseBuffer.getChannelData(0); let seed = 2049;
    for (let i = 0; i < noise.length; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; noise[i] = (seed / 4294967296) * 2 - 1; }
    this.engine = context.createGain(); this.engine.gain.value = 0;
    const body = context.createBiquadFilter(); body.type = "lowpass"; body.frequency.value = 1200; body.Q.value = .65;
    this.engine.connect(body); body.connect(this.master); this.body = body;
    const real = new Float32Array(25), imaginary = new Float32Array(25);
    for (let i = 1; i < imaginary.length; i++) imaginary[i] = (i % 2 ? 1 : .65) / Math.pow(i, 1.2);
    this.motor = context.createOscillator(); this.motor.setPeriodicWave(context.createPeriodicWave(real, imaginary));
    this.motor.frequency.value = 48;
    const combustion = context.createGain(); combustion.gain.value = .24;
    this.motor.connect(combustion); combustion.connect(this.engine);
    this.sub = context.createOscillator(); this.sub.type = "triangle"; this.sub.frequency.value = 24;
    const bass = context.createGain(); bass.gain.value = .18; this.sub.connect(bass); bass.connect(this.engine);
    this.flutter = context.createOscillator(); this.flutter.frequency.value = 13;
    const flutterGain = context.createGain(); flutterGain.gain.value = 1.5;
    this.flutter.connect(flutterGain); flutterGain.connect(this.motor.frequency);
    this.road = this.loopNoise("lowpass", 550, .7); this.tires = this.loopNoise("bandpass", 1350, 2.4);
    this.motor.start(); this.sub.start(); this.flutter.start();
    this.nodes = [combustion, bass, flutterGain];
    this.sirenGain = context.createGain();this.sirenGain.gain.value = 0;this.sirenGain.connect(this.master);
    this.sirenBuffer = null; this.sirenSource = null; this.sirenOffset = 0;
    this.sirenRequest = new AbortController();
    this.sirenLoading = this.loadSiren();
    this.voiceLines = new KartVoiceLines(context, this.master);
  }

  async loadSiren() {
    try {
      const response = await fetch(sirenUrl, { signal: this.sirenRequest.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = await response.arrayBuffer();
      if (this.disposed) return;
      const buffer = await this.context.decodeAudioData(bytes);
      if (!this.disposed) this.sirenBuffer = buffer;
    } catch (error) {
      if (!this.disposed) console.warn("NeonKart: no se pudo cargar el MP3 de la sirena", error);
    }
  }

  startSiren() {
    if (this.sirenSource || !this.sirenBuffer || this.disposed) return;
    const source = this.context.createBufferSource();
    source.buffer = this.sirenBuffer; source.loop = true; source.connect(this.sirenGain);
    source.onended = () => source.disconnect();
    this.sirenStartedAt = this.context.currentTime;
    source.start(0, this.sirenOffset);
    this.sirenSource = source;
  }

  stopSiren(rewind = false) {
    if (this.sirenSource) {
      this.sirenOffset = (this.sirenOffset + Math.max(0, this.context.currentTime - this.sirenStartedAt)) % this.sirenBuffer.duration;
      const source = this.sirenSource; this.sirenSource = null;
      source.stop(); source.disconnect();
    }
    if (rewind) this.sirenOffset = 0;
  }

  loopNoise(type, frequency, q) {
    const source = this.context.createBufferSource(); source.buffer = this.noiseBuffer; source.loop = true;
    const filter = this.context.createBiquadFilter(); filter.type = type; filter.frequency.value = frequency; filter.Q.value = q;
    const gain = this.context.createGain(); gain.gain.value = 0;
    source.connect(filter); filter.connect(gain); gain.connect(this.engine); source.start();
    return { source, filter, gain };
  }

  resume() { if (!this.disposed && this.context.state === "suspended") this.context.resume().catch(() => {}); }

  update({ speed = 0, throttle = false, brake = false, steering = 0, grounded = true, running = false, onFoot = false, enabled = true, muted = false, volume = 1, police = 0, policePursuit = false, fbiPursuit = false }) {
    if (this.disposed) return;
    const now = this.context.currentTime, velocity = clamp(Math.abs(speed), 0, 35);
    this.onFoot = onFoot;
    this.voiceLines.update({ audible: enabled && running && !muted && volume > 0,
      police: policePursuit, fbi: fbiPursuit });
    const gear = Math.min(2, Math.floor(velocity / 11));
    const hz = 48 + velocity * .9 + (velocity - gear * 11) * 5 + (throttle ? 18 : 0) + (grounded ? 0 : 16);
    this.motor.frequency.setTargetAtTime(hz, now, .09);
    this.sub.frequency.setTargetAtTime(hz / 2, now, .12);
    this.flutter.frequency.setTargetAtTime(10 + velocity * .7, now, .1);
    this.body.frequency.setTargetAtTime(520 + velocity * 26 + (throttle ? 500 : 0), now, .1);
    const duck = this.voiceLines.speaking || now < this.duckUntil ? .35 : 1;
    this.engine.gain.setTargetAtTime(running && !onFoot ? (throttle ? .38 : .24) * duck : 0, now, .07);
    this.road.gain.gain.setTargetAtTime(onFoot ? 0 : grounded ? velocity * .0025 : .025, now, .1);
    const skidding = grounded && velocity > 7 ? (brake ? .12 : Math.abs(steering) > .7 && velocity > 18 ? .065 : 0) : 0;
    this.tires.gain.gain.setTargetAtTime(onFoot ? 0 : skidding, now, .06);
    this.master.gain.setTargetAtTime(enabled && !muted ? .72 * clamp(volume, 0, 1) : 0, now, .025);
    const sirenAudible = enabled && running && !muted && volume > 0 && police > 0;
    this.sirenGain.gain.setTargetAtTime(sirenAudible ? clamp(police, 0, 1) * .45 * (this.voiceLines.speaking || now < this.duckUntil ? .45 : 1) : 0, now, .035);
    if (sirenAudible) this.startSiren();
    else this.stopSiren(police <= 0);
  }

  updateStorm(active, serial = 0) {
    if (this.disposed) return;
    if (active && !this.storm) {
      this.storm = new KartStormAudio(this.context, this.master);
      this.storm.lastThunder = serial;
    }
    this.storm?.update(active, serial);
  }

  // Every one-shot owns its nodes and releases them on completion.
  burst({ at = 0, duration = .2, gain = .2, from = 120, to = 40, noise = false, filter = 900, type = "sine" }) {
    if (this.disposed) return;
    const context = this.context, start = context.currentTime + at;
    const source = noise ? context.createBufferSource() : context.createOscillator();
    if (noise) source.buffer = this.noiseBuffer;
    else { source.type = type; source.frequency.setValueAtTime(from, start); source.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + duration); }
    const envelope = context.createGain(); envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(gain, start + .005);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
    const shaping = context.createBiquadFilter(); shaping.type = noise ? "bandpass" : "lowpass";
    shaping.frequency.value = filter; shaping.Q.value = noise ? .8 : .5;
    source.connect(shaping); shaping.connect(envelope); envelope.connect(this.master);
    const voice = { source, envelope, shaping }; this.voices.add(voice);
    source.onended = () => { source.disconnect(); shaping.disconnect(); envelope.disconnect(); this.voices.delete(voice); };
    source.start(start); source.stop(start + duration + .02);
  }

  // A short original arcade vocalization: a voiced "aaah" with moving formants.
  // It is a one-shot, not speech synthesis or a persistent audio loop.
  scream(strength, pain = false, female = false, variant = 0) {
    const c = this.context, now = c.currentTime, duration = variant ? [.72, 1.04, .87][variant - 1] : female ? 1.08 : pain ? 1.18 : .78, pitch = (female ? .94 + Math.random() * .12 : (pain ? .7 : .82) + Math.random() * .34) * (variant ? [.82, 1.16, .94][variant - 1] : 1);
    const source = c.createOscillator(), vibrato = c.createOscillator();
    source.type = variant === 3 ? "triangle" : "sawtooth"; source.frequency.setValueAtTime((female ? 330 : 180) * pitch, now);
    source.frequency.exponentialRampToValueAtTime((female ? 660 : 375) * pitch, now + .13);
    source.frequency.exponentialRampToValueAtTime((female ? 470 : 255) * pitch, now + .44);
    source.frequency.exponentialRampToValueAtTime((female ? 245 : 145) * pitch, now + duration);
    vibrato.frequency.value = female ? 8.6 : 7.4;
    const wobble = c.createGain(); wobble.gain.value = female ? 25 : pain ? 19 : 11;
    vibrato.connect(wobble); wobble.connect(source.frequency);
    const envelope = c.createGain(); envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(.48 * strength, now + .045);
    envelope.gain.setTargetAtTime((pain ? .32 : .2) * strength, now + .18, .16);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
    envelope.connect(this.master);
    const nodes = [wobble];
    const formants = female ? [[1020, 1], [1680, .6], [3200, .28]] : [[780, 1], [1240, .6], [2700, .23]];
    for (const [frequency, gain] of formants) {
      const formant = c.createBiquadFilter(); formant.type = "bandpass"; formant.Q.value = 5;
      formant.frequency.setValueAtTime(frequency, now); formant.frequency.linearRampToValueAtTime(frequency * .84, now + duration);
      const level = c.createGain(); level.gain.value = gain;
      source.connect(formant); formant.connect(level); level.connect(envelope); nodes.push(formant, level);
    }
    const voice = { source, envelope }; this.voices.add(voice);
    source.onended = () => { source.disconnect(); vibrato.disconnect(); nodes.forEach(node => node.disconnect()); envelope.disconnect(); this.voices.delete(voice); };
    source.start(now); source.stop(now + duration); vibrato.start(now); vibrato.stop(now + duration);
    this.burst({ duration: pain ? .8 : .3, noise: true, filter: female ? 2600 : 1700, gain: (female ? .065 : pain ? .12 : .075) * strength });
    this.duckUntil = now + (pain ? 1 : .65);
  }

  playVoice(event) { return this.voiceLines.play(event); }

  play(event, intensity = 1) {
    if (this.disposed) return;
    const now = this.context.currentTime;
    const cooldown = event === "coin" || event === "score" || event === "painScream" || event === "femaleScream" ? 0 : event === "crash" ? .35 : event === "scream" ? .8 : event === "birds" ? .3 : .08;
    if (now - (this.last.get(event) ?? -10) < cooldown) return;
    this.last.set(event, now);
    const strength = clamp(intensity, .15, 1);
    if (!this.onFoot && (event === "jump" || event === "trampoline" || event === "boost"))
      this.playVoice(event === "trampoline" ? "ramp" : event === "boost" ? "turbo" : "jump");
    if (event === "tutorialSuccess") {
      // Four bright notes make a short arcade fanfare for earned lessons.
      for (const [i, note] of [523.25, 659.25, 783.99, 1046.5].entries())
        this.burst({ at: i * .11, duration: i === 3 ? .52 : .24, gain: .14 * strength,
          from: note, to: note * 1.012, type: "triangle", filter: 4400 });
      this.burst({ at: .35, duration: .28, gain: .045 * strength, noise: true, filter: 5900 });
      this.duckUntil = now + .55;
      return;
    }
    if (event === "shopBeacon") {
      // Two short relay ticks/chimes, rescheduled by visible gameplay time only.
      this.burst({ duration: .075, gain: .15 * strength, from: 900, to: 650, type: 'triangle', filter: 2200 });
      this.burst({ duration: .025, gain: .055 * strength, noise: true, filter: 1700 });
      this.burst({ at: .2, duration: .085, gain: .12 * strength, from: 680, to: 510, type: 'triangle', filter: 1900 });
      return;
    }
    if (event === 'weaponCry' || event === 'weaponCryFemale') {
      if (now - (this.lastWeaponCry ?? -10) < .19) return;
      this.lastWeaponCry = now; this.cryVariant = ((this.cryVariant || 0) % 3) + 1;
      this.scream(strength, true, event === 'weaponCryFemale', this.cryVariant); return;
    }
    if (event === 'weaponEmpty') {
      this.burst({ duration: .045, gain: .12 * strength, noise: true, filter: 1200 }); return;
    }
    if (event === 'shotgun') {
      this.burst({ duration: .18, gain: .54 * strength, noise: true, filter: 2300 });
      this.burst({ duration: .26, gain: .3 * strength, from: 135, to: 32 });
      this.burst({ at: .31, duration: .1, gain: .18 * strength, noise: true, filter: 3700 });
      this.burst({ at: .44, duration: .06, gain: .14 * strength, noise: true, filter: 1500 }); return;
    }
    if (event === 'flamethrower') {
      this.burst({ duration: .07, gain: .18 * strength, noise: true, filter: 3200 });
      for (let i = 0; i < 4; i++) this.burst({ at: i * .15, duration: .24, gain: .22 * strength, noise: true, filter: 900 + i * 230 });
      this.burst({ duration: .7, gain: .1 * strength, from: 110, to: 65, type: 'sawtooth', filter: 450 }); return;
    }
    if (event === 'rocketLauncher') {
      this.burst({ duration: .16, gain: .32 * strength, from: 150, to: 38 });
      this.burst({ duration: .42, gain: .4 * strength, noise: true, filter: 1450 });
      this.burst({ at: .06, duration: .33, gain: .14 * strength, from: 450, to: 110, type: 'triangle', filter: 900 }); return;
    }
    if (event === "pistol") {
      this.burst({ duration: .085, gain: .32 * strength, noise: true, filter: 3400 });
      this.burst({ duration: .13, gain: .18 * strength, from: 190, to: 50 }); return;
    }
    if (event === "footstep" || event === "footKick" || event === "footKickHit") {
      this.burst({ duration: event === "footstep" ? .06 : .15, gain: (event === "footKickHit" ? .3 : .13) * strength, noise: true, filter: event === "footKick" ? 2300 : 580 });
      if (event === "footKickHit") this.burst({ duration: .12, gain: .15, from: 125, to: 38 }); return;
    }
    if (event === "werewolfGrowl" || event === "werewolfHit") {
      const duration = event === "werewolfGrowl" ? .85 : .3;
      this.burst({ duration, gain: .22 * strength, from: 105, to: 42, type: "sawtooth", filter: 480 });
      this.burst({ duration, gain: .24 * strength, noise: true, filter: 360 }); return;
    }
    if (event === "werewolfKick") {
      this.burst({ duration: .2, gain: .25 * strength, noise: true, filter: 850 });
      this.burst({ duration: .14, gain: .16 * strength, from: 140, to: 52 }); return;
    }
    if (event === "coin") {
      if (!this.coinBuffer) {
        const samples = synthesizeEffect("coin", this.context.sampleRate);
        this.coinBuffer = this.context.createBuffer(1, samples.length, this.context.sampleRate);
        this.coinBuffer.copyToChannel(samples, 0);
      }
      const source = this.context.createBufferSource(), gain = this.context.createGain();
      source.buffer = this.coinBuffer; gain.gain.value = .9 * strength;
      source.connect(gain); gain.connect(this.master);
      const voice = { source, gain }; this.voices.add(voice);
      source.onended = () => { source.disconnect(); gain.disconnect(); this.voices.delete(voice); };
      source.start();
      return;
    }
    if(event === "witchCharge") {
      this.burst({duration:.65,gain:.13*strength,from:180,to:720,type:"triangle",filter:2100});
      this.burst({duration:.5,gain:.1*strength,noise:true,filter:2400});
    } else if(event === "witchCast") {
      this.burst({duration:.3,gain:.24*strength,from:950,to:160,type:"sawtooth",filter:2000});
      this.burst({duration:.28,gain:.18*strength,noise:true,filter:1500});
    } else if(event === "witchCurse") {
      for(let i=0;i<4;i++)this.burst({at:i*.07,duration:.22,gain:.15,from:580-i*80,to:110+i*20,type:"triangle",filter:1400});
    } else if(event === "witchGlass") {
      this.burst({duration:.23,gain:.42,from:150,to:32,filter:700});
      this.burst({duration:.5,gain:.36,noise:true,filter:620});
      for(let i=0;i<3;i++)this.burst({at:.1+i*.1,duration:.1,gain:.11,from:400-i*50,to:90,filter:1200});
    } else if(event === "snowGlass") {
      this.duckUntil = now + .28;
      this.burst({duration:.09,gain:.4*strength,noise:true,filter:5200});
      for(let i=0;i<8;i++)this.burst({at:i*.025,duration:.09+i*.01,gain:.12*strength,from:3800-i*300,to:510+i*48,type:"triangle",filter:6500});
      this.burst({duration:.23,gain:.2*strength,noise:true,filter:1800});
    } else if(event === "snowFreeze") {
      this.burst({duration:.45,gain:.19*strength,from:920,to:130,type:"triangle",filter:2600});
      this.burst({duration:.3,gain:.2*strength,noise:true,filter:3300});
    } else if(event === "snowThrow") {
      this.burst({duration:.27,gain:.18*strength,noise:true,filter:2400});
      this.burst({duration:.24,gain:.1*strength,from:580,to:950,type:"triangle",filter:3000});
    } else if(event === "snowImpact") {
      this.burst({duration:.24,gain:.28*strength,noise:true,filter:1500});
      this.burst({duration:.15,gain:.16*strength,from:330,to:70,type:"triangle",filter:1200});
    } else if(event === "fbiShot") {
      this.burst({duration:.055,gain:.36*strength,noise:true,filter:3400});
      this.burst({duration:.14,gain:.24*strength,from:205,to:45,filter:1300});
      this.burst({at:.045,duration:.13,gain:.09*strength,noise:true,filter:1600});
    } else if(event === "tankShot") {
      this.burst({duration:.38,gain:.43*strength,from:120,to:24,filter:620});
      this.burst({duration:.22,gain:.38*strength,noise:true,filter:1900});
      this.burst({at:.04,duration:.45,gain:.15*strength,noise:true,filter:480});
    } else if(event === "policeShot") {
      this.burst({duration:.07,gain:.27*strength,noise:true,filter:2800});
      this.burst({duration:.1,gain:.18*strength,from:180,to:42,filter:900});
    } else if(event === "policeBullet" || event === "policeHit") {
      this.burst({duration:.15,gain:.3*strength,noise:true,filter:1700});
      this.burst({duration:.2,gain:.2*strength,from:260,to:55,type:"triangle",filter:1300});
    } else if(event === "policeThreat") {
      this.burst({duration:.22,gain:.13*strength,from:870,to:1200,type:"square",filter:1600});
    } else if (event === "tireWarning") {
      this.burst({ duration: .22, gain: .13 * strength, from: 820, to: 470, type: "triangle", filter: 1600 });
      this.burst({ at: .25, duration: .2, gain: .1 * strength, from: 820, to: 470, type: "triangle", filter: 1600 });
    } else if (event === "tireRoll") {
      this.burst({ duration: .85, gain: .19 * strength, noise: true, filter: 410 });
      this.burst({ duration: .65, gain: .1 * strength, from: 110, to: 48, filter: 240 });
    } else if (event === "tireHit") {
      this.burst({ duration: .28, gain: .3 * strength, noise: true, filter: 680 });
      this.burst({ duration: .32, gain: .19 * strength, from: 145, to: 38, filter: 390 });
    } else if (event === "lakesRockWarning") {
      this.burst({ duration: .18, gain: .11 * strength, from: 650, to: 430, type: "triangle", filter: 1400 });
    } else if (event === "lakesRockRoll") {
      this.burst({ duration: .75, gain: .2 * strength, noise: true, filter: 390 });
      this.burst({ duration: .55, gain: .12 * strength, from: 85, to: 42, filter: 250 });
    } else if (event === "lakesRockHit") {
      this.burst({ duration: .32, gain: .34 * strength, noise: true, filter: 850 });
      this.burst({ duration: .42, gain: .25 * strength, from: 125, to: 36, filter: 480 });
    } else if (event === "infernalImpact") {
      this.burst({duration:.38,gain:.42*strength,noise:true,filter:780});
      this.burst({duration:.42,gain:.27*strength,from:160,to:38,filter:580});
    } else if (event === "infernalJet") {
      this.burst({duration:.56,gain:.24*strength,noise:true,filter:1250});
      this.burst({duration:.4,gain:.16*strength,from:95,to:260,filter:750});
    } else if (event === "infernalFireball") {
      this.burst({duration:.36,gain:.32*strength,noise:true,filter:980});
      this.burst({duration:.43,gain:.24*strength,from:400,to:70,type:"sawtooth",filter:1300});
    } else if (event === "iguazuWarning") {
      this.burst({ duration: .65, gain: .14 * strength, noise: true, filter: 1900 });
      for (const at of [0, .35, .7]) this.burst({ at, duration: .12, gain: .1 * strength,
        from: 740, to: 980, type: "triangle", filter: 1800 });
    } else if (event === "iguazuSpray") {
      this.burst({ duration: 2.35, gain: .32 * strength, noise: true, filter: 2100 });
      this.burst({ duration: .85, gain: .17 * strength, from: 230, to: 62, filter: 420 });
      this.burst({ at: .35, duration: 1.7, gain: .12 * strength, noise: true, filter: 620 });
    } else if (event === "iguazuLog") {
      this.burst({ duration: .52, gain: .17 * strength, noise: true, filter: 520 });
    } else if (event === "iguazuImpact") {
      this.burst({ duration: .34, gain: .4 * strength, noise: true, filter: 1500 });
      this.burst({ duration: .24, gain: .2 * strength, from: 180, to: 45, filter: 600 });
    } else if (event === "icefallWarning") {
      this.burst({ duration: .48, gain: .12 * strength, from: 980, to: 1600, type: "triangle", filter: 3600 });
      this.burst({ at: .1, duration: .32, gain: .1 * strength, noise: true, filter: 2300 });
    } else if (event === "icefallImpact") {
      this.burst({ duration: .28, gain: .36 * strength, noise: true, filter: 3100 });
      this.burst({ duration: .24, gain: .21 * strength, from: 510, to: 65, type: "triangle", filter: 1600 });
      for (let i = 0; i < 4; i++) this.burst({ at: i * .045, duration: .09, gain: .09 * strength, from: 1600 + i * 270, to: 450, filter: 4500 });
    } else if (event === "snowballRoll") {
      this.burst({ duration: .55, gain: .13 * strength, noise: true, filter: 640 });
    } else if (event === "snowballImpact") {
      this.burst({ duration: .3, gain: .35 * strength, noise: true, filter: 900 });
      this.burst({ duration: .23, gain: .16 * strength, from: 150, to: 40, filter: 480 });
    } else if (event === "meteorFall") {
      this.burst({ duration: .8, gain: .19 * strength, from: 1450, to: 210, type: "sawtooth", filter: 2400 });
      this.burst({ duration: .83, gain: .2 * strength, noise: true, filter: 1400 });
    } else if (event === "meteorImpact") {
      this.duckUntil = now + .4;
      this.burst({ duration: .5, gain: .48 * strength, from: 130, to: 27, filter: 500 });
      this.burst({ duration: .42, gain: .43 * strength, noise: true, filter: 1000 });
      for (let i = 0; i < 4; i++) this.burst({ at: .04 + i * .06, duration: .12,
        gain: .09 * strength, from: 850 + i * 170, to: 250 + i * 70, filter: 2600 });
    } else if (event === "spaceCharge") {
      this.burst({ duration: .32, gain: .1 * strength, from: 420, to: 760, type: "triangle", filter: 2200 });
      this.burst({ at: .08, duration: .24, gain: .06 * strength, from: 840, to: 1120, filter: 2800 });
    } else if (event === "spaceImpact") {
      this.burst({ duration: .33, gain: .31 * strength, from: 440, to: 72, type: "sawtooth", filter: 2100 });
      this.burst({ duration: .23, gain: .28 * strength, noise: true, filter: 3300 });
      this.burst({ at: .04, duration: .22, gain: .12 * strength, from: 920, to: 180, filter: 3400 });
    } else if (event === "mineDrop") {
      this.burst({ duration: .15, gain: .28, noise: true, filter: 1600 });
      this.burst({ duration: .18, gain: .2, from: 170, to: 65, filter: 600 });
    } else if (event === "mineArmed") {
      this.burst({ duration: .1, gain: .11 * strength, from: 1050, to: 1400, type: "triangle", filter: 3200 });
    } else if (event === "pedestrianHit") {
      this.duckUntil = now + .45;
      this.burst({ duration: .23, gain: .48 * strength, from: 130, to: 32, filter: 650 });
      this.burst({ duration: .12, gain: .35 * strength, noise: true, filter: 1350 });
      for (let i = 0; i < 3; i++) this.burst({ at: .025 + i * .033, duration: .08,
        gain: .13 * strength, noise: true, filter: 700 + i * 480 });
    } else if (event === "stoneThrow") {
      this.burst({ duration: .23, gain: .2 * strength, noise: true, filter: 2100 });
      this.burst({ duration: .16, gain: .12 * strength, from: 430, to: 180, type: "triangle", filter: 1500 });
    } else if (event === "stoneImpact") {
      this.burst({ duration: .12, gain: .38 * strength, noise: true, filter: 2700 });
      this.burst({ duration: .19, gain: .27 * strength, from: 180, to: 45, filter: 700 });
      for (let i = 0; i < 3; i++) this.burst({ at: .045 + i * .045, duration: .05,
        gain: .08 * strength, noise: true, filter: 3600 - i * 500 });
    } else if (event === "vendeajoHit") {
      this.burst({duration:.22,gain:.4*strength,noise:true,filter:900});
      this.burst({duration:.3,gain:.28*strength,from:260,to:55,type:"sawtooth",filter:1200});
      for(let i=0;i<4;i++)this.burst({at:i*.04,duration:.07,gain:.08*strength,from:1900-i*260,to:500,filter:3600});
    } else if (event === "bombThrow") {
      this.burst({ duration: .38, gain: .3 * strength, noise: true, filter: 1550 });
      this.burst({ duration: .3, gain: .15 * strength, from: 180, to: 640, type: "triangle", filter: 2100 });
      this.burst({ at: .045, duration: .2, gain: .19 * strength, from: 95, to: 45, filter: 550 });
    } else if (event === "bombImpact") {
      this.duckUntil = now + .45;
      this.burst({ duration: .48, gain: .55 * strength, from: 115, to: 28, filter: 500 });
      this.burst({ duration: .5, gain: .52 * strength, noise: true, filter: 950 });
      for (let i = 0; i < 5; i++) this.burst({ at: .035 + i * .055, duration: .065, gain: .1 * strength, noise: true, filter: 2400 - i * 240 });
    } else if (event === "crash") {
      this.duckUntil = now + .22;
      this.burst({ duration: .32, gain: .52 * strength, from: 145, to: 36, filter: 600 });
      this.burst({ duration: .25, gain: .64 * strength, noise: true, filter: 1100 });
      this.burst({ at: .025, duration: .22, gain: .12 * strength, from: 410, to: 96, type: "triangle", filter: 1800 });
    } else if (event === "bump" || event === "land") {
      this.burst({ duration: .17, gain: .32 * strength, from: 110, to: 35, filter: 500 });
      this.burst({ duration: .11, gain: .24 * strength, noise: true, filter: 700 });
    } else if (event === "birdWarning") {
      for (let i = 0; i < 2; i++) {
        this.burst({ at: i * .22, duration: .15, gain: .15 * strength, from: 1250, to: 680, type: "triangle", filter: 2500 });
        this.burst({ at: i * .22, duration: .1, gain: .08 * strength, noise: true, filter: 1900 });
      }
    } else if (event === "birdDive") {
      for (let i = 0; i < 4; i++) this.burst({ at: i * .12, duration: .13, gain: .11 * strength, noise: true, filter: 1600 + i * 350 });
    } else if (event === "birdHit") {
      this.burst({ duration: .12, gain: .2 * strength, noise: true, filter: 1400 });
      this.burst({ duration: .12, gain: .14 * strength, from: 220, to: 70, filter: 900 });
    } else if (event === "birds") {
      // Short upward/downward chirps, rescheduled by simulation time while dizzy.
      // No long sound loop survives recovery, restart or a paused race.
      this.duckUntil = now + .35;
      for (let i = 0; i < 3; i++) {
        const start = 1650 + i * 370;
        this.burst({ at: i * .105, duration: .055, gain: .11 * strength, from: start, to: start * 1.6, filter: 6200 });
        this.burst({ at: i * .105 + .052, duration: .07, gain: .09 * strength, from: start * 1.6, to: start * .88, filter: 6200 });
      }
    } else if (event === "trampoline") {
      this.burst({ duration: .64, gain: .28 * strength, from: 190, to: 1300, type: "sawtooth", filter: 2800 });
      this.burst({ duration: .5, gain: .18 * strength, noise: true, filter: 1800 });
      for (let i = 0; i < 3; i++) this.burst({ at: i * .09, duration: .18,
        gain: .11 * strength, from: 660 + i * 175, to: 930 + i * 210, type: "triangle", filter: 4200 });
    } else if (event === "jump") {
      this.burst({ duration: .18, gain: .1, from: 190, to: 410, type: "triangle", filter: 1400 });
      this.burst({ duration: .2, gain: .14, noise: true, filter: 1600 });
    } else if (event === "pickup") {
      [620, 830, 1240].forEach((f, i) => this.burst({ at: i * .06, duration: .17, gain: .13, from: f, to: f * 1.08, type: "triangle", filter: 3500 }));
    } else if (event === "boost") {
      this.burst({ duration: .65, gain: .25, noise: true, filter: 1900 });
      this.burst({ duration: .5, gain: .12, from: 130, to: 600, type: "sawtooth", filter: 1200 });
    } else if (event === "demonCharge") {
      this.burst({duration:1.1,gain:.15,from:75,to:240,type:"sawtooth",filter:900});
      this.burst({duration:.9,gain:.12,noise:true,filter:550});
    } else if (event === "demonErupt") {
      this.burst({duration:.85,gain:.38,from:95,to:27,type:"sine",filter:600});
      this.burst({duration:.7,gain:.3,noise:true,filter:1100});
    } else if (event === "reptileCharge") {
      this.burst({duration:.5,gain:.1,from:160,to:380,type:"sine",filter:900});
    } else if (event === "reptileThrow") {
      this.burst({duration:.3,gain:.2,noise:true,filter:1700});
      this.burst({duration:.22,gain:.16,from:350,to:90,type:"sine",filter:1200});
    } else if (event === "reptileImpact") {
      this.burst({duration:.38,gain:.26,noise:true,filter:1000});
      for(let i=0;i<4;i++)this.burst({at:i*.055,duration:.12,gain:.12,from:480+i*70,to:70,type:"sine",filter:1300});
    } else if (event === "coinMilestone") {
      for (const [i, note] of [523, 659, 784, 1046].entries()) this.burst({ at: i * .09, duration: .32, gain: .16, from: note, to: note * 1.01, type: "sine", filter: 2500 });
    } else if (event === "swarm") {
      for (let i = 0; i < 5; i++) this.burst({ at: i * .12, duration: .23, gain: .045, from: 130 + i * 17, to: 190 - i * 9, type: 'sawtooth', filter: 1100 });
    } else if (event === "orbCharge") {
      this.burst({ duration: .35, gain: .13, from: 180, to: 820, type: "sine", filter: 1800 });
      this.burst({ duration: .28, gain: .07, noise: true, filter: 2800 });
    } else if (event === "orb") {
      this.burst({ duration: .55, gain: .32, from: 740, to: 65, type: "sine", filter: 2200 });
      this.burst({ duration: .4, gain: .2, noise: true, filter: 3400 });
    } else if (event === "orbImpact") {
      this.duckUntil = now + .7;
      this.burst({ duration: .8, gain: .5, from: 100, to: 26, type: "sine", filter: 700 });
      this.burst({ duration: .65, gain: .35, noise: true, filter: 1900 });
      for (let i = 0; i < 4; i++) this.burst({ at: .04 * i, duration: .35, gain: .08, from: 1500 + i * 230, to: 300, type: "sine", filter: 3000 });
    } else if (event === "bazooka") {
      this.burst({ duration: .48, gain: .42 * strength, from: 210, to: 54, type: "sawtooth", filter: 1300 });
      this.burst({ duration: .65, gain: .34 * strength, noise: true, filter: 900 });
    } else if (event === "bazookaImpact") {
      this.duckUntil = now + .48;
      this.burst({ duration: .68, gain: .56 * strength, from: 125, to: 24, filter: 560 });
      this.burst({ duration: .48, gain: .56 * strength, noise: true, filter: 1250 });
      for (let i = 0; i < 5; i++) this.burst({ at: i * .045, duration: .12, gain: .09 * strength,
        from: 540 + i * 110, to: 85 + i * 30, filter: 2000 });
    } else if (event === "sideFlame") {
      this.burst({ duration: .12, gain: .22 * strength, noise: true, filter: 2900 });
      this.burst({ duration: 1.12, gain: .36 * strength, noise: true, filter: 950 });
      this.burst({ duration: .85, gain: .15 * strength, from: 115, to: 45, filter: 420 });
    } else if (event === "fire") {
      this.burst({ duration: .5, gain: .38, noise: true, filter: 850 });
      this.burst({ duration: .3, gain: .2, from: 130, to: 38, filter: 700 });
    } else if (event === "water") {
      this.burst({ duration: .28, gain: .3, noise: true, filter: 2600 });
      this.burst({ duration: .22, gain: .13, from: 740, to: 170, type: "sine", filter: 2000 });
    } else if (event === "shrapnel") {
      for (let i = 0; i < 3; i++) {
        this.burst({ at: i * .055, duration: .065, gain: .3, noise: true, filter: 2300 });
        this.burst({ at: i * .055, duration: .07, gain: .12, from: 180, to: 55, filter: 700 });
      }
    } else if (event === "scream" || event === "painScream" || event === "femaleScream") {
      this.scream(strength, event !== "scream", event === "femaleScream");
    } else if (event === "fireHit") {
      this.burst({ duration: .45, gain: .35, noise: true, filter: 680 });
      for (let i = 0; i < 6; i++) this.burst({ at: i * .047, duration: .035, gain: .09, noise: true, filter: 2100 + i * 190 });
    } else if (event === "waterHit") {
      this.burst({ duration: .3, gain: .34, noise: true, filter: 3200 });
      for (let i = 0; i < 4; i++) this.burst({ at: .04 + i * .05, duration: .075, gain: .07, from: 1200 - i * 140, to: 400 + i * 70, filter: 2600 });
    } else if (event === "weaponHit") {
      this.burst({ duration: .12, gain: .24, noise: true, filter: 1500 });
      this.burst({ duration: .1, gain: .15, from: 280, to: 65, filter: 1200 });
    } else if (event === "start") {
      this.burst({ duration: .32, gain: .2, from: 45, to: 155, type: "sawtooth", filter: 650 });
      this.burst({ at: .1, duration: .2, gain: .13, from: 660, to: 660, filter: 2000 });
    } else if (event === "score") {
      // A bright three-note reward with a soft bell overtone. Every scored hit
      // plays, including two targets in one frame; the master limits the mix.
      [880, 1174.66, 1567.98].forEach((frequency, index) => {
        this.burst({ at: index * .075, duration: .19 + index * .035, gain: .14 * strength,
          from: frequency, to: frequency, type: "triangle", filter: 4600 });
        this.burst({ at: index * .075, duration: .12, gain: .028 * strength,
          from: frequency * 2, to: frequency * 2, filter: 6500 });
      });
      this.burst({ duration: .035, gain: .035 * strength, noise: true, filter: 4800 });
    } else if (event === "lap") {
      [523, 659, 784].forEach((frequency, index) => this.burst({ at: index * .085, duration: .16, gain: .1, from: frequency, to: frequency, filter: 3000 }));
    }
  }

  reset() {
    this.storm?.reset(); this.voiceLines.reset();
    for (const voice of this.voices) { try { voice.source.stop(); } catch {} }
    this.last.clear(); this.duckUntil = 0; this.stopSiren(true);
    this.sirenGain.gain.cancelScheduledValues(this.context.currentTime);this.sirenGain.gain.setValueAtTime(0,this.context.currentTime);
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true; this.reset(); this.storm?.dispose();
    this.sirenRequest.abort(); this.sirenBuffer = null; this.voiceLines.dispose(); this.sirenGain.disconnect();
    for (const source of [this.motor, this.sub, this.flutter, this.road.source, this.tires.source]) { source.stop(); source.disconnect(); }
    for (const node of [this.engine, this.body, this.master, this.compressor, ...this.nodes, this.road.filter, this.road.gain, this.tires.filter, this.tires.gain]) node.disconnect();
    if (this.context.close) this.context.close().catch(() => {});
  }
}
