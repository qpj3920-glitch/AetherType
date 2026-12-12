import type { BattleResult, ClassType, EquippedSkins, LanguageMode } from '../types';
import {
  clusterize,
  codePointLength,
  matchTyped,
  normalizeWord,
  pickWaveWords,
  TOTAL_WAVES,
  truncateToClusters,
  waveMeta,
  type BossSkill,
  type MatchState,
  type WaveMeta,
} from './words';

export type Phase = 'fighting' | 'draft' | 'victory' | 'defeat';

export type CardId =
  | 'SOUL_SIPHON'
  | 'EXECUTIONER'
  | 'QI_BARRIER'
  | 'OVERDRIVE'
  | 'SWIFT_HAND'
  | 'IRON_BODY'
  | 'FROST_TOUCH'
  | 'CRIT_ECHO'
  | 'TIME_DILATION';

export interface CardDef {
  id: CardId;
  title: Record<LanguageMode, string>;
  desc: Record<LanguageMode, string>;
  tone: 'attack' | 'guard' | 'flow';
}

export const CARD_POOL: CardDef[] = [
  {
    id: 'SOUL_SIPHON',
    title: { TH: 'สูบพลังวิญญาณ', EN: 'Soul Siphon' },
    desc: {
      TH: 'จบคำขณะเร็วเกิน 65 WPM ฟื้นพลังชีวิต 8% ของค่าสูงสุด',
      EN: 'Finish a word above 65 WPM to restore 8% of max HP.',
    },
    tone: 'flow',
  },
  {
    id: 'EXECUTIONER',
    title: { TH: 'เพชฌฆาตเงา', EN: 'Shadow Executioner' },
    desc: {
      TH: 'สร้างดาเมจเพิ่ม 50% เมื่อเลือดบอสต่ำกว่า 20%',
      EN: 'Deal 50% more damage while the enemy is below 20% HP.',
    },
    tone: 'attack',
  },
  {
    id: 'QI_BARRIER',
    title: { TH: 'โล่ลมปราณ', EN: 'Qi Barrier' },
    desc: {
      TH: 'พิมพ์ผิดครั้งแรกของแต่ละคำไม่ตัดคอมโบ',
      EN: 'The first mistyped letter of each word does not break your combo.',
    },
    tone: 'guard',
  },
  {
    id: 'OVERDRIVE',
    title: { TH: 'เร่งอักขระ', EN: 'Rune Overdrive' },
    desc: {
      TH: 'คำยาวของบอสสั้นลง 15% ทุก Wave ที่เหลือ',
      EN: 'Elite words are 15% shorter for the rest of the run.',
    },
    tone: 'flow',
  },
  {
    id: 'SWIFT_HAND',
    title: { TH: 'มือไวดุจสายฟ้า', EN: 'Lightning Hands' },
    desc: { TH: 'ดาเมจทุกครั้งเพิ่มขึ้น 20%', EN: 'Every strike deals 20% more damage.' },
    tone: 'attack',
  },
  {
    id: 'IRON_BODY',
    title: { TH: 'กายเหล็กกล้า', EN: 'Iron Body' },
    desc: {
      TH: 'พลังชีวิตสูงสุด +25 และฟื้นทันที 25',
      EN: 'Max HP +25 and heal 25 immediately.',
    },
    tone: 'guard',
  },
  {
    id: 'FROST_TOUCH',
    title: { TH: 'สัมผัสเหมันต์', EN: 'Frost Touch' },
    desc: {
      TH: 'โอกาสหยุดเวลาบอส +15% และหยุดนานขึ้น 0.5 วินาที',
      EN: '+15% chance to freeze time and freezes last 0.5s longer.',
    },
    tone: 'flow',
  },
  {
    id: 'CRIT_ECHO',
    title: { TH: 'สะท้อนคริติคอล', EN: 'Crit Echo' },
    desc: {
      TH: 'ดาเมจคริติคอล +50% และมีโอกาสคริติคอล 10% ทุกสายวิชา',
      EN: 'Critical damage +50% and every class gains a 10% crit chance.',
    },
    tone: 'attack',
  },
  {
    id: 'TIME_DILATION',
    title: { TH: 'กาลเวลาหน่วง', EN: 'Time Dilation' },
    desc: {
      TH: 'แถบร่ายของบอสช้าลง 15%',
      EN: 'The enemy cast bar fills 15% slower.',
    },
    tone: 'guard',
  },
];

