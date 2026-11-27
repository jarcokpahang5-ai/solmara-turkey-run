// SoundBank: every sound in Gobble Run is synthesized live with the
// Web Audio API. No audio files ship with the game, so it plays fully
// offline and the whole soundtrack fits in this one file.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.master = null;
  }

  // Browsers only let audio start after a user gesture; call this from
  // the first key press or click and it becomes a no-op afterwards.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
      this.master = this.context.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.context.destination);
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  tone(freqStart, freqEnd, duration, type, volume, when = 0) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  gobble() {
    // A turkey's gobble: two quick low blips, then a wobbling third.
    this.tone(340, 180, 0.09, 'square', 0.25);
    this.tone(300, 160, 0.09, 'square', 0.25, 0.1);
    this.tone(420, 200, 0.16, 'sawtooth', 0.18, 0.2);
  }

  jump() {
    this.tone(280, 620, 0.16, 'sine', 0.22);
  }

  flap() {
    this.tone(420, 760, 0.12, 'triangle', 0.18);
  }

  dash() {
    this.tone(180, 900, 0.2, 'sawtooth', 0.14);
  }

  corn() {
    this.tone(880, 880, 0.07, 'sine', 0.22);
    this.tone(1320, 1320, 0.1, 'sine', 0.2, 0.07);
  }

  pumpkin() {
    this.tone(523, 523, 0.09, 'triangle', 0.24);
    this.tone(659, 659, 0.09, 'triangle', 0.24, 0.09);
    this.tone(784, 784, 0.14, 'triangle', 0.24, 0.18);
  }

  thud() {
    this.tone(140, 60, 0.22, 'sine', 0.35);
  }

  knifeWhistle() {
    this.tone(1400, 500, 0.35, 'sine', 0.1);
  }

  caught() {
    // A sad little descending sting for the farmer's victory.
    const notes = [392, 330, 262, 196];
    notes.forEach((note, i) => this.tone(note, note * 0.94, 0.28, 'triangle', 0.26, i * 0.22));
  }

  escaped() {
    // A bright little fanfare for reaching the woods.
    const notes = [523, 659, 784, 1047];
    notes.forEach((note, i) => this.tone(note, note, 0.22, 'triangle', 0.24, i * 0.13));
    this.tone(1319, 1319, 0.4, 'sine', 0.2, 0.55);
  }

  stageClear() {
    this.tone(659, 659, 0.1, 'triangle', 0.2);
    this.tone(880, 880, 0.16, 'triangle', 0.2, 0.1);
  }
}
