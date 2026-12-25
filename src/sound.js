// Gentle, zero-dependency Web Audio ambient chime & pad for Niyoti's birthday wish

class AmbientAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.loopTimer = null;
    this.step = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.22;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return true;
  }

  playNote(freq, duration = 4.2, gainPeak = 0.14, delay = 0) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime + delay;

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.18;

    osc.connect(filter);
    osc2.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  playOpenChime() {
    if (!this.ensureContext()) return;
    // Warm Fmaj9 arpeggio
    const notes = [174.61, 220.0, 261.63, 329.63, 392.0, 523.25];
    notes.forEach((n, i) => {
      this.playNote(n, 4.8, 0.11, i * 0.16);
    });
    this.startLoop();
  }

  startLoop() {
    if (this.loopTimer) return;
    const chords = [
      [174.61, 261.63, 329.63, 392.0], // Fmaj9
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [196.0, 246.94, 293.66, 392.0],  // G6
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
    ];
    this.loopTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const chord = chords[this.step % chords.length];
      chord.forEach((n, i) => {
        this.playNote(n, 5.2, 0.065, i * 0.22);
      });
      this.step += 1;
    }, 4600);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(
        this.muted ? 0 : 0.22,
        this.ctx.currentTime,
        0.15
      );
    }
    return this.muted;
  }

  stop() {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }
}

export const ambientAudio = new AmbientAudio();
