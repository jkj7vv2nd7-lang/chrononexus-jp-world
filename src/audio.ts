/**
 * ChronoNexus Era-Adaptive Audio & Visual-Cue Engine
 *
 * - Pairs the Neo-Museum ambient BGM (`assets/audio/chrono_ambient.mp3`) with a
 *   procedural Web Audio era-adaptive soundscape that shifts instrumentation as
 *   the player scrubs through history:
 *     • Ancient / Classical (< 1185): Traditional koto / lute pentatonic plucks
 *     • Feudal / Early Modern (1185–1799): Koto + warm drone & subtle temple bell
 *     • Industrial / 19th C. (1800–1919): Soft clockwork ticks + filtered brass swells
 *     • Modern / Contemporary (1920+): Warm analog synth pads + crystalline pulses
 * - Tactile micro-interaction SFX: crisp card-snap, hover tick, boss defeat impact.
 * - Silent / Commute Mode: mutes all audio and emits subtle visual cues instead.
 */

export type AudioEraBand = 'ancient' | 'feudal' | 'industrial' | 'modern';
export type VisualCueKind = 'gold' | 'cyan' | 'emerald' | 'crimson' | 'snap' | 'boss';

export class ChronoAudio {
  private ctx: AudioContext | null = null;
  private bgmEl: HTMLAudioElement | null = null;
  private muted = false;
  private commuteMode = false;
  private started = false;
  private lastTickTime = 0;
  private lastHoverTime = 0;

  // Era-adaptive ambient soundscape state
  private currentYear = 794;
  private eraBand: AudioEraBand = 'ancient';
  private ambientTimer: number | null = null;
  private ambientStep = 0;

  // Visual cue listener for Silent / Commute Mode
  private onVisualCue: ((kind: VisualCueKind) => void) | null = null;

  public setVisualCueHandler(handler: (kind: VisualCueKind) => void): void {
    this.onVisualCue = handler;
  }

  private emitVisualCue(kind: VisualCueKind): void {
    if (this.commuteMode && this.onVisualCue) {
      this.onVisualCue(kind);
    }
  }

