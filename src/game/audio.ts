class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.playTone(480, 360, 0.05, 'triangle', 0.04);
  }

  public playParchment() {
    this.playTone(320, 440, 0.075, 'sine', 0.035);
    this.playTone(540, 620, 0.06, 'triangle', 0.025, 0.04);
  }

  public playHammer() {
    this.playTone(190, 95, 0.06, 'triangle', 0.042);
  }

  public playBuild() {
    this.playTone(185, 290, 0.085, 'triangle', 0.055, 0);
    this.playTone(290, 440, 0.1, 'triangle', 0.06, 0.06);
  }

  public playCompleteStructure() {
    [330, 440, 554.37, 659.25].forEach((f, idx) => {
      this.playTone(f, f * 1.01, 0.14, 'triangle', 0.055, idx * 0.065);
    });
  }

  public playResearchComplete() {
    [440, 554.37, 659.25, 880].forEach((f, idx) => {
      this.playTone(f, f * 1.01, 0.18, 'sine', 0.06, idx * 0.09);
    });
  }

  public playTrain() {
    this.playTone(420, 540, 0.085, 'triangle', 0.05, 0);
    this.playTone(540, 640, 0.11, 'triangle', 0.048, 0.07);
  }

  public playOrder() {
    this.playTone(460, 620, 0.06, 'sine', 0.04);
  }

  public playDeposit() {
    this.playTone(620, 790, 0.065, 'sine', 0.028);
  }

  public playHit(style: 'melee' | 'arrow' | 'laser' | 'arcane' = 'melee') {
    if (style === 'laser') {
      this.playTone(980, 260, 0.11, 'sawtooth', 0.04);
    } else if (style === 'arcane') {
      this.playTone(740, 410, 0.12, 'sine', 0.048);
      this.playTone(1020, 600, 0.1, 'triangle', 0.028, 0.03);
    } else if (style === 'arrow') {
      this.playTone(600, 300, 0.07, 'triangle', 0.035);
    } else {
      this.playTone(165, 82, 0.08, 'square', 0.038);
    }
  }

  public playSpell(kind: 'arcane_eye' | 'healing_rain' | 'lightning_storm') {
    if (kind === 'lightning_storm') {
      this.playTone(250, 62, 0.34, 'sawtooth', 0.08, 0);
      this.playTone(1180, 180, 0.22, 'square', 0.048, 0.02);
    } else if (kind === 'healing_rain') {
      [523, 659, 784, 1046].forEach((f, i) => {
        this.playTone(f, f * 1.03, 0.22, 'sine', 0.052, i * 0.07);
      });
    } else {
      this.playTone(440, 880, 0.28, 'sine', 0.055, 0);
      this.playTone(660, 990, 0.24, 'triangle', 0.038, 0.08);
    }
  }

  public playDiscover() {
    this.playTone(392, 523.25, 0.16, 'triangle', 0.055, 0);
    this.playTone(523.25, 659.25, 0.22, 'triangle', 0.055, 0.12);
  }

  public playTutorialStep() {
    this.playTone(587.33, 880, 0.18, 'sine', 0.06, 0);
  }

  public playEraAdvance() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.22, 'triangle', 0.07, idx * 0.11);
    });
  }

  public playWarHorn() {
    this.playTone(165, 146, 0.38, 'sawtooth', 0.065, 0);
    this.playTone(146, 130, 0.42, 'sawtooth', 0.06, 0.25);
  }

  public playDiplomacy() {
    this.playTone(523.25, 659.25, 0.15, 'sine', 0.05, 0);
    this.playTone(659.25, 783.99, 0.2, 'sine', 0.05, 0.1);
  }

  public playError() {
    this.playTone(200, 145, 0.12, 'sawtooth', 0.045);
  }
}

export const soundEngine = new SoundEngine();