export type BattleEvent =
  | { kind: 'key'; combo: number }
  | { kind: 'miss'; char: string }
  | { kind: 'reset-word'; skill: BossSkill }
  | { kind: 'word'; damage: number; crit: boolean; heal: number; freeze: boolean; perfect: boolean }
  | { kind: 'boss'; damage: number }
  | { kind: 'heal'; amount: number }
  | { kind: 'freeze'; duration: number }
  | { kind: 'wave'; wave: number; elite: boolean }
  | { kind: 'skill'; skill: BossSkill }
  | { kind: 'haste'; active: boolean }
  | { kind: 'draft' }
  | { kind: 'pick'; card: CardId }
  | { kind: 'win' }
  | { kind: 'lose' };

export interface BattleSnapshot {
  phase: Phase;
  language: LanguageMode;
  classType: ClassType;
  wave: number;
  totalWaves: number;
  elite: boolean;
  final: boolean;
  enemyName: string;
  enemyHp: number;
  enemyMaxHp: number;
  playerHp: number;
  playerMaxHp: number;
  target: string;
  typed: string;
  match: MatchState;
  combo: number;
  maxCombo: number;
  cast: number;
  castHaste: boolean;
  frozen: number;
  skills: BossSkill[];
  wordsDone: number;
  wordsTotal: number;
  wpm: number;
  accuracy: number;
  elapsed: number;
  draft: CardDef[];
  owned: CardDef[];
  result: BattleResult | null;
}

interface Mods {
  damageMul: number;
  critMul: number;
  critChance: number;
  healPerWord: number;
  lifestealFast: number;
  execute: number;
  freezeChance: number;
  freezeDuration: number;
  castSlow: number;
  barrier: boolean;
  overdrive: boolean;
}

export interface EngineOptions {
  language: LanguageMode;
  classType: ClassType;
  skins: EquippedSkins;
  rng?: () => number;
}

const WORDS_PER_WAVE = 3;

export class BattleEngine {
  readonly language: LanguageMode;
  readonly classType: ClassType;
  readonly skins: EquippedSkins;

  private readonly rng: () => number;
  private events: BattleEvent[] = [];
  private meta: WaveMeta | null = null;
  private phase: Phase = 'fighting';

  private maxHp = 100;
  private hp = 100;
  private enemyMaxHp = 1;
  private enemyHp = 1;
  private cast = 0;
  private frozen = 0;
  private hasteClock = 0;
  private hasteActive = false;

  private words: string[] = [];
  private wordIndex = 0;
  private wordsDone = 0;
  private target = '';
  private typed = '';
  private wordMistakes = 0;
  private wordPerfect = true;
  private barrierUsed = false;
  private recent: string[] = [];

  private combo = 0;
  private maxCombo = 0;
  private totalKeys = 0;
  private correctKeys = 0;
  private elapsed = 0;
  private wavesCleared = 0;
  private bossesDefeated = 0;
  private mistakes: Record<string, number> = {};
  private owned: CardDef[] = [];
  private draft: CardDef[] = [];
  private result: BattleResult | null = null;

  private mods: Mods = {
    damageMul: 1,
    critMul: 1,
    critChance: 0,
    healPerWord: 0,
    lifestealFast: 0,
    execute: 0,
    freezeChance: 0,
    freezeDuration: 0,
    castSlow: 1,
    barrier: false,
    overdrive: false,
  };

