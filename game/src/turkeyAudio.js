// Turkey Run sound: every effect is synthesised live with WebAudio oscillators,
// so the game ships no audio files and never touches the network.
export class TurkeyAudio {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  ensureContext() {
    if (!this.context) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) this.context = new Ctor();
    }
    if (this.context && this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freqFrom, freqTo, seconds, type, volume) {
    if (this.muted || !this.context) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(this.context.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  jumpSound() { this.blip(300, 620, 0.16, 'sine', 0.16); }
  doubleJumpSound() { this.blip(420, 840, 0.14, 'sine', 0.14); }
  slideSound() { this.blip(220, 120, 0.18, 'triangle', 0.10); }
  cornSound() { this.blip(880, 1320, 0.12, 'sine', 0.18); }
  hideSound() { this.blip(500, 240, 0.25, 'triangle', 0.12); }
  stumbleSound() { this.blip(180, 60, 0.3, 'sawtooth', 0.2); }
  alarmSound() { this.blip(660, 660, 0.1, 'square', 0.08); this.blip(660, 660, 0.1, 'square', 0.08); }
  caughtSound() { this.blip(400, 50, 0.7, 'sawtooth', 0.22); }
  escapeSound() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.blip(f, f, 0.22, 'sine', 0.18), i * 130);
    });
  }

  // The turkey's gobble: a burst of short descending clucks.
  gobbleSound() {
    if (this.muted || !this.context) return;
    [520, 430, 470, 360, 400, 300].forEach((f, i) => {
      setTimeout(() => this.blip(f, f * 0.82, 0.07, 'square', 0.1), i * 70);
    });
  }
}
