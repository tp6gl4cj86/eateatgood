// Lightweight Web Audio API 8-bit chiptune SFX synthesizer (zero external audio files)

class RetroSfx {
  private ctx: AudioContext | null = null;
  public muted = false;
  private lastCoinAt = 0;
  private coinPitchStep = 0;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.08,
    delay = 0
  ) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  shoot() {
    this.tone(680, 290, 0.06, 'square', 0.04);
  }

  hit(crit = false) {
    if (crit) {
      this.tone(920, 440, 0.09, 'sawtooth', 0.07);
    } else {
      this.tone(240, 110, 0.05, 'triangle', 0.05);
    }
  }

  coin() {
    const now = performance.now();
    if (now - this.lastCoinAt < 450) {
      this.coinPitchStep = Math.min(8, this.coinPitchStep + 1);
    } else {
      this.coinPitchStep = 0;
    }
    this.lastCoinAt = now;
    const base = 740 * Math.pow(1.06, this.coinPitchStep);
    this.tone(base, base * 1.32, 0.075, 'sine', 0.06);
  }

  dash() {
    this.tone(420, 140, 0.12, 'sawtooth', 0.06);
    this.tone(640, 220, 0.09, 'triangle', 0.04, 0.02);
  }

  nova() {
    this.tone(180, 520, 0.18, 'sawtooth', 0.07);
    this.tone(520, 120, 0.22, 'triangle', 0.06, 0.06);
  }

  lightning() {
    this.tone(1280, 320, 0.09, 'sawtooth', 0.055);
    this.tone(860, 240, 0.08, 'square', 0.04, 0.04);
  }

  hurt() {
    this.tone(180, 65, 0.16, 'sawtooth', 0.09);
  }

  levelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, n, 0.12, 'square', 0.06, i * 0.065));
  }

  bossAlert() {
    this.tone(220, 165, 0.25, 'sawtooth', 0.09, 0);
    this.tone(220, 165, 0.25, 'sawtooth', 0.09, 0.28);
    this.tone(260, 110, 0.4, 'sawtooth', 0.1, 0.56);
  }

  victory() {
    const melody = [523.25, 659.25, 783.99, 659.25, 1046.5];
    melody.forEach((n, i) => this.tone(n, n, i === 4 ? 0.35 : 0.12, 'square', 0.07, i * 0.1));
  }

  gameOver() {
    const melody = [392, 349.23, 311.13, 261.63];
    melody.forEach((n, i) => this.tone(n, n * 0.96, 0.22, 'sawtooth', 0.07, i * 0.15));
  }
}

export const sfx = new RetroSfx();