  constructor(options: EngineOptions) {
    this.language = options.language;
    this.classType = options.classType;
    this.skins = options.skins;
    this.rng = options.rng ?? Math.random;
    this.startWave(0);
  }

  get wpm(): number {
    if (this.elapsed < 3) return 0;
    return Math.round(this.correctKeys / 5 / (this.elapsed / 60));
  }

  get accuracy(): number {
    const attempts = this.totalKeys;
    if (attempts === 0) return 100;
    return Math.round((this.correctKeys / attempts) * 1000) / 10;
  }

  private startWave(index: number): void {
    const meta = waveMeta(index);
    this.meta = meta;
    this.phase = 'fighting';
    const picked = pickWaveWords(this.language, meta.tier, WORDS_PER_WAVE, this.rng, this.recent);
    this.words = picked.map((word) =>
      this.mods.overdrive && meta.tier >= 3 ? truncateToClusters(word, 0.85) : word,
    );
    this.recent = [...this.recent, ...this.words].slice(-10);
    this.wordIndex = 0;
    this.wordsDone = 0;
    this.target = this.words[0] ?? '';
    this.typed = '';
    this.wordMistakes = 0;
    this.wordPerfect = true;
    this.barrierUsed = false;
    this.cast = 0;
    this.frozen = 0;
    this.hasteClock = 0;
    this.hasteActive = false;
    const waveHp = this.words.reduce((sum, word) => sum + this.wordBase(word), 0);
    this.enemyMaxHp = Math.max(40, Math.round(waveHp * (meta.elite ? 1.7 : 1.55)));
    this.enemyHp = this.enemyMaxHp;
    this.events.push({ kind: 'wave', wave: meta.wave, elite: meta.elite });
    for (const skill of meta.skills) this.events.push({ kind: 'skill', skill });
  }

  private wordBase(word: string): number {
    return 14 + codePointLength(word) * 1.15;
  }

  private hasSkill(skill: BossSkill): boolean {
    return this.meta?.skills.includes(skill) ?? false;
  }

  private castDuration(): number {
    const base = this.meta?.elite ? 13 : 11;
    return base * this.mods.castSlow;
  }

  update(dt: number): void {
    if (this.phase !== 'fighting' || this.result) return;
    this.elapsed += dt;

    if (this.frozen > 0) {
      this.frozen = Math.max(0, this.frozen - dt);
      return;
    }

    let rate = 1 / this.castDuration();
    if (this.hasSkill('KILL_INTENT')) {
      this.hasteClock += dt;
      const cycle = 16;
      const active = this.hasteClock % cycle >= 8;
      if (active !== this.hasteActive) {
        this.hasteActive = active;
        this.events.push({ kind: 'haste', active });
      }
      if (active) rate *= 1.5;
    }

    this.cast += rate * dt;
    if (this.cast >= 1) {
      this.cast = 0;
      this.bossAttack();
    }
  }

  private bossAttack(): void {
    const wave = this.meta?.wave ?? 1;
    const damage = Math.round(7 + wave * 0.6 + (this.meta?.elite ? 2 : 0));
    this.hp = Math.max(0, this.hp - damage);
    this.events.push({ kind: 'boss', damage });
    if (this.hp <= 0) this.finish(false);
  }

