const url = new URL('../../src/assets/neonboy-animaciones/neonkart/3 2 1 Countdown with Sound.mp3', import.meta.url).href;
// The four audible onsets in the supplied recording, including a short lead-in.
const cues = { 3: [.18, .96], 2: [1.14, .89], 1: [2.03, 1], 0: [3.08, 1.14] };
let loading;
export function loadCountdownBuffer() {
  return loading ??= fetch(url).then(response => {
    if (!response.ok) throw new Error('Countdown MP3: ' + response.status);
    return response.arrayBuffer();
  }).then(bytes => new OfflineAudioContext(2, 1, 44100).decodeAudioData(bytes));
}

export class KartCountdownTrack {
  constructor() { this.buffer = null; this.source = null; this.cueValue = null; this.offset = 0; this.paused = false; }
  async load() { this.buffer = await loadCountdownBuffer(); }
  cue(value, context, output, offset = 0) {
    this.stop(); this.cueValue = value; this.context = context; this.output = output; this.offset = offset; this.paused = false;
    this.play();
  }
  play() {
    const cue = cues[this.cueValue];
    if (!cue || !this.buffer || !this.context || this.offset >= cue[1]) return;
    const source = this.context.createBufferSource(); source.buffer = this.buffer;
    const level = this.context.createGain(); level.gain.value = .8;
    source.connect(level); level.connect(this.output);
    this.source = source; this.startedAt = this.context.currentTime;
    source.onended = () => { source.disconnect(); level.disconnect(); if (this.source === source) { this.source = null; this.offset = cue[1]; } };
    source.start(0, cue[0] + this.offset, cue[1] - this.offset);
  }
  setPaused(value) {
    if (this.paused === value) return;
    this.paused = value;
    if (value && this.source) {
      this.offset += Math.max(0, this.context.currentTime - this.startedAt);
      const source = this.source; this.source = null; source.stop();
    } else if (!value) this.play();
  }
  stop() {
    if (this.source) { const source = this.source; this.source = null; source.stop(); }
    this.cueValue = null; this.offset = 0; this.paused = false;
  }
}
