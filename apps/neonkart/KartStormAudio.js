// Rain and rolling thunder share the game's AudioContext and volume bus.
// Nodes are created lazily only for the Floralis circuit.
export class KartStormAudio {
  constructor(context, destination) {
    this.context = context; this.destination = destination; this.voices = new Set(); this.rain = null; this.lastThunder = 0;
    const length = context.sampleRate * 8;
    this.buffer = context.createBuffer(2, length, context.sampleRate);
    let seed = 8901;
    for (let channel = 0; channel < 2; channel++) {
      const samples = this.buffer.getChannelData(channel);
      for (let i = 0; i < length; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; samples[i] = seed / 2147483648 - 1; }
    }
  }
  update(active, serial) {
    if (active && !this.rain) {
      const c = this.context, source = c.createBufferSource(), high = c.createBiquadFilter(), low = c.createBiquadFilter(), gain = c.createGain();
      source.buffer = this.buffer; source.loop = true;
      high.type = 'highpass'; high.frequency.value = 650;
      low.type = 'lowpass'; low.frequency.value = 6800;
      gain.gain.setValueAtTime(0, c.currentTime); gain.gain.setTargetAtTime(.085, c.currentTime, .35);
      source.connect(high); high.connect(low); low.connect(gain); gain.connect(this.destination); source.start();
      this.rain = { source, nodes: [source, high, low, gain] };
    } else if (!active) this.stop();
    // Consume inactive events so unmuting never replays a missed thunderclap.
    if (serial !== this.lastThunder && serial > this.lastThunder && active) this.thunder();
    this.lastThunder = serial;
  }
  thunder() {
    const c = this.context, now = c.currentTime, source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
    source.buffer = this.buffer; source.playbackRate.value = .78;
    filter.type = 'lowpass'; filter.Q.value = .6;
    filter.frequency.setValueAtTime(1700, now); filter.frequency.exponentialRampToValueAtTime(110, now + 3.6);
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(.65, now + .035);
    gain.gain.exponentialRampToValueAtTime(.18, now + .38);
    gain.gain.linearRampToValueAtTime(.3, now + .78);
    gain.gain.exponentialRampToValueAtTime(.0001, now + 4.5);
    source.connect(filter); filter.connect(gain); gain.connect(this.destination);
    const voice = { source, nodes: [source, filter, gain] }; this.voices.add(voice);
    source.onended = () => { voice.nodes.forEach(n => n.disconnect()); this.voices.delete(voice); };
    source.start(now); source.stop(now + 4.6);
  }
  stop() {
    if (this.rain) { this.rain.source.stop(); this.rain.nodes.forEach(n => n.disconnect()); this.rain = null; }
    for (const voice of this.voices) { try { voice.source.stop(); } catch {} voice.nodes.forEach(n => n.disconnect()); }
    this.voices.clear();
  }
  reset() { this.stop(); this.lastThunder = 0; }
  dispose() { this.stop(); this.buffer = null; }
}