  public unlock(): void {
    if (this.commuteMode || this.muted) return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.started) {
      this.started = true;
      this.startBgm();
      this.startEraAmbientLoop();
    }
  }

  private startBgm(): void {
    if (!this.bgmEl) {
      const el = new Audio('assets/audio/chrono_ambient.mp3');
      el.loop = true;
      el.volume = this.muted || this.commuteMode ? 0 : 0.2;
      this.bgmEl = el;
    }
    if (!this.muted && !this.commuteMode) {
      this.bgmEl.play().catch(() => {});
    }
  }

  public setCommuteMode(enabled: boolean): void {
    this.commuteMode = enabled;
    if (enabled) {
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // Ignore TTS cancel errors
      }
      if (this.bgmEl) {
        this.bgmEl.volume = 0;
        this.bgmEl.pause();
      }
      this.stopEraAmbientLoop();
      this.emitVisualCue('cyan');
    } else if (!this.muted) {
      if (this.bgmEl) {
        this.bgmEl.volume = 0.2;
        if (this.started) {
          this.bgmEl.play().catch(() => {});
        }
      }
      if (this.started) {
        this.startEraAmbientLoop();
      }
    }
  }

  public isCommuteMode(): boolean {
    return this.commuteMode;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    const effectiveMuted = this.muted || this.commuteMode;
    if (effectiveMuted) {
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // Ignore TTS cancel errors
      }
    }
    if (this.bgmEl) {
      this.bgmEl.volume = effectiveMuted ? 0 : 0.2;
      if (effectiveMuted) {
        this.bgmEl.pause();
      } else if (this.started) {
        this.bgmEl.play().catch(() => {});
      }
    }
    if (effectiveMuted) {
      this.stopEraAmbientLoop();
    } else if (this.started) {
      this.startEraAmbientLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted || this.commuteMode;
  }

  public getEraBand(): AudioEraBand {
    return this.eraBand;
  }

  public setEraYear(year: number): void {
    this.currentYear = year;
    const nextBand: AudioEraBand =
      year < 1185
        ? 'ancient'
        : year < 1800
          ? 'feudal'
          : year < 1920
            ? 'industrial'
            : 'modern';
    if (nextBand !== this.eraBand) {
      this.eraBand = nextBand;
      // Subtle harmonic cross-fade chime on era shift
      if (!this.isMuted() && this.ctx && this.started) {
        this.playEraBandTransition(nextBand);
      }
    }
  }

  private startEraAmbientLoop(): void {
    if (this.ambientTimer !== null) return;
    this.ambientTimer = window.setInterval(() => {
      if (this.isMuted() || !this.ctx || this.ctx.state !== 'running') return;
      this.scheduleEraAmbientPhrase(this.eraBand, this.ambientStep);
      this.ambientStep = (this.ambientStep + 1) % 8;
    }, 1550);
  }

  private stopEraAmbientLoop(): void {
    if (this.ambientTimer !== null) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
  }

  private playEraBandTransition(band: AudioEraBand): void {
    if (band === 'ancient') {
      // Koto pentatonic brush
      this.pluckKoto(293.66, 0.04, 0);
      this.pluckKoto(440.0, 0.035, 0.12);
    } else if (band === 'feudal') {
      // Resonant bronze temple bell harmonic
      this.tone(220, 0.9, 'sine', 0.04, 0, 218);
      this.tone(440, 0.55, 'triangle', 0.025, 0.04, 437);
    } else if (band === 'industrial') {
      // Clockwork escapement double-tick + brass fifth
      this.tone(1320, 0.025, 'triangle', 0.032, 0, 960);
      this.tone(980, 0.025, 'triangle', 0.026, 0.14, 760);
      this.filteredTone(196, 0.65, 'sawtooth', 520, 0.024, 0.08);
    } else {
      // Warm modern synth chord shimmer
      this.filteredTone(261.63, 0.8, 'triangle', 900, 0.028, 0);
      this.filteredTone(392.0, 0.85, 'sine', 1200, 0.024, 0.06);
    }
  }

  private scheduleEraAmbientPhrase(band: AudioEraBand, step: number): void {
    if (band === 'ancient') {
      // Japanese Yo/In-sen pentatonic koto & lute motif (D4, E4, G4, A4, B4, D5)
      const motif = [293.66, 329.63, 440.0, 392.0, 293.66, 493.88, 440.0, 587.33];
      const f = motif[step % motif.length];
      this.pluckKoto(f, 0.032, 0);
      if (step % 2 === 0) {
        this.pluckKoto(f * 0.5, 0.022, 0.42);
      }
    } else if (band === 'feudal') {
      // Feudal koto + shamisen fifths & occasional temple bell shimmer
      const motif = [261.63, 293.66, 349.23, 392.0, 440.0, 392.0, 349.23, 293.66];
      const f = motif[step % motif.length];
      this.pluckKoto(f, 0.028, 0);
      if (step % 4 === 0) {
        this.tone(146.83, 1.3, 'sine', 0.026, 0.1, 145.5);
      }
    } else if (band === 'industrial') {
      // 19th-century clockwork ticks + subtle brass/steam pulse
      this.tone(1420, 0.02, 'triangle', 0.024, 0, 980);
      this.tone(1080, 0.02, 'triangle', 0.018, 0.38, 820);
      this.tone(1420, 0.02, 'triangle', 0.022, 0.76, 980);
      if (step % 2 === 0) {
        const brassRoots = [130.81, 146.83, 164.81, 146.83];
        const root = brassRoots[(step / 2) % brassRoots.length];
        this.filteredTone(root, 0.95, 'sawtooth', 420, 0.022, 0.05);
        this.filteredTone(root * 1.5, 0.85, 'triangle', 680, 0.016, 0.12);
      }
    } else {
      // 20th/21st century warm modern synth pad + crystalline arpeggio
      const arp = [523.25, 659.25, 783.99, 987.77, 783.99, 659.25, 587.33, 783.99];
      const f = arp[step % arp.length];
      this.filteredTone(f * 0.5, 1.2, 'sine', 1100, 0.024, 0);
      this.tone(f, 0.32, 'triangle', 0.018, 0.25, f * 1.003);
      if (step % 4 === 0) {
        this.filteredTone(130.81, 1.45, 'sawtooth', 360, 0.018, 0);
      }
    }
  }

  private pluckKoto(freq: number, gainVal: number, delay = 0): void {
    if (this.isMuted() || !this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.994, now + 0.52);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(4800, freq * 5), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.4), now + 0.48);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    } catch {
      // Ignore audio errors
    }
  }

  private filteredTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    cutoff: number,
    gainVal: number,
    delay = 0
  ): void {
    if (this.isMuted() || !this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.18, duration * 0.3));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    } catch {
      // Ignore audio errors
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.08,
    delay = 0,
    endFreq?: number
  ): void {
    if (this.isMuted() || !this.ctx) return;
    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors on restricted environments
    }
  }

  public playClick(): void {
    this.tone(720, 0.055, 'triangle', 0.055, 0, 960);
  }

  /** Tactile crisp card-snap sound (flashcard flip, causality card lock, drawer snap) */
  public playCardSnap(): void {
    this.emitVisualCue('snap');
    if (this.isMuted() || !this.ctx) return;
    this.noiseBurst(0.028, 2800, 2.2, 0.085, 0);
    this.tone(420, 0.042, 'triangle', 0.065, 0, 740);
    this.tone(980, 0.032, 'sine', 0.035, 0.014, 1240);
  }

  /** Subtle hover tick for timeline nodes and 3D map pins */
  public playHoverTick(): void {
    const now = performance.now();
    if (now - this.lastHoverTime < 65) return;
    this.lastHoverTime = now;
    this.tone(1380, 0.018, 'sine', 0.018, 0, 1520);
  }

  public playScrubTick(): void {
    const now = performance.now();
    if (now - this.lastTickTime < 45) return;
    this.lastTickTime = now;
    const bandFreq =
      this.eraBand === 'ancient'
        ? 980
        : this.eraBand === 'feudal'
          ? 1100
          : this.eraBand === 'industrial'
            ? 1420
            : 1260;
    this.tone(bandFreq, 0.025, 'sine', 0.035, 0, bandFreq * 0.78);
  }

  public playTimeJump(): void {
    this.emitVisualCue('cyan');
    this.tone(240, 0.32, 'sine', 0.08, 0, 720);
    this.tone(523.25, 0.28, 'triangle', 0.06, 0.08);
    this.tone(783.99, 0.35, 'sine', 0.055, 0.16);
    this.tone(1046.5, 0.45, 'sine', 0.045, 0.24);
  }

  public playSyncLock(enabled: boolean): void {
    this.emitVisualCue(enabled ? 'cyan' : 'snap');
    if (enabled) {
      this.tone(440, 0.18, 'triangle', 0.07, 0, 660);
      this.tone(880, 0.34, 'sine', 0.065, 0.09);
    } else {
      this.tone(660, 0.15, 'triangle', 0.05, 0, 380);
    }
  }

  public playCorrect(combo = 1): void {
    this.emitVisualCue('emerald');
    const shift = Math.min(combo - 1, 6) * 45;
    this.tone(523.25 + shift, 0.16, 'triangle', 0.085, 0);
    this.tone(659.25 + shift, 0.2, 'triangle', 0.08, 0.08);
    this.tone(783.99 + shift, 0.32, 'sine', 0.075, 0.16);
  }

  public playWrong(): void {
    this.emitVisualCue('crimson');
    this.tone(220, 0.18, 'sawtooth', 0.05, 0, 165);
    this.tone(175, 0.24, 'triangle', 0.06, 0.1, 130);
  }

  public playEraUnlock(): void {
    this.emitVisualCue('gold');
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.42, 'triangle', 0.08, idx * 0.09);
    });
  }

  public playDominoStep(stepIndex: number): void {
    this.emitVisualCue('snap');
    const scale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
    const freq = scale[stepIndex % scale.length];
    this.tone(freq, 0.16, 'triangle', 0.085, 0, freq * 1.12);
    this.tone(freq * 1.5, 0.22, 'sine', 0.055, 0.04);
  }

  public playRipplePulse(): void {
    this.emitVisualCue('cyan');
    this.tone(180, 0.45, 'sine', 0.075, 0, 520);
    this.tone(360, 0.35, 'triangle', 0.045, 0.08, 720);
  }

  public playScaleTilt(): void {
    this.emitVisualCue('snap');
    this.tone(310, 0.12, 'triangle', 0.055, 0, 390);
  }

  public playBossHit(): void {
    this.emitVisualCue('gold');
    this.tone(160, 0.18, 'sawtooth', 0.07, 0, 95);
    this.tone(620, 0.24, 'triangle', 0.075, 0.05, 880);
  }

  public playBossDefeat(): void {
    this.emitVisualCue('boss');
    this.noiseBurst(0.14, 380, 1.2, 0.12, 0);
    this.tone(110, 0.42, 'sawtooth', 0.085, 0, 55);
    const fanfare = [392.0, 523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((n, idx) => {
      this.tone(n, 0.48, 'triangle', 0.085, 0.08 + idx * 0.08);
    });
  }

  private noiseBurst(
    duration: number,
    filterFreq: number,
    q: number,
    gainVal: number,
    delay = 0
  ): void {
    if (this.isMuted() || !this.ctx) return;
    try {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      filter.Q.value = q;

      const now = this.ctx.currentTime + delay;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors
    }
  }

  public playInventionSound(kind: 'press' | 'steam' | 'telegraph' | 'shamisen' | 'clock' | 'radio'): void {
    this.unlock();
    if (this.isMuted() || !this.ctx) {
      this.emitVisualCue('gold');
      return;
    }

    if (kind === 'press') {
      for (let cycle = 0; cycle < 3; cycle++) {
        const t = cycle * 0.42;
        this.tone(145, 0.08, 'sawtooth', 0.07, t, 92);
        this.noiseBurst(0.07, 420, 1.8, 0.12, t + 0.05);
        this.tone(90, 0.11, 'triangle', 0.11, t + 0.12, 48);
        this.noiseBurst(0.12, 1800, 2.2, 0.05, t + 0.24);
      }
    } else if (kind === 'steam') {
      for (let i = 0; i < 6; i++) {
        const t = i * 0.19;
        this.noiseBurst(0.12, 950 + (i % 2) * 350, 1.4, 0.11, t);
        this.tone(72, 0.1, 'triangle', 0.07, t, 52);
      }
      this.tone(587.33, 0.55, 'triangle', 0.08, 1.05, 580);
      this.tone(739.99, 0.55, 'sine', 0.06, 1.05, 732);
    } else if (kind === 'telegraph') {
      const pattern: Array<[number, number]> = [
        [0.0, 0.18],
        [0.24, 0.07],
        [0.37, 0.18],
        [0.64, 0.07],
        [0.77, 0.07],
        [0.9, 0.18],
        [1.16, 0.07],
        [1.29, 0.18],
      ];
      for (const [d, dur] of pattern) {
        this.tone(860, dur, 'square', 0.05, d);
      }
    } else if (kind === 'shamisen') {
      const notes = [293.66, 329.63, 392.0, 440.0, 587.33, 440.0, 392.0];
      notes.forEach((n, idx) => {
        const t = idx * 0.17;
        this.tone(n, 0.24, 'sawtooth', 0.06, t, n * 0.992);
        this.noiseBurst(0.03, 2400, 3.0, 0.06, t);
      });
    } else if (kind === 'clock') {
      for (let i = 0; i < 4; i++) {
        const t = i * 0.24;
        const f = i % 2 === 0 ? 1500 : 1120;
        this.tone(f, 0.035, 'triangle', 0.07, t, f * 0.7);
      }
      this.tone(330, 0.85, 'sine', 0.09, 1.0, 326);
      this.tone(660, 0.55, 'triangle', 0.04, 1.0, 654);
    } else if (kind === 'radio') {
      this.noiseBurst(0.45, 1600, 2.5, 0.08, 0);
      this.tone(320, 0.35, 'sine', 0.04, 0.08, 1280);
      this.tone(523.25, 0.28, 'sine', 0.07, 0.52);
      this.tone(659.25, 0.28, 'sine', 0.07, 0.74);
      this.tone(783.99, 0.48, 'sine', 0.08, 0.96);
    }
  }

  public playBeatTick(accent = false): void {
    const freq = accent ? 920 : 620;
    this.tone(freq, 0.04, 'triangle', accent ? 0.06 : 0.035, 0, freq * 0.78);
  }

  public playRhythmHit(perfect: boolean, combo = 1): void {
    this.emitVisualCue(perfect ? 'gold' : 'emerald');
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const base = scale[Math.max(0, combo - 1) % scale.length];
    if (perfect) {
      this.tone(base, 0.14, 'triangle', 0.09, 0);
      this.tone(base * 1.5, 0.22, 'sine', 0.07, 0.03);
    } else {
      this.tone(base * 0.9, 0.12, 'triangle', 0.065, 0);
    }
  }

  public playShieldBlock(): void {
    this.emitVisualCue('cyan');
    this.tone(420, 0.14, 'triangle', 0.08, 0, 840);
    this.tone(1260, 0.24, 'sine', 0.065, 0.05, 980);
  }

  public playFeverActivate(): void {
    this.emitVisualCue('gold');
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, idx) => {
      this.tone(f, 0.34, 'triangle', 0.075, idx * 0.055);
    });
  }

  public playRadarPing(accuracy01: number): void {
    this.emitVisualCue(accuracy01 >= 0.85 ? 'gold' : 'cyan');
    const freq = 420 + Math.round(accuracy01 * 560);
    this.tone(freq, 0.18, 'sine', 0.08, 0, freq * 1.15);
    if (accuracy01 >= 0.85) {
      this.tone(freq * 1.5, 0.28, 'triangle', 0.06, 0.07);
    }
  }
}
