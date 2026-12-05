import type { SkyThemeId } from '../types';

/**
 * Pure procedural WebAudio soundscape & adaptive winter music inspired by Cold Smoke (18_sound.js + 18b_music.js).
 * Zero external audio assets required; all voices run cleanly with soft smoothed parameters.
 */
class ColdSmokeAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windGainL: GainNode | null = null;
  private windGainR: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private glideGain: GainNode | null = null;
  private glideFilter: BiquadFilterNode | null = null;
  private carveGain: GainNode | null = null;
  private carveFilter: BiquadFilterNode | null = null;
  private padGain: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private noiseBuf: AudioBuffer | null = null;
  private enabled = true;
  private initialized = false;
  private lastAirborne = false;
  private nextNoteAt = 0;
  private chordStep = 0;

  private ensureInit(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.initialized && this.ctx) return this.ctx;

    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;

    try {
      const ctx = new Ctx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = this.enabled ? 0.42 : 0;
      master.connect(ctx.destination);
      this.masterGain = master;

      // 2-second white/pink noise loop buffer
      const sr = ctx.sampleRate;
      const len = sr * 2;
      const buf = ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + w * 0.099046;
          b1 = 0.963 * b1 + w * 0.2965164;
          b2 = 0.57 * b2 + w * 1.0526913;
          d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.14;
        }
      }
      this.noiseBuf = buf;

      // 1. Dual-ear Stereo Wind
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = buf;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 320;
      const splitter = ctx.createChannelSplitter(2);
      const windGainL = ctx.createGain();
      const windGainR = ctx.createGain();
      const merger = ctx.createChannelMerger(2);
      windGainL.gain.value = 0;
      windGainR.gain.value = 0;
      windSrc.connect(windFilter);
      windFilter.connect(splitter);
      splitter.connect(windGainL, 0);
      splitter.connect(windGainR, 1);
      windGainL.connect(merger, 0, 0);
      windGainR.connect(merger, 0, 1);
      merger.connect(master);
      windSrc.start();
      this.windFilter = windFilter;
      this.windGainL = windGainL;
      this.windGainR = windGainR;

      // 2. Dry Snow Base Glide Hiss
      const glideSrc = ctx.createBufferSource();
      glideSrc.buffer = buf;
      glideSrc.loop = true;
      const glideFilter = ctx.createBiquadFilter();
      glideFilter.type = 'bandpass';
      glideFilter.frequency.value = 2600;
      glideFilter.Q.value = 0.7;
      const glideGain = ctx.createGain();
      glideGain.gain.value = 0;
      glideSrc.connect(glideFilter);
      glideFilter.connect(glideGain);
      glideGain.connect(master);
      glideSrc.start();
      this.glideFilter = glideFilter;
      this.glideGain = glideGain;

      // 3. Edge Carve Snow Scrape (1.25 kHz resonant)
      const carveSrc = ctx.createBufferSource();
      carveSrc.buffer = buf;
      carveSrc.loop = true;
      const carveFilter = ctx.createBiquadFilter();
      carveFilter.type = 'bandpass';
      carveFilter.frequency.value = 1250;
      carveFilter.Q.value = 1.6;
      const carveGain = ctx.createGain();
      carveGain.gain.value = 0;
      carveSrc.connect(carveFilter);
      carveFilter.connect(carveGain);
      carveGain.connect(master);
      carveSrc.start();
      this.carveFilter = carveFilter;
      this.carveGain = carveGain;

      // 4. Minimalist Winter Detuned Pad (C# minor9 / Fmaj7 alpine ambience)
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 520;
      const padGain = ctx.createGain();
      padGain.gain.value = 0.045;
      padFilter.connect(padGain);
      padGain.connect(master);
      const baseFreqs = [138.59, 207.65, 246.94, 329.63]; // C#3 G#3 B3 E4
      baseFreqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.value = f;
        osc.detune.value = (idx - 1.5) * 4;
        const g = ctx.createGain();
        g.gain.value = 0.18;
        osc.connect(g);
        g.connect(padFilter);
        osc.start();
        this.padOscs.push(osc);
      });
      this.padGain = padGain;

      this.initialized = true;
      return ctx;
    } catch {
      return null;
    }
  }

  public unlockAndSetEnabled(enabled: boolean): void {
    this.enabled = enabled;
    const ctx = this.ensureInit();
    if (!ctx) return;
    if (ctx.state === 'suspended' && enabled) {
      ctx.resume().catch(() => {});
    }
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(enabled ? 0.42 : 0, ctx.currentTime, 0.08);
    }
  }

  public silence(): void {
    if (!this.ctx || !this.initialized) return;
    const now = this.ctx.currentTime;
    this.windGainL?.gain.setTargetAtTime(0, now, 0.12);
    this.windGainR?.gain.setTargetAtTime(0, now, 0.12);
    this.glideGain?.gain.setTargetAtTime(0, now, 0.08);
    this.carveGain?.gain.setTargetAtTime(0, now, 0.08);
  }

  public triggerLandingImpact(intensity = 0.7): void {
    if (!this.enabled) return;
    const ctx = this.ensureInit();
    if (!ctx || !this.masterGain || !this.noiseBuf) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.24);
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.min(0.65, intensity * 0.45), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.28);
  }

  public update(params: {
    enabled: boolean;
    speedKmh: number;
    lean: number;
    airborne: boolean;
    themeId: SkyThemeId;
    paused: boolean;
  }): void {
    if (!params.enabled || params.paused) {
      this.enabled = params.enabled;
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(
          params.enabled ? 0.22 : 0,
          this.ctx.currentTime,
          0.1
        );
      }
      this.silence();
      return;
    }

    this.enabled = true;
    const ctx = this.ensureInit();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    this.masterGain?.gain.setTargetAtTime(0.42, now, 0.1);

    const spdNorm = Math.min(1, params.speedKmh / 115);
    const carve = Math.min(1, Math.abs(params.lean));

    // Stereo wind buffeting + ear panning while leaning
    const windBase = 0.03 + Math.pow(spdNorm, 1.55) * 0.48;
    const pan = params.lean * 0.22;
    this.windGainL?.gain.setTargetAtTime(windBase * (1 - pan), now, 0.06);
    this.windGainR?.gain.setTargetAtTime(windBase * (1 + pan), now, 0.06);
    this.windFilter?.frequency.setTargetAtTime(220 + spdNorm * 950, now, 0.08);

    // Snow contact sounds mute while airborne
    if (params.airborne) {
      this.glideGain?.gain.setTargetAtTime(0, now, 0.04);
      this.carveGain?.gain.setTargetAtTime(0, now, 0.04);
    } else {
      if (this.lastAirborne) {
        this.triggerLandingImpact(0.45 + spdNorm * 0.55);
      }
      this.glideGain?.gain.setTargetAtTime(0.02 + spdNorm * 0.18, now, 0.06);
      this.glideFilter?.frequency.setTargetAtTime(1900 + spdNorm * 2800, now, 0.06);

      const scrape = carve * (0.12 + spdNorm * 0.48);
      this.carveGain?.gain.setTargetAtTime(scrape, now, 0.05);
      this.carveFilter?.frequency.setTargetAtTime(1050 + carve * 750, now, 0.06);
    }
    this.lastAirborne = params.airborne;

    // Gentle crystalline alpine plucks riding the ambient chord pad
    const nightBoost = params.themeId === 'night' || params.themeId === 'dusk' ? 1.25 : 0.9;
    this.padGain?.gain.setTargetAtTime(0.038 * nightBoost, now, 0.35);

    if (now >= this.nextNoteAt) {
      this.nextNoteAt = now + (params.airborne ? 0.55 : 1.15 - spdNorm * 0.45);
      const scale = [277.18, 329.63, 369.99, 415.3, 493.88, 554.37, 659.25];
      const freq = scale[(this.chordStep++ * 3 + (params.airborne ? 2 : 0)) % scale.length];
      if (this.masterGain) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.linearRampToValueAtTime(0.042 * (0.4 + spdNorm * 0.6), now + 0.04);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
        osc.connect(ng);
        ng.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 1.4);
      }
    }
  }
}

export const coldSmokeAudio = new ColdSmokeAudioEngine();
