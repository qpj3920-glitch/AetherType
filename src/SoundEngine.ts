import type { ClassType, EquippedSkins } from './types';

export type SfxSkin = EquippedSkins['sfxSkinId'];

export interface SoundEngineOptions {
  classType: ClassType;
  sfxSkin: SfxSkin;
  volume?: number;
  muted?: boolean;
}

interface ToneOptions {
  freq: number;
  to?: number;
  type?: OscillatorType;
  dur: number;
  gain: number;
  attack?: number;
  detune?: number;
  filter?: number;
  filterType?: BiquadFilterType;
  send?: number;
  when?: number;
}

interface NoiseOptions {
  dur: number;
  gain: number;
  freq: number;
  filterType?: BiquadFilterType;
  q?: number;
  send?: number;
  when?: number;
}

const CLASS_ROOT: Record<ClassType, number> = {
  SWORD: 196,
  MAGE: 261.63,
  TAOIST: 146.83,
};

const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private wetSend: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  private classType: ClassType;
  private skin: SfxSkin;
  private volume: number;
  private muted: boolean;
  private lastKeyAt = 0;
  private dead = false;

  constructor(options: SoundEngineOptions) {
    this.classType = options.classType;
    this.skin = options.sfxSkin;
    this.volume = clamp(options.volume ?? 0.6, 0, 1);
    this.muted = options.muted ?? false;
  }

  get isReady(): boolean {
    return this.ctx !== null && !this.dead;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  setClassType(classType: ClassType): void {
    this.classType = classType;
  }

  setSfxSkin(skin: SfxSkin): void {
    this.skin = skin;
  }

  setVolume(volume: number): void {
    this.volume = clamp(volume, 0, 1);
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
  }

  async unlock(): Promise<void> {
    if (this.dead) return;
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        /* the next gesture will try again */
      }
    }
  }

  private ensure(): AudioContext | null {
    if (this.dead) return null;
    if (this.ctx) return this.ctx;
    const globalWindow = window as unknown as { webkitAudioContext?: typeof AudioContext };
    const Ctor =
      typeof AudioContext !== 'undefined' ? AudioContext : globalWindow.webkitAudioContext;
    if (!Ctor) return null;

    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : this.volume;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 20;
    limiter.ratio.value = 9;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.22;

    const reverb = ctx.createConvolver();
    reverb.buffer = this.buildImpulse(ctx, 2.4, 2.4);
    const wetSend = ctx.createGain();
    wetSend.gain.value = 1;
    wetSend.connect(reverb);
    reverb.connect(master);

    master.connect(limiter);
    limiter.connect(ctx.destination);

    this.ctx = ctx;
    this.master = master;
    this.wetSend = wetSend;
    this.noise = this.buildNoise(ctx);
    return ctx;
  }

  private buildNoise(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 1.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let previous = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      previous = previous * 0.3 + white * 0.7;
      data[i] = previous;
    }
    return buffer;
  }

  private buildImpulse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < length; i += 1) {
        const t = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
      }
    }
    return buffer;
  }

  private route(node: AudioNode, send: number): void {
    if (!this.ctx || !this.master) return;
    node.connect(this.master);
    if (send > 0 && this.wetSend) {
      const sendGain = this.ctx.createGain();
      sendGain.gain.value = clamp(send, 0, 1);
      node.connect(sendGain);
      sendGain.connect(this.wetSend);
    }
  }

  private tone(options: ToneOptions): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted) return;
    const t0 = ctx.currentTime + 0.001 + (options.when ?? 0);
    const dur = Math.max(0.03, options.dur);
    const osc = ctx.createOscillator();
    osc.type = options.type ?? 'sine';
    osc.frequency.setValueAtTime(Math.max(20, options.freq), t0);
    if (options.to !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.to), t0 + dur);
    }
    if (options.detune) osc.detune.setValueAtTime(options.detune, t0);

    const gain = ctx.createGain();
    const attack = options.attack ?? 0.004;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.gain), t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    let head: AudioNode = osc;
    if (options.filter) {
      const filter = ctx.createBiquadFilter();
      filter.type = options.filterType ?? 'lowpass';
      filter.frequency.setValueAtTime(options.filter, t0);
      filter.Q.value = 1.1;
      head.connect(filter);
      head = filter;
    }
    head.connect(gain);
    this.route(gain, options.send ?? 0);

    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  private noiseHit(options: NoiseOptions): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noise || this.muted) return;
    const t0 = ctx.currentTime + 0.001 + (options.when ?? 0);
    const dur = Math.max(0.02, options.dur);
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = options.filterType ?? 'bandpass';
    filter.frequency.setValueAtTime(options.freq, t0);
    filter.Q.value = options.q ?? 0.9;
    source.connect(filter);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.gain), t0 + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    filter.connect(gain);
    this.route(gain, options.send ?? 0);

    source.start(t0);
    source.stop(t0 + dur + 0.05);
  }

  private bell(freq: number, dur: number, gain: number, send: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted) return;
    const t0 = ctx.currentTime + 0.001;
    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, t0);

    const modulator = ctx.createOscillator();
    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(freq * 2.01, t0);
    const modGain = ctx.createGain();
    modGain.gain.setValueAtTime(freq * 1.1, t0);
    modGain.gain.exponentialRampToValueAtTime(freq * 0.04, t0 + Math.max(0.08, dur * 0.55));
    modulator.connect(modGain);
    modGain.connect(carrier.frequency);

    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, t0);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.003);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    carrier.connect(envelope);
    this.route(envelope, send);

    carrier.start(t0);
    modulator.start(t0);
    carrier.stop(t0 + dur + 0.05);
    modulator.stop(t0 + dur + 0.05);
  }

  private pluck(freq: number, gain: number, dur: number, send: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted) return;
    const t0 = ctx.currentTime + 0.001;
    const partials = [1, 2.01, 3.02, 4.07];
    partials.forEach((partial, index) => {
      const osc = ctx.createOscillator();
      osc.type = index === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * partial, t0);
      const env = ctx.createGain();
      const level = gain / Math.pow(index + 1, 1.5);
      const life = dur / (1 + index * 0.6);
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), t0 + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + life);
      osc.connect(env);
      this.route(env, send * (1 - index * 0.15));
      osc.start(t0);
      osc.stop(t0 + life + 0.05);
    });
  }

  private keyNote(step: number): number {
    const root = CLASS_ROOT[this.classType];
    const index = step % PENTATONIC.length;
    const octave = Math.floor(step / PENTATONIC.length);
    return root * Math.pow(2, (PENTATONIC[index] + octave * 12) / 12);
  }

  playKey(combo: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted || this.dead) return;
    const now = performance.now();
    if (now - this.lastKeyAt < 16) return;
    this.lastKeyAt = now;

    const step = clamp(combo, 0, 23);
    const freq = this.keyNote(step);

    switch (this.skin) {
      case 'MECH_BLUE':
        this.tone({ freq: freq * 4, type: 'square', dur: 0.03, gain: 0.028, filter: 6000 });
        this.noiseHit({ dur: 0.012, gain: 0.016, freq: 7200, filterType: 'highpass' });
        break;
      case 'GUQIN':
        this.pluck(freq * 0.75, 0.05, 0.34, 0.28);
        break;
      case 'CRYSTAL':
        this.tone({ freq: freq * 2, dur: 0.2, gain: 0.024, send: 0.55 });
        this.tone({ freq: freq * 3.02, dur: 0.14, gain: 0.012, send: 0.65, when: 0.006 });
        break;
      case 'SWORD':
        this.noiseHit({ dur: 0.03, gain: 0.03, freq: 5200, filterType: 'highpass' });
        this.tone({ freq: freq * 3, type: 'triangle', dur: 0.045, gain: 0.02, filter: 5200 });
        break;
      case 'BELL':
        this.bell(freq * 2, 0.42, 0.02, 0.45);
        break;
      case 'DRUM':
        this.tone({ freq: freq * 0.5, to: freq * 0.34, type: 'sine', dur: 0.11, gain: 0.05, filter: 900 });
        this.noiseHit({ dur: 0.03, gain: 0.012, freq: 600, filterType: 'lowpass' });
        break;
      case 'STORM':
        this.noiseHit({ dur: 0.05, gain: 0.026, freq: 6400, filterType: 'highpass' });
        this.tone({ freq: freq * 2.5, to: freq * 1.2, type: 'sawtooth', dur: 0.07, gain: 0.014, filter: 6200 });
        break;
      case 'FLUTE':
        this.tone({ freq, type: 'sine', dur: 0.26, gain: 0.03, send: 0.3 });
        this.tone({ freq: freq * 2, type: 'sine', dur: 0.16, gain: 0.008, when: 0.006 });
        this.noiseHit({ dur: 0.035, gain: 0.008, freq: 2600, filterType: 'bandpass', q: 1.2 });
        break;
      case 'ZITHER':
        this.pluck(freq * 1.5, 0.045, 0.28, 0.3);
        break;
      case 'THUNDER':
        this.noiseHit({ dur: 0.12, gain: 0.03, freq: 900, filterType: 'lowpass' });
        this.tone({ freq: freq * 1.5, to: freq, type: 'sawtooth', dur: 0.09, gain: 0.018, filter: 4200 });
        break;
      case 'HORN':
        this.tone({ freq: freq * 0.5, to: freq * 0.48, type: 'sawtooth', dur: 0.14, gain: 0.03, filter: 1200 });
        break;
      default:
        if (this.classType === 'SWORD') {
          this.tone({ freq: freq * 2, type: 'square', dur: 0.032, gain: 0.02, filter: 3400 });
          this.noiseHit({ dur: 0.014, gain: 0.014, freq: 3200, filterType: 'highpass' });
        } else if (this.classType === 'MAGE') {
          this.bell(freq * 1.5, 0.16, 0.022, 0.3);
        } else {
          this.pluck(freq, 0.04, 0.22, 0.2);
        }
        break;
    }
  }

  playMiss(): void {
    if (!this.ctx || this.muted) return;
    this.tone({ freq: 150, to: 78, type: 'sawtooth', dur: 0.19, gain: 0.07, filter: 680 });
    this.noiseHit({ dur: 0.09, gain: 0.035, freq: 420, filterType: 'bandpass', q: 0.7 });
  }

  playWordHit(options: { damage: number; crit: boolean; combo: number }): void {
    if (!this.ctx || this.muted) return;
    const intensity = clamp(options.damage / 70, 0.55, 1.5);

    if (this.classType === 'SWORD') {
      this.noiseHit({ dur: 0.22, gain: 0.09 * intensity, freq: 2400, filterType: 'bandpass', q: 1.4 });
      this.noiseHit({ dur: 0.13, gain: 0.05 * intensity, freq: 520, filterType: 'lowpass', when: 0.02 });
      this.tone({ freq: 1180, to: 340, type: 'sawtooth', dur: 0.16, gain: 0.045, filter: 5200 });
    } else if (this.classType === 'MAGE') {
      this.tone({ freq: 110, to: 42, type: 'sine', dur: 0.4, gain: 0.16 * intensity, send: 0.3 });
      this.bell(784, 0.6, 0.05 * intensity, 0.55);
      this.tone({ freq: 1568, to: 2093, type: 'sine', dur: 0.24, gain: 0.02, send: 0.5, when: 0.04 });
    } else {
      this.noiseHit({ dur: 0.05, gain: 0.07 * intensity, freq: 1600, filterType: 'highpass' });
      this.noiseHit({ dur: 0.05, gain: 0.04, freq: 900, filterType: 'highpass', when: 0.06 });
      this.pluck(294, 0.1 * intensity, 0.7, 0.4);
      this.pluck(392, 0.06 * intensity, 0.55, 0.4);
    }

    if (this.skin === 'MECH_BLUE') {
      this.tone({ freq: 1400, to: 220, type: 'square', dur: 0.12, gain: 0.05, filter: 5000 });
      this.noiseHit({ dur: 0.08, gain: 0.03, freq: 3200, filterType: 'highpass', when: 0.03 });
    } else if (this.skin === 'GUQIN') {
      const root = CLASS_ROOT[this.classType];
      this.pluck(root * 2, 0.06, 0.9, 0.5);
      this.pluck(root * 3, 0.05, 0.75, 0.5);
    } else if (this.skin === 'CRYSTAL') {
      [1046, 1318, 1568].forEach((freq, index) => {
        this.tone({ freq, type: 'sine', dur: 0.5, gain: 0.02, send: 0.7, when: index * 0.04 });
      });
    } else if (this.skin === 'SWORD') {
      this.noiseHit({ dur: 0.16, gain: 0.06 * intensity, freq: 4200, filterType: 'highpass', when: 0.01 });
      this.tone({ freq: 2100, to: 640, type: 'triangle', dur: 0.18, gain: 0.035, filter: 6800 });
    } else if (this.skin === 'BELL') {
      this.bell(523.25, 0.9, 0.045 * intensity, 0.6);
      this.bell(1046.5, 0.6, 0.02, 0.5);
    } else if (this.skin === 'DRUM') {
      this.tone({ freq: 92, to: 48, type: 'sine', dur: 0.3, gain: 0.12 * intensity });
      this.noiseHit({ dur: 0.08, gain: 0.04 * intensity, freq: 380, filterType: 'lowpass', when: 0.01 });
    } else if (this.skin === 'STORM') {
      this.noiseHit({ dur: 0.3, gain: 0.06 * intensity, freq: 5600, filterType: 'highpass' });
      this.tone({ freq: 2400, to: 260, type: 'sawtooth', dur: 0.26, gain: 0.03, filter: 7000 });
    } else if (this.skin === 'FLUTE') {
      this.tone({ freq: 880, to: 1174, type: 'sine', dur: 0.5, gain: 0.03 * intensity, send: 0.45 });
      this.noiseHit({ dur: 0.14, gain: 0.014, freq: 3000, filterType: 'bandpass', q: 1.1 });
    } else if (this.skin === 'ZITHER') {
      const root = CLASS_ROOT[this.classType];
      this.pluck(root * 2, 0.07, 0.8, 0.45);
      this.pluck(root * 3, 0.05, 0.6, 0.45);
    } else if (this.skin === 'THUNDER') {
      this.noiseHit({ dur: 0.5, gain: 0.08 * intensity, freq: 700, filterType: 'lowpass' });
      this.tone({ freq: 90, to: 38, type: 'sine', dur: 0.45, gain: 0.12 * intensity });
    } else if (this.skin === 'HORN') {
      this.tone({ freq: 116, to: 110, type: 'sawtooth', dur: 0.4, gain: 0.06 * intensity, filter: 1400 });
      this.tone({ freq: 233, type: 'sawtooth', dur: 0.32, gain: 0.024, filter: 1800 });
    }

    if (options.crit) {
      this.bell(1568, 0.55, 0.07, 0.65);
      this.tone({ freq: 2093, to: 2637, type: 'sine', dur: 0.3, gain: 0.03, send: 0.5, when: 0.05 });
    }
  }

  playHeal(): void {
    if (!this.ctx || this.muted) return;
    [523.25, 659.25, 783.99].forEach((freq, index) => {
      this.tone({ freq, type: 'sine', dur: 0.5, gain: 0.035, send: 0.45, when: index * 0.07 });
    });
  }

  playFreeze(): void {
    if (!this.ctx || this.muted) return;
    this.bell(1760, 0.9, 0.06, 0.7);
    this.tone({ freq: 2637, type: 'sine', dur: 0.7, gain: 0.018, send: 0.8, when: 0.05 });
    this.noiseHit({ dur: 0.5, gain: 0.025, freq: 6800, filterType: 'highpass', send: 0.6 });
  }

  playBossAttack(): void {
    if (!this.ctx || this.muted) return;
    this.tone({ freq: 76, to: 30, type: 'sine', dur: 0.55, gain: 0.22 });
    this.noiseHit({ dur: 0.3, gain: 0.1, freq: 320, filterType: 'lowpass' });
    this.tone({ freq: 220, to: 96, type: 'sawtooth', dur: 0.25, gain: 0.03, filter: 500 });
  }

  playBossSkill(): void {
    if (!this.ctx || this.muted) return;
    [110, 116.54, 164.81].forEach((freq, index) => {
      this.tone({
        freq,
        type: 'sawtooth',
        dur: 1.1,
        gain: 0.022,
        attack: 0.18,
        filter: 820,
        send: 0.6,
        when: index * 0.05,
      });
    });
  }

  playCastWarning(): void {
    if (!this.ctx || this.muted) return;
    this.tone({ freq: 58, to: 44, type: 'sine', dur: 0.16, gain: 0.09 });
    this.tone({ freq: 58, to: 44, type: 'sine', dur: 0.16, gain: 0.07, when: 0.18 });
  }

  playWaveStart(elite: boolean): void {
    if (!this.ctx || this.muted) return;
    this.tone({ freq: elite ? 98 : 146.83, type: 'sine', dur: 1.1, gain: 0.08, send: 0.5 });
    this.noiseHit({ dur: 0.5, gain: 0.02, freq: 900, filterType: 'lowpass', send: 0.4 });
  }

  playDraft(): void {
    if (!this.ctx || this.muted) return;
    [392, 523.25, 659.25, 783.99].forEach((freq, index) => {
      this.bell(freq, 0.7, 0.035, 0.55);
      this.tone({ freq, type: 'sine', dur: 0.5, gain: 0.014, send: 0.5, when: index * 0.09 });
    });
  }

  playPick(): void {
    if (!this.ctx || this.muted) return;
    this.bell(1046.5, 0.5, 0.06, 0.6);
    this.tone({ freq: 1568, type: 'sine', dur: 0.28, gain: 0.03, send: 0.5, when: 0.07 });
  }

  playWin(): void {
    if (!this.ctx || this.muted) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    notes.forEach((freq, index) => {
      this.bell(freq, 0.9, 0.045, 0.6);
      this.tone({ freq: freq / 2, type: 'triangle', dur: 0.6, gain: 0.03, send: 0.35, when: index * 0.04 });
    });
    this.tone({ freq: 1568, type: 'sine', dur: 1.4, gain: 0.02, send: 0.8, when: 0.35 });
  }

  playLose(): void {
    if (!this.ctx || this.muted) return;
    [392, 349.23, 311.13, 261.63].forEach((freq, index) => {
      this.tone({
        freq,
        type: 'sawtooth',
        dur: 1.1,
        gain: 0.035,
        attack: 0.03,
        filter: 700,
        send: 0.45,
        when: index * 0.22,
      });
    });
    this.tone({ freq: 65.41, type: 'sine', dur: 1.6, gain: 0.09, send: 0.3, when: 0.2 });
  }

  dispose(): void {
    if (this.dead) return;
    this.dead = true;
    const ctx = this.ctx;
    this.ctx = null;
    this.master = null;
    this.wetSend = null;
    this.noise = null;
    if (ctx && ctx.state !== 'closed') {
      void ctx.close().catch(() => undefined);
    }
  }
}
