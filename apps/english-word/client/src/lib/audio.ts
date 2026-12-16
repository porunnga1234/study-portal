class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public grandMode = true;

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.12, delay = 0): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCorrect(): void {
    this.tone(587.33, 0.14, 'triangle', 0.12, 0); // D5
    this.tone(880.0, 0.25, 'triangle', 0.13, 0.055); // A5
    if (this.grandMode) {
      this.tone(1174.66, 0.36, 'sine', 0.09, 0.09); // D6 shimmer
      this.tone(1760.0, 0.4, 'sine', 0.05, 0.14); // A6 sparkle
    }
  }

  playCombo(combo: number): void {
    const semitoneShift = Math.min(combo, 10);
    const base = 523.25 * Math.pow(2, semitoneShift / 12);
    this.tone(base, 0.12, 'triangle', 0.13, 0);
    this.tone(base * 1.25, 0.15, 'triangle', 0.13, 0.05);
    this.tone(base * 1.5, 0.26, 'sine', 0.15, 0.1);
    if (this.grandMode) {
      this.tone(base * 2, 0.44, 'sine', 0.1, 0.14);
      this.tone(base * 2.5, 0.48, 'sine', 0.06, 0.19);
      this.tone(base * 0.5, 0.36, 'triangle', 0.1, 0);
    }
  }

  playMastered(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this.tone(f, 0.38, 'triangle', 0.13, idx * 0.055);
    });
    if (this.grandMode) {
      this.tone(130.81, 0.75, 'triangle', 0.13, 0); // Warm C3 bass
      this.tone(1318.5, 0.7, 'sine', 0.09, 0.22); // E6 harmonic crown
      this.tone(1567.98, 0.8, 'sine', 0.08, 0.28); // G6 shimmer
      this.tone(2093.0, 0.85, 'sine', 0.06, 0.34); // C7 sparkle
    }
  }

  playWrong(): void {
    this.tone(240, 0.14, 'sawtooth', 0.07, 0);
    this.tone(185, 0.2, 'sawtooth', 0.07, 0.09);
  }

  playTick(urgent = false): void {
    this.tone(urgent ? 980 : 660, 0.08, 'sine', urgent ? 0.12 : 0.07, 0);
    if (this.grandMode && urgent) {
      this.tone(196, 0.2, 'triangle', 0.11, 0); // Timpani pulse
    }
  }

  playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => this.tone(f, 0.36, 'triangle', 0.13, i * 0.08));
    if (this.grandMode) {
      this.tone(130.81, 0.9, 'triangle', 0.12, 0);
      this.tone(261.63, 0.85, 'sine', 0.1, 0.32);
      this.tone(1567.98, 0.9, 'sine', 0.09, 0.42);
    }
  }

  playDefeat(): void {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, i) => this.tone(f, 0.26, 'sine', 0.1, i * 0.1));
  }
}

export const soundEngine = new SoundEngine();

export function speakEnglish(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.trim());
    utter.lang = 'en-US';
    utter.rate = 0.96;
    const voices = window.speechSynthesis.getVoices();
    const enVoice =
      voices.find((v) => v.lang === 'en-US' && /google|samantha|natural|alex/i.test(v.name)) ??
      voices.find((v) => v.lang.startsWith('en'));
    if (enVoice) utter.voice = enVoice;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors in headless environments
  }
}