  typeChar(char: string): void {
    if (this.phase !== 'fighting' || this.result || !this.target) return;
    const typedLength = Array.from(this.typed).length;
    if (typedLength >= codePointLength(this.target) + 4) return;

    const expected = Array.from(this.target)[typedLength] ?? '';
    const outcome = matchTyped(this.target, this.typed + char);
    this.totalKeys += 1;

    if (outcome.wrong) {
      if (expected) this.mistakes[expected] = (this.mistakes[expected] ?? 0) + 1;
      this.wordMistakes += 1;
      this.wordPerfect = false;

      if (this.hasSkill('STONE_ARMOR')) {
        this.typed = '';
        this.events.push({ kind: 'reset-word', skill: 'STONE_ARMOR' });
      }
      if (this.mods.barrier && !this.barrierUsed) {
        this.barrierUsed = true;
      } else {
        this.combo = 0;
      }
      this.events.push({ kind: 'miss', char: expected });
      return;
    }

    this.correctKeys += 1;
    this.typed += char;
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.events.push({ kind: 'key', combo: this.combo });

    if (normalizeWord(this.typed) === normalizeWord(this.target)) this.completeWord();
  }

  backspace(): void {
    if (this.phase !== 'fighting' || this.result || this.typed.length === 0) return;
    const clusters = clusterize(this.typed);
    clusters.pop();
    this.typed = clusters.join('');
  }

  private completeWord(): void {
    const word = this.target;
    let damage = this.wordBase(word);

    if (this.classType === 'SWORD') {
      damage *= 1 + Math.min(this.combo, 30) * (2 / 30);
    }
    damage *= this.mods.damageMul;
    if (this.enemyHp < this.enemyMaxHp * 0.2) damage *= 1 + this.mods.execute;

    let crit = false;
    if (this.classType === 'MAGE' && this.wordPerfect) crit = true;
    else if (this.mods.critChance > 0 && this.rng() < this.mods.critChance) crit = true;
    if (crit) damage *= 2 * this.mods.critMul;

    damage = Math.max(1, Math.round(damage));

    let heal = this.mods.healPerWord;
    if (this.classType === 'TAOIST') heal += 3;
    if (this.mods.lifestealFast > 0 && this.wpm >= 65) {
      heal += Math.round(this.maxHp * this.mods.lifestealFast);
    }
    const healed = this.applyHeal(heal);

    let freeze = false;
    const freezeChance = (this.classType === 'TAOIST' ? 0.22 : 0) + this.mods.freezeChance;
    if (freezeChance > 0 && this.rng() < freezeChance) {
      freeze = true;
      const duration = 2 + this.mods.freezeDuration;
      this.frozen = Math.max(this.frozen, duration);
      this.events.push({ kind: 'freeze', duration });
    }

    this.enemyHp = Math.max(0, this.enemyHp - damage);
    this.wordsDone += 1;
    this.events.push({ kind: 'word', damage, crit, heal: healed, freeze, perfect: this.wordPerfect });

    if (this.enemyHp <= 0 || this.wordsDone >= this.words.length) {
      this.clearWave();
      return;
    }

    this.wordIndex += 1;
    this.target = this.words[this.wordIndex] ?? '';
    this.typed = '';
    this.wordMistakes = 0;
    this.wordPerfect = true;
    this.barrierUsed = false;
  }

  private applyHeal(amount: number): number {
    if (amount <= 0) return 0;
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    const healed = this.hp - before;
    if (healed > 0) this.events.push({ kind: 'heal', amount: healed });
    return healed;
  }

  private clearWave(): void {
    const meta = this.meta;
    if (!meta) return;
    this.wavesCleared += 1;
    if (meta.elite) this.bossesDefeated += 1;
    this.enemyHp = 0;
    this.applyHeal(8);

    const next = meta.index + 1;
    if (next >= TOTAL_WAVES) {
      this.finish(true);
      return;
    }
    if (meta.wave % 3 === 0) {
      this.phase = 'draft';
      this.typed = '';
      this.draft = this.drawCards();
      this.events.push({ kind: 'draft' });
      return;
    }
    this.startWave(next);
  }

