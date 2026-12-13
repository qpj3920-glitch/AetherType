import type { ShopItem } from '../types';

type Ctx = AudioContext;

let ctx: Ctx | null = null;
let master: GainNode | null = null;
let muted = false;

const RARITY_TONE: Record<ShopItem['rarity'], { root: number; steps: number[]; shimmer: number }> = {
  COMMON: { root: 392, steps: [0, 4], shimmer: 0.06 },
  RARE: { root: 523.25, steps: [0, 4, 7], shimmer: 0.12 },
  EPIC: { root: 659.25, steps: [0, 3, 7, 10], shimmer: 0.2 },
  MYTHIC: { root: 783.99, steps: [0, 5, 7, 12], shimmer: 0.3 },
  LEGENDARY: { root: 880, steps: [0, 4, 7, 11, 14], shimmer: 0.42 },
};

function ensure(): Ctx | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setMarketMuted(value: boolean): void {
  muted = value;
  if (master) master.gain.value = value ? 0 : 0.32;
}

export function isMarketMuted(): boolean {
  return muted;
}

function tone(
  audio: Ctx,
  options: {
    freq: number;
    to?: number;
    type?: OscillatorType;
    dur?: number;
    gain?: number;
    when?: number;
    filter?: number;
  },
): void {
  if (!master) return;
  const start = audio.currentTime + (options.when ?? 0);
  const dur = options.dur ?? 0.2;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = options.type ?? 'sine';
  osc.frequency.setValueAtTime(options.freq, start);
  if (options.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.to), start + dur);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.gain ?? 0.08), start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  if (options.filter) {
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = options.filter;
    osc.connect(filter).connect(amp);
  } else {
    osc.connect(amp);
  }
  amp.connect(master);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

function noise(audio: Ctx, options: { dur: number; gain: number; freq: number; type?: BiquadFilterType; when?: number; q?: number }): void {
  if (!master) return;
  const start = audio.currentTime + (options.when ?? 0);
  const frames = Math.max(1, Math.floor(audio.sampleRate * options.dur));
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = options.type ?? 'bandpass';
  filter.frequency.value = options.freq;
  filter.Q.value = options.q ?? 1;
  const amp = audio.createGain();
  amp.gain.value = options.gain;
  source.connect(filter).connect(amp);
  amp.connect(master);
  source.start(start);
}

export function playRarityTap(rarity: ShopItem['rarity']): void {
  if (muted) return;
  const audio = ensure();
  if (!audio) return;
  const cfg = RARITY_TONE[rarity];
  if (rarity === 'COMMON') {
    tone(audio, { freq: cfg.root, dur: 0.06, gain: 0.05, type: 'triangle', filter: 2600 });
    return;
  }
  if (rarity === 'RARE') {
    tone(audio, { freq: cfg.root * 2, dur: 0.22, gain: 0.045 });
    noise(audio, { dur: 0.05, gain: 0.02, freq: 6200, type: 'highpass' });
    return;
  }
  if (rarity === 'EPIC') {
    noise(audio, { dur: 0.14, gain: 0.05, freq: 3200, q: 1.4 });
    tone(audio, { freq: cfg.root * 2, to: cfg.root, dur: 0.18, gain: 0.05, type: 'sawtooth', filter: 5200 });
    tone(audio, { freq: cfg.root * 3, dur: 0.24, gain: 0.02, when: 0.04 });
    return;
  }
  if (rarity === 'MYTHIC') {
    tone(audio, { freq: cfg.root, dur: 0.5, gain: 0.06 });
    tone(audio, { freq: cfg.root * 1.5, dur: 0.42, gain: 0.03, when: 0.03 });
    tone(audio, { freq: cfg.root * 2, dur: 0.8, gain: 0.02, when: 0.06 });
    noise(audio, { dur: 0.3, gain: 0.02, freq: 5200, type: 'highpass' });
    return;
  }
  noise(audio, { dur: 0.32, gain: 0.07, freq: 5200, type: 'highpass' });
  tone(audio, { freq: cfg.root, to: cfg.root * 0.5, dur: 0.45, gain: 0.07, type: 'sawtooth', filter: 6400 });
  [2, 3, 4].forEach((mult, index) => {
    tone(audio, { freq: cfg.root * mult, dur: 0.6, gain: 0.022, when: 0.05 + index * 0.05 });
  });
}

export function playRaritySlash(rarity: ShopItem['rarity']): void {
  if (muted) return;
  const audio = ensure();
  if (!audio) return;
  const cfg = RARITY_TONE[rarity];
  noise(audio, { dur: 0.18, gain: 0.055, freq: rarity === 'LEGENDARY' ? 1200 : 2600, q: 1.6 });
  tone(audio, { freq: cfg.root * 1.5, to: cfg.root * 0.6, dur: 0.16, gain: 0.05, type: 'triangle', filter: 6000 });
  if (cfg.shimmer > 0.16) {
    tone(audio, { freq: cfg.root * 4, dur: 0.3, gain: 0.018, when: 0.05 });
  }
}

export function playRarityCast(rarity: ShopItem['rarity']): void {
  if (muted) return;
  const audio = ensure();
  if (!audio) return;
  const cfg = RARITY_TONE[rarity];
  cfg.steps.forEach((step, index) => {
    const ratio = 2 ** (step / 12);
    tone(audio, {
      freq: cfg.root * ratio,
      dur: 0.5 + index * 0.08,
      gain: 0.035 + cfg.shimmer * 0.03,
      when: index * 0.07,
    });
  });
  noise(audio, { dur: 0.45, gain: 0.015 + cfg.shimmer * 0.02, freq: 5600, type: 'highpass', when: 0.05 });
}

export function playPurchase(rarity: ShopItem['rarity']): void {
  if (muted) return;
  const audio = ensure();
  if (!audio) return;
  const cfg = RARITY_TONE[rarity];
  cfg.steps.forEach((step, index) => {
    const ratio = 4 * 2 ** (step / 12);
    tone(audio, { freq: cfg.root * ratio, dur: 0.36, gain: 0.03 + cfg.shimmer * 0.02, when: 0.08 + index * 0.09 });
  });
  tone(audio, { freq: cfg.root / 2, to: cfg.root / 4, dur: 0.5, gain: 0.05, type: 'sine', when: 0.02 });
}
