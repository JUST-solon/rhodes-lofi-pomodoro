import { AmbientChannelId } from '../types';

interface SynthTrackDef {
  bpm: number;
  chords: number[][];
  melodyScale: number[];
  bassLine: number[];
  swing: number;
  filterFreq: number;
  vinylLevel: number;
}

const SYNTH_TRACKS: SynthTrackDef[] = [
  // 0: Rhodes Island Midnight Tea (Warm Fmaj7 - Em7 - Dm7 - Cmaj7)
  {
    bpm: 74,
    chords: [
      [53, 57, 60, 64, 67], // Fmaj9
      [52, 55, 59, 62, 67], // Em7(11)
      [50, 53, 57, 60, 64], // Dm9
      [48, 52, 55, 59, 62], // Cmaj9
    ],
    melodyScale: [64, 67, 69, 71, 72, 74, 76, 79],
    bassLine: [41, 40, 38, 36],
    swing: 0.08,
    filterFreq: 1450,
    vinylLevel: 0.04,
  },
  // 1: Lungmen Rainy Alley Lo-Fi (Dreamy Eb major / C minor jazzy)
  {
    bpm: 70,
    chords: [
      [48, 55, 58, 62, 63], // Cm9
      [53, 56, 60, 63, 67], // Fm9
      [46, 53, 56, 60, 62], // Bb13
      [51, 55, 58, 62, 65], // Ebmaj9
    ],
    melodyScale: [63, 65, 67, 70, 72, 74, 75, 79],
    bassLine: [36, 41, 34, 39],
    swing: 0.11,
    filterFreq: 1200,
    vinylLevel: 0.055,
  },
  // 2: Sunset on the Landship Deck (Uplifting Dmaj9 - Bm7 - Gmaj9 - A13)
  {
    bpm: 80,
    chords: [
      [50, 54, 57, 61, 64], // Dmaj9
      [47, 50, 54, 57, 61], // Bm9
      [43, 47, 50, 54, 57], // Gmaj9
      [45, 49, 52, 55, 59], // A9
    ],
    melodyScale: [62, 64, 66, 69, 71, 73, 74, 78],
    bassLine: [38, 35, 31, 33],
    swing: 0.06,
    filterFreq: 1750,
    vinylLevel: 0.03,
  },
  // 3: Kazdel Starlight & Embers (Moody Am9 - Fmaj7 - Dm9 - E7b9)
  {
    bpm: 66,
    chords: [
      [45, 52, 55, 59, 60], // Am9
      [41, 48, 52, 55, 57], // Fmaj9
      [50, 53, 57, 60, 64], // Dm9
      [40, 44, 50, 53, 59], // E7b9
    ],
    melodyScale: [60, 62, 64, 67, 69, 71, 72, 76],
    bassLine: [33, 29, 38, 28],
    swing: 0.09,
    filterFreq: 1100,
    vinylLevel: 0.05,
  },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface AmbientNodeBundle {
  gain: GainNode;
  stop: () => void;
}

export class LofiAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambientMasterGain: GainNode | null = null;

  private isMusicPlaying = false;
  private musicVolume = 0.55;
  private currentSynthIndex = 0;
  private stepTimer: number | null = null;
  private stepCount = 0;
  private vinylNode: { stop: () => void; gain: GainNode } | null = null;

  // Custom local audio element playback
  private customAudioEl: HTMLAudioElement | null = null;
  private customSourceNode: MediaElementAudioSourceNode | null = null;
  private isUsingCustomTrack = false;

  // Official Arknights JP / CN Operator Voice playback
  private voiceAudioEl: HTMLAudioElement | null = null;
  private voiceVolume = 0.88;
  private voiceMuted = false;

  // Ambient channels
  private ambientVolumes: Record<AmbientChannelId, number> = {
    rain: 0,
    wind: 0,
    cafe: 0,
    fire: 0,
    keyboard: 0,
    ship: 0,
  };
  private ambientNodes: Partial<Record<AmbientChannelId, AmbientNodeBundle>> = {};

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.masterGain);

      this.ambientMasterGain = this.ctx.createGain();
      this.ambientMasterGain.gain.value = 0.85;
      this.ambientMasterGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number, color: 'white' | 'pink' | 'brown'): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      if (color === 'white') {
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      } else if (color === 'pink') {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
          b6 = white * 0.115926;
        }
      } else {
        let last = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (last + 0.02 * white) / 1.02;
          last = data[i];
          data[i] *= 3.2;
        }
      }
    }
    return buffer;
  }

  // Soft Rhodes-style electric piano chord note
  private triggerRhodesNote(midi: number, time: number, duration: number, velocity: number, filterFreq: number) {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    const baseFreq = midiToFreq(midi);
    // Slight warm Lo-Fi detune
    osc1.frequency.setValueAtTime(baseFreq, time);
    osc2.frequency.setValueAtTime(baseFreq * 2.002, time);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, time);
    osc2Gain.gain.exponentialRampToValueAtTime(0.01, time + 0.45);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, time);
    filter.Q.value = 1.2;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(velocity, time + 0.025);
    env.gain.exponentialRampToValueAtTime(velocity * 0.42, time + duration * 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.06);
    osc2.stop(time + duration + 0.06);
  }

  private triggerSoftKick(time: number) {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);

    env.gain.setValueAtTime(0.28, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  private triggerSoftSnare(time: number) {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;
    const buf = this.createNoiseBuffer(ctx, 0.15, 'white');
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.8;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.09, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.14);
  }

  private triggerSoftHat(time: number, accent = false) {
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;
    const buf = this.createNoiseBuffer(ctx, 0.06, 'white');
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;

    const env = ctx.createGain();
    env.gain.setValueAtTime(accent ? 0.045 : 0.022, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.055);
  }

  private startVinylCrackle(level: number) {
    this.stopVinylCrackle();
    if (!this.ctx || !this.musicGain) return;
    const ctx = this.ctx;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      // Gentle dust crackle + very faint tape hiss
      let sample = (Math.random() * 2 - 1) * 0.06;
      if (Math.random() < 0.0005) {
        sample += (Math.random() * 2 - 1) * 0.9;
      }
      data[i] = sample;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 2600;
    hp.Q.value = 0.6;

    const gain = ctx.createGain();
    gain.gain.value = level;

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicGain);
    src.start();
    this.vinylNode = {
      gain,
      stop: () => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      },
    };
  }

  private stopVinylCrackle() {
    if (this.vinylNode) {
      this.vinylNode.stop();
      this.vinylNode = null;
    }
  }

  private runSynthStep() {
    if (!this.isMusicPlaying || this.isUsingCustomTrack || !this.ctx) return;
    const track = SYNTH_TRACKS[this.currentSynthIndex % SYNTH_TRACKS.length];
    const eighthMs = (60 / track.bpm / 2) * 1000;
    const now = this.ctx.currentTime + 0.03;

    const barStep = this.stepCount % 8; // 8 eighth-notes per bar
    const chordIdx = Math.floor(this.stepCount / 8) % track.chords.length;
    const chord = track.chords[chordIdx];
    const swingOffset = barStep % 2 === 1 ? (eighthMs / 1000) * track.swing : 0;
    const t = now + swingOffset;

    // Warm chord strum on beat 1 (and subtle ghost on beat 4.5)
    if (barStep === 0) {
      chord.forEach((midi, idx) => {
        this.triggerRhodesNote(midi, t + idx * 0.022, (60 / track.bpm) * 3.8, 0.075, track.filterFreq);
      });
      // Deep warm bass
      this.triggerRhodesNote(track.bassLine[chordIdx], t, (60 / track.bpm) * 3.6, 0.14, 420);
    } else if (barStep === 5 && Math.random() < 0.45) {
      const note = chord[Math.floor(Math.random() * chord.length)];
      this.triggerRhodesNote(note + 12, t, 0.9, 0.04, track.filterFreq);
    }

    // Gentle sparse Lo-Fi melody pluck
    if ((barStep === 2 || barStep === 4 || barStep === 6 || barStep === 7) && Math.random() < 0.42) {
      const melNote = track.melodyScale[Math.floor(Math.random() * track.melodyScale.length)];
      this.triggerRhodesNote(melNote, t, 1.3, 0.055, track.filterFreq + 300);
    }

    // Laid-back Lo-Fi drum pattern
    if (barStep === 0 || (barStep === 5 && Math.random() < 0.65)) {
      this.triggerSoftKick(t);
    }
    if (barStep === 4) {
      this.triggerSoftSnare(t);
    }
    if (barStep % 2 === 0 || Math.random() < 0.5) {
      this.triggerSoftHat(t, barStep === 2 || barStep === 6);
    }

    this.stepCount++;
    this.stepTimer = window.setTimeout(() => this.runSynthStep(), eighthMs);
  }

  public playSynthTrack(presetIndex: number) {
    this.ensureContext();
    this.stopCustomAudio();
    this.isUsingCustomTrack = false;
    this.currentSynthIndex = presetIndex % SYNTH_TRACKS.length;
    this.isMusicPlaying = true;
    this.stepCount = 0;

    if (this.stepTimer !== null) {
      clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    const track = SYNTH_TRACKS[this.currentSynthIndex];
    this.startVinylCrackle(track.vinylLevel);
    this.runSynthStep();
  }

  public playCustomAudio(url: string) {
    const ctx = this.ensureContext();
    this.pauseMusic();
    this.isUsingCustomTrack = true;
    this.isMusicPlaying = true;

    if (!this.customAudioEl) {
      this.customAudioEl = new Audio();
      this.customAudioEl.loop = true;
      this.customAudioEl.crossOrigin = 'anonymous';
      this.customSourceNode = ctx.createMediaElementSource(this.customAudioEl);
      if (this.musicGain) {
        this.customSourceNode.connect(this.musicGain);
      }
    }
    this.customAudioEl.src = url;
    void this.customAudioEl.play();
  }

  private stopCustomAudio() {
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
  }

  public pauseMusic() {
    this.isMusicPlaying = false;
    if (this.stepTimer !== null) {
      clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    this.stopVinylCrackle();
    this.stopCustomAudio();
  }

  public setMusicVolume(vol: number) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.05);
    }
  }

  public setVoiceVolume(vol: number) {
    this.voiceVolume = Math.max(0, Math.min(1, vol));
    if (this.voiceAudioEl) {
      this.voiceAudioEl.volume = this.voiceMuted ? 0 : this.voiceVolume;
    }
  }

  public setVoiceMuted(muted: boolean) {
    this.voiceMuted = muted;
    if (this.voiceAudioEl) {
      this.voiceAudioEl.volume = muted ? 0 : this.voiceVolume;
      if (muted) this.voiceAudioEl.pause();
    }
  }

  public stopVoice() {
    if (this.voiceAudioEl) {
      this.voiceAudioEl.pause();
      this.voiceAudioEl.currentTime = 0;
    }
  }

  public playVoice(url: string, callbacks?: { onStart?: () => void; onEnd?: () => void }) {
    if (this.voiceMuted) return;
    if (!this.voiceAudioEl) {
      this.voiceAudioEl = new Audio();
      this.voiceAudioEl.preload = 'auto';
    }
    const el = this.voiceAudioEl;
    el.pause();
    el.volume = this.voiceVolume;
    el.onplay = () => callbacks?.onStart?.();
    el.onended = () => callbacks?.onEnd?.();
    el.onerror = () => callbacks?.onEnd?.();
    el.src = url;
    void el.play().catch(() => {
      // Browser autoplay policy may block before first user gesture; gracefully ignore
      callbacks?.onEnd?.();
    });
  }

  // Soft chime when Pomodoro completes
  public playChime(type: 'focusDone' | 'breakDone' | 'click' | 'achievement') {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    const now = ctx.currentTime;

    const notes =
      type === 'focusDone'
        ? [64, 67, 71, 76]
        : type === 'breakDone'
        ? [60, 64, 67]
        : type === 'achievement'
        ? [67, 71, 74, 79]
        : [72];

    notes.forEach((m, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * (type === 'click' ? 0 : 0.09);
      osc.frequency.setValueAtTime(midiToFreq(m), t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(type === 'click' ? 0.04 : 0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + (type === 'click' ? 0.08 : 0.9));
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  // Ambient 6-channel synthesizer
  public setAmbientVolume(channel: AmbientChannelId, volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.ambientVolumes[channel] = clamped;

    if (clamped <= 0.005) {
      const existing = this.ambientNodes[channel];
      if (existing) {
        existing.stop();
        delete this.ambientNodes[channel];
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!this.ambientNodes[channel]) {
      this.ambientNodes[channel] = this.createAmbientChannel(ctx, channel);
    }
    const bundle = this.ambientNodes[channel];
    if (bundle) {
      bundle.gain.gain.setTargetAtTime(clamped * 0.45, ctx.currentTime, 0.12);
    }
  }

  private createAmbientChannel(ctx: AudioContext, channel: AmbientChannelId): AmbientNodeBundle {
    const gain = ctx.createGain();
    gain.gain.value = 0.001;
    gain.connect(this.ambientMasterGain!);

    const cleanups: (() => void)[] = [];

    if (channel === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 5, 'pink');
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1150;
      bp.Q.value = 0.45;
      src.connect(bp);
      bp.connect(gain);
      src.start();
      cleanups.push(() => { src.stop(); src.disconnect(); });
    } else if (channel === 'wind') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 6, 'brown');
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 340;
      bp.Q.value = 2.4;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);

      src.connect(bp);
      bp.connect(gain);
      src.start();
      lfo.start();
      cleanups.push(() => { src.stop(); lfo.stop(); src.disconnect(); });
    } else if (channel === 'cafe') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 6, 'pink');
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 620;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 180;
      src.connect(lp);
      lp.connect(hp);
      hp.connect(gain);
      src.start();
      cleanups.push(() => { src.stop(); src.disconnect(); });
    } else if (channel === 'fire') {
      // Warm rumble + random ember pops
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 5, 'brown');
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 280;
      src.connect(lp);
      lp.connect(gain);
      src.start();

      const popBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const d = popBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        d[i] = Math.random() < 0.0016 ? (Math.random() * 2 - 1) * 0.85 : 0;
      }
      const popSrc = ctx.createBufferSource();
      popSrc.buffer = popBuf;
      popSrc.loop = true;
      const popHp = ctx.createBiquadFilter();
      popHp.type = 'bandpass';
      popHp.frequency.value = 2400;
      popSrc.connect(popHp);
      popHp.connect(gain);
      popSrc.start();

      cleanups.push(() => { src.stop(); popSrc.stop(); });
    } else if (channel === 'keyboard') {
      // Subtle soft PRTS typing taps
      const intervalId = window.setInterval(() => {
        if (!this.ctx || this.ambientVolumes.keyboard <= 0.01) return;
        if (Math.random() < 0.55) return;
        const t = this.ctx.currentTime;
        const clickBuf = this.createNoiseBuffer(this.ctx, 0.02, 'white');
        const clickSrc = this.ctx.createBufferSource();
        clickSrc.buffer = clickBuf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1800 + Math.random() * 1400;
        filter.Q.value = 2.0;
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.28, t);
        env.gain.exponentialRampToValueAtTime(0.001, t + 0.018);
        clickSrc.connect(filter);
        filter.connect(env);
        env.connect(gain);
        clickSrc.start(t);
        clickSrc.stop(t + 0.022);
      }, 165);
      cleanups.push(() => clearInterval(intervalId));
    } else if (channel === 'ship') {
      // Rhodes Island Landship subtle low ambient hum
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.value = 62;
      osc2.frequency.value = 93;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 140;
      const subGain = ctx.createGain();
      subGain.gain.value = 0.25;
      osc1.connect(lp);
      osc2.connect(lp);
      lp.connect(subGain);
      subGain.connect(gain);
      osc1.start();
      osc2.start();
      cleanups.push(() => { osc1.stop(); osc2.stop(); });
    }

    return {
      gain,
      stop: () => {
        cleanups.forEach((fn) => {
          try {
            fn();
          } catch {
            // ignore
          }
        });
        try {
          gain.disconnect();
        } catch {
          // ignore
        }
      },
    };
  }

  /** Authentic crisp Arknights PRTS mechanical UI sound effects */
  public playArknightsSfx(kind: 'tile' | 'deploy' | 'back' = 'tile') {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    const now = ctx.currentTime;

    if (kind === 'deploy') {
      // Crisp 3-pulse tactical deployment lock-in chime
      [660, 880, 1320].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.055);
        gain.gain.setValueAtTime(0.001, now + i * 0.055);
        gain.gain.linearRampToValueAtTime(0.11, now + i * 0.055 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.18);
        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.2);
      });
    } else if (kind === 'back') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(310, now + 0.075);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.09);
    } else {
      // Crisp PRTS tile click (short filtered metallic pulse)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.032);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.045);
    }
  }

  public dispose() {
    this.pauseMusic();
    (Object.keys(this.ambientNodes) as AmbientChannelId[]).forEach((k) => {
      this.ambientNodes[k]?.stop();
      delete this.ambientNodes[k];
    });
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const lofiAudio = new LofiAudioEngine();