  private drawCards(): CardDef[] {
    const ownedIds = new Set(this.owned.map((card) => card.id));
    const fresh = CARD_POOL.filter((card) => !ownedIds.has(card.id));
    const source = fresh.length >= 3 ? [...fresh] : [...fresh, ...CARD_POOL.filter((c) => ownedIds.has(c.id))];
    for (let i = source.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.rng() * (i + 1));
      [source[i], source[j]] = [source[j], source[i]];
    }
    return source.slice(0, 3);
  }

  pickCard(id: CardId): void {
    if (this.phase !== 'draft') return;
    const card = this.draft.find((entry) => entry.id === id) ?? CARD_POOL.find((entry) => entry.id === id);
    if (!card) return;
    this.applyCard(card.id);
    this.owned = [...this.owned, card];
    this.draft = [];
    this.events.push({ kind: 'pick', card: card.id });
    if (this.meta) this.startWave(this.meta.index + 1);
  }

  private applyCard(id: CardId): void {
    switch (id) {
      case 'SOUL_SIPHON':
        this.mods.lifestealFast += 0.08;
        break;
      case 'EXECUTIONER':
        this.mods.execute += 0.5;
        break;
      case 'QI_BARRIER':
        this.mods.barrier = true;
        break;
      case 'OVERDRIVE':
        this.mods.overdrive = true;
        break;
      case 'SWIFT_HAND':
        this.mods.damageMul += 0.2;
        break;
      case 'IRON_BODY':
        this.maxHp += 25;
        this.applyHeal(25);
        break;
      case 'FROST_TOUCH':
        this.mods.freezeChance += 0.15;
        this.mods.freezeDuration += 0.5;
        break;
      case 'CRIT_ECHO':
        this.mods.critMul += 0.5;
        this.mods.critChance += 0.1;
        break;
      case 'TIME_DILATION':
        this.mods.castSlow += 0.15;
        break;
    }
  }

  private finish(win: boolean): void {
    if (this.result) return;
    this.phase = win ? 'victory' : 'defeat';
    const accuracy = this.accuracy;
    const stones =
      this.wavesCleared * 30 +
      this.bossesDefeated * 90 +
      Math.round(this.maxCombo * 1.5) +
      (win ? 150 : 0);
    const rp = win
      ? 120 + this.wavesCleared * 15 + (accuracy >= 95 ? 40 : 0)
      : Math.round(this.wavesCleared * 6 + this.maxCombo * 0.5);
    this.result = {
      isWin: win,
      language: this.language,
      classUsed: this.classType,
      wavesCleared: this.wavesCleared,
      wpm: this.wpm,
      accuracy,
      maxCombo: this.maxCombo,
      bossesDefeated: this.bossesDefeated,
      mistakeChars: { ...this.mistakes },
      earnedStones: stones,
      earnedRP: rp,
    };
    this.events.push({ kind: win ? 'win' : 'lose' });
  }

  drainEvents(): BattleEvent[] {
    if (this.events.length === 0) return [];
    const drained = this.events;
    this.events = [];
    return drained;
  }

  getSnapshot(): BattleSnapshot {
    const meta = this.meta;
    return {
      phase: this.phase,
      language: this.language,
      classType: this.classType,
      wave: meta?.wave ?? 1,
      totalWaves: TOTAL_WAVES,
      elite: meta?.elite ?? false,
      final: meta?.final ?? false,
      enemyName: meta ? meta.name[this.language] : '',
      enemyHp: this.enemyHp,
      enemyMaxHp: this.enemyMaxHp,
      playerHp: this.hp,
      playerMaxHp: this.maxHp,
      target: this.target,
      typed: this.typed,
      match: matchTyped(this.target, this.typed),
      combo: this.combo,
      maxCombo: this.maxCombo,
      cast: Math.min(1, this.cast),
      castHaste: this.hasteActive,
      frozen: this.frozen,
      skills: meta?.skills ?? [],
      wordsDone: this.wordsDone,
      wordsTotal: this.words.length,
      wpm: this.wpm,
      accuracy: this.accuracy,
      elapsed: this.elapsed,
      draft: this.draft,
      owned: this.owned,
      result: this.result,
    };
  }
}
