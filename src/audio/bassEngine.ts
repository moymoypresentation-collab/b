import { BassSettings, EQ_BANDS, ToneWaveform } from '../types/audio';

function createSaturationCurve(amount = 28): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const k = Math.max(1, amount);
  const deg = Math.PI / 180;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

class BassAudioEngine {
  private ctx: AudioContext | null = null;
  private inputBus: GainNode | null = null;
  private preampNode: GainNode | null = null;
  private subShelfFilter: BiquadFilterNode | null = null;
  private punchFilter: BiquadFilterNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private dryGain: GainNode | null = null;
  private warmthFilter: BiquadFilterNode | null = null;
  private waveShaper: WaveShaperNode | null = null;
  private warmthGain: GainNode | null = null;
  private sumBus: GainNode | null = null;
  private limiterNode: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private objectUrl: string | null = null;

  private synthTimer: number | null = null;
  private synthStep = 0;
  private activeGrooveId: string | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private toneOsc: OscillatorNode | null = null;
  private toneGain: GainNode | null = null;
  private sweepRaf: number | null = null;

  private freqArray: Uint8Array<ArrayBuffer> | null = null;
  private currentSettings: BassSettings | null = null;
  private unlocked = false;

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      this.buildGraph(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.unlocked) {
      this.unlockIOSAudio(this.ctx);
    }
    return this.ctx;
  }

  private unlockIOSAudio(ctx: AudioContext) {
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      this.unlocked = true;
    } catch {
      // Ignore if context is not ready yet
    }
  }

  private buildGraph(ctx: AudioContext) {
    this.inputBus = ctx.createGain();
    this.preampNode = ctx.createGain();
    this.subShelfFilter = ctx.createBiquadFilter();
    this.subShelfFilter.type = 'lowshelf';
    this.subShelfFilter.frequency.value = 65;

    this.punchFilter = ctx.createBiquadFilter();
    this.punchFilter.type = 'peaking';
    this.punchFilter.frequency.value = 120;
    this.punchFilter.Q.value = 1.05;

    this.eqFilters = EQ_BANDS.map((band) => {
      const filter = ctx.createBiquadFilter();
      filter.type = band.type;
      filter.frequency.value = band.freq;
      if (band.type === 'peaking') {
        filter.Q.value = 1.1;
      }
      filter.gain.value = 0;
      return filter;
    });

    this.dryGain = ctx.createGain();
    this.dryGain.gain.value = 1;

    this.warmthFilter = ctx.createBiquadFilter();
    this.warmthFilter.type = 'lowpass';
    this.warmthFilter.frequency.value = 185;
    this.warmthFilter.Q.value = 0.7;

    this.waveShaper = ctx.createWaveShaper();
    this.waveShaper.curve = createSaturationCurve(32);
    this.waveShaper.oversample = '2x';

    this.warmthGain = ctx.createGain();
    this.warmthGain.gain.value = 0;

    this.sumBus = ctx.createGain();

    this.limiterNode = ctx.createDynamicsCompressor();
    this.limiterNode.threshold.value = -1.5;
    this.limiterNode.knee.value = 6;
    this.limiterNode.ratio.value = 12;
    this.limiterNode.attack.value = 0.002;
    this.limiterNode.release.value = 0.14;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.9;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.78;
    this.freqArray = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

    // Chain: input -> preamp -> subShelf -> punch -> eq[0..5]
    this.inputBus.connect(this.preampNode);
    this.preampNode.connect(this.subShelfFilter);
    this.subShelfFilter.connect(this.punchFilter);

    let lastNode: AudioNode = this.punchFilter;
    for (const eq of this.eqFilters) {
      lastNode.connect(eq);
      lastNode = eq;
    }

    // Parallel Dry + Harmonic Sub Warmth
    lastNode.connect(this.dryGain);
    this.dryGain.connect(this.sumBus);

    lastNode.connect(this.warmthFilter);
    this.warmthFilter.connect(this.waveShaper);
    this.waveShaper.connect(this.warmthGain);
    this.warmthGain.connect(this.sumBus);

    // Output limiter + analyser
    this.sumBus.connect(this.limiterNode);
    this.limiterNode.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    // Pre-generate crisp noise buffer for groove hi-hats
    const sr = ctx.sampleRate;
    const nBuf = ctx.createBuffer(1, Math.floor(sr * 0.12), sr);
    const data = nBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = nBuf;

    if (this.currentSettings) {
      this.applySettings(this.currentSettings);
    }
  }

  public applySettings(settings: BassSettings) {
    this.currentSettings = settings;
    if (!this.ctx || !this.subShelfFilter || !this.punchFilter || !this.preampNode) {
      return;
    }

    const now = this.ctx.currentTime;
    const tau = 0.025;

    if (settings.bypassed) {
      this.subShelfFilter.gain.setTargetAtTime(0, now, tau);
      this.punchFilter.gain.setTargetAtTime(0, now, tau);
      this.eqFilters.forEach((f) => f.gain.setTargetAtTime(0, now, tau));
      this.warmthGain?.gain.setTargetAtTime(0, now, tau);
      this.dryGain?.gain.setTargetAtTime(1, now, tau);
      this.preampNode.gain.setTargetAtTime(1, now, tau);
    } else {
      this.subShelfFilter.frequency.setTargetAtTime(settings.subFreqHz, now, tau);
      this.subShelfFilter.gain.setTargetAtTime(settings.subBoostDb, now, tau);

      this.punchFilter.gain.setTargetAtTime(settings.punchDb, now, tau);

      settings.eqBands.forEach((db, idx) => {
        const filter = this.eqFilters[idx];
        if (filter) {
          filter.gain.setTargetAtTime(db, now, tau);
        }
      });

      const warmthMix = (settings.warmthPct / 100) * 0.65;
      this.warmthGain?.gain.setTargetAtTime(warmthMix, now, tau);
      this.dryGain?.gain.setTargetAtTime(1 - warmthMix * 0.25, now, tau);

      // Gentle headroom compensation when pushing heavy sub boosts
      const maxBoost = Math.max(0, settings.subBoostDb + Math.max(0, settings.eqBands[0]) * 0.4);
      const preampDb = settings.limiterEnabled ? -Math.min(7.5, maxBoost * 0.34) : 0;
      const preampLin = Math.pow(10, preampDb / 20);
      this.preampNode.gain.setTargetAtTime(preampLin, now, tau);
    }

    if (this.limiterNode) {
      this.limiterNode.threshold.setTargetAtTime(settings.limiterEnabled ? -1.5 : 0, now, tau);
      this.limiterNode.ratio.setTargetAtTime(settings.limiterEnabled ? 12 : 1, now, tau);
    }

    if (this.masterGain) {
      const gainLin = Math.max(0, Math.min(1.2, settings.outputGainPct / 100));
      this.masterGain.gain.setTargetAtTime(gainLin, now, tau);
    }
  }

  public getSpectrumData(): Uint8Array | null {
    if (!this.analyser || !this.freqArray) return null;
    this.analyser.getByteFrequencyData(this.freqArray);
    return this.freqArray;
  }

  public getSampleRate(): number {
    return this.ctx?.sampleRate ?? 48000;
  }

  public getCompressorReductionDb(): number {
    if (!this.limiterNode) return 0;
    return this.limiterNode.reduction;
  }

  public getComputedCurve(
    frequencies: Float32Array<ArrayBuffer>,
    settings: BassSettings
  ): Float32Array {
    const out = new Float32Array(frequencies.length);
    if (settings.bypassed) return out;

    const ctx = this.ctx;
    if (ctx && this.subShelfFilter && this.punchFilter && this.eqFilters.length === 6) {
      const mag = new Float32Array(new ArrayBuffer(frequencies.length * 4));
      const phase = new Float32Array(new ArrayBuffer(frequencies.length * 4));

      // Accumulate dB response from all active filters
      this.subShelfFilter.getFrequencyResponse(frequencies, mag, phase);
      for (let i = 0; i < frequencies.length; i++) {
        out[i] += 20 * Math.log10(Math.max(1e-5, mag[i]));
      }

      this.punchFilter.getFrequencyResponse(frequencies, mag, phase);
      for (let i = 0; i < frequencies.length; i++) {
        out[i] += 20 * Math.log10(Math.max(1e-5, mag[i]));
      }

      for (const filter of this.eqFilters) {
        filter.getFrequencyResponse(frequencies, mag, phase);
        for (let i = 0; i < frequencies.length; i++) {
          out[i] += 20 * Math.log10(Math.max(1e-5, mag[i]));
        }
      }
      return out;
    }

    // Fallback analytic approximation before AudioContext is resumed
    for (let i = 0; i < frequencies.length; i++) {
      const f = frequencies[i];
      const shelfRatio = 1 / (1 + Math.pow(f / settings.subFreqHz, 2));
      let db = settings.subBoostDb * shelfRatio;
      const punchDist = Math.log2(f / 120);
      db += settings.punchDb * Math.exp(-(punchDist * punchDist) * 2.2);
      EQ_BANDS.forEach((b, idx) => {
        const d = Math.log2(f / b.freq);
        if (b.type === 'lowshelf') {
          db += settings.eqBands[idx] * (1 / (1 + Math.pow(f / b.freq, 2)));
        } else if (b.type === 'highshelf') {
          db += settings.eqBands[idx] * (1 / (1 + Math.pow(b.freq / f, 2)));
        } else {
          db += settings.eqBands[idx] * Math.exp(-(d * d) * 2.5);
        }
      });
      out[i] = db;
    }
    return out;
  }

  // --- Audio Element (Local Files from iOS Files / iCloud Drive) ---
  public attachAudioElement(el: HTMLAudioElement) {
    this.audioEl = el;
  }

  public loadAudioFile(file: File): string {
    const ctx = this.ensureContext();
    this.stopSynth();
    this.stopTone();

    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
    }
    this.objectUrl = URL.createObjectURL(file);

    if (this.audioEl) {
      if (!this.mediaSource) {
        this.mediaSource = ctx.createMediaElementSource(this.audioEl);
        if (this.inputBus) {
          this.mediaSource.connect(this.inputBus);
        }
      }
      this.audioEl.src = this.objectUrl;
      this.audioEl.load();
    }

    this.updateMediaSession(file.name.replace(/\.[^/.]+$/, ''), 'SubPulse DSP · Local Track');
    return this.objectUrl;
  }

  public async playFile(): Promise<void> {
    this.ensureContext();
    this.stopSynth();
    this.stopTone();
    if (this.audioEl) {
      await this.audioEl.play();
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'playing';
      }
    }
  }

  public pauseFile(): void {
    if (this.audioEl) {
      this.audioEl.pause();
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'paused';
      }
    }
  }

  // --- Built-in Synth Grooves for Immediate Bass A/B Testing ---
  public startSynth(grooveId: string, bpm: number, title: string) {
    const ctx = this.ensureContext();
    this.pauseFile();
    this.stopTone();
    this.stopSynth();

    this.activeGrooveId = grooveId;
    this.synthStep = 0;

    const sixteenthMs = (60 / bpm / 4) * 1000;
    this.triggerGrooveStep(ctx, grooveId, 0);
    this.synthStep = 1;

    this.synthTimer = window.setInterval(() => {
      if (!this.ctx || !this.activeGrooveId) return;
      this.triggerGrooveStep(this.ctx, this.activeGrooveId, this.synthStep);
      this.synthStep = (this.synthStep + 1) % 16;
    }, sixteenthMs);

    this.updateMediaSession(title, 'SubPulse Built-In Bass Reference');
  }

  public stopSynth() {
    if (this.synthTimer !== null) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    this.activeGrooveId = null;
  }

  private triggerGrooveStep(ctx: AudioContext, grooveId: string, step: number) {
    if (!this.inputBus) return;
    const now = ctx.currentTime;

    if (grooveId === 'trap-808') {
      // Heavy 808 pattern: steps 0, 6, 10
      if (step === 0 || step === 6 || step === 10) {
        const freq = step === 10 ? 41.2 : 46.25; // E1 / F#1 sub-bass
        this.play808(ctx, now, freq, step === 6 ? 0.35 : 0.62);
      }
      if (step === 4 || step === 12) {
        this.playSnareSnap(ctx, now);
      }
      if (step % 2 === 0 || step === 7 || step === 15) {
        this.playHiHat(ctx, now, step % 4 === 0 ? 0.14 : 0.08);
      }
    } else if (grooveId === 'deep-house') {
      // 4-on-the-floor kick
      if (step % 4 === 0) {
        this.play808(ctx, now, 55, 0.24);
      }
      // Offbeat rolling bass
      if (step === 2 || step === 3 || step === 6 || step === 10 || step === 14 || step === 15) {
        const note = step === 14 ? 73.4 : step === 15 ? 65.4 : 55;
        this.playBassPluck(ctx, now, note, 0.16);
      }
      if (step % 4 === 2) {
        this.playHiHat(ctx, now, 0.16);
      }
    } else {
      // Lo-fi warmth
      if (step === 0 || step === 7 || step === 10) {
        this.play808(ctx, now, step === 7 ? 51.9 : 58.3, 0.32);
      }
      if (step === 4 || step === 12) {
        this.playSnareSnap(ctx, now, 0.15);
      }
      if (step === 0 || step === 8) {
        this.playWarmChord(ctx, now, step === 0 ? [220, 261.6, 329.6] : [196, 246.9, 293.7]);
      }
    }
  }

  private play808(ctx: AudioContext, time: number, targetFreq: number, dur: number) {
    if (!this.inputBus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(targetFreq * 2.6, time);
    osc.frequency.exponentialRampToValueAtTime(targetFreq, time + 0.045);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.68, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(this.inputBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playBassPluck(ctx: AudioContext, time: number, freq: number, dur: number) {
    if (!this.inputBus) return;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, time);
    lp.frequency.exponentialRampToValueAtTime(110, time + dur);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.28, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.inputBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playWarmChord(ctx: AudioContext, time: number, freqs: number[]) {
    if (!this.inputBus) return;
    freqs.forEach((f) => {
      if (!this.inputBus) return;
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, time);
      lp.type = 'lowpass';
      lp.frequency.value = 900;
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.065, time + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.65);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.inputBus);
      osc.start(time);
      osc.stop(time + 0.7);
    });
  }

  private playHiHat(ctx: AudioContext, time: number, level = 0.12) {
    if (!this.inputBus || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.inputBus);
    src.start(time);
    src.stop(time + 0.06);
  }

  private playSnareSnap(ctx: AudioContext, time: number, level = 0.24) {
    if (!this.inputBus || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.inputBus);
    src.start(time);
    src.stop(time + 0.12);
  }

  // --- Tone & Sweep Calibration Generator ---
  public startTone(freqHz: number, waveform: ToneWaveform = 'sine') {
    const ctx = this.ensureContext();
    this.pauseFile();
    this.stopSynth();
    this.stopTone();

    if (!this.inputBus) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = waveform;
    osc.frequency.setValueAtTime(freqHz, ctx.currentTime);

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.38, ctx.currentTime + 0.03);

    osc.connect(gain);
    gain.connect(this.inputBus);
    osc.start();

    this.toneOsc = osc;
    this.toneGain = gain;
  }

  public setToneFrequency(freqHz: number) {
    if (this.toneOsc && this.ctx) {
      this.toneOsc.frequency.setTargetAtTime(freqHz, this.ctx.currentTime, 0.02);
    }
  }

  public setToneWaveform(waveform: ToneWaveform) {
    if (this.toneOsc) {
      this.toneOsc.type = waveform;
    }
  }

  public startLogSweep(
    startHz: number,
    endHz: number,
    durationSec: number,
    waveform: ToneWaveform,
    onFreqUpdate: (hz: number) => void,
    onDone: () => void
  ) {
    this.startTone(startHz, waveform);
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const t = Math.min(1, elapsed / durationSec);
      // Logarithmic sweep feels linear to human ears
      const currentHz = startHz * Math.pow(endHz / startHz, t);
      this.setToneFrequency(currentHz);
      onFreqUpdate(Math.round(currentHz * 10) / 10);

      if (t < 1 && this.toneOsc) {
        this.sweepRaf = requestAnimationFrame(tick);
      } else {
        this.stopTone();
        onDone();
      }
    };
    this.sweepRaf = requestAnimationFrame(tick);
  }

  public stopTone() {
    if (this.sweepRaf !== null) {
      cancelAnimationFrame(this.sweepRaf);
      this.sweepRaf = null;
    }
    if (this.toneGain && this.ctx) {
      try {
        this.toneGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.015);
      } catch {
        // Ignore
      }
    }
    if (this.toneOsc) {
      const osc = this.toneOsc;
      setTimeout(() => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Ignore
        }
      }, 40);
      this.toneOsc = null;
      this.toneGain = null;
    }
  }

  public updateMediaSession(title: string, artist: string) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist,
        album: 'SubPulse iOS Bass Engine',
        artwork: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
    } catch {
      // Ignore if MediaMetadata unsupported
    }
  }
}

export const bassEngine = new BassAudioEngine();
