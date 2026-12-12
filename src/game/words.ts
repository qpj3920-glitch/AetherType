import type { LanguageMode } from '../types';

export const TOTAL_WAVES = 12;

export type BossSkill = 'STONE_ARMOR' | 'ILLUSION_MIST' | 'KILL_INTENT';
export type WordTier = 1 | 2 | 3 | 4;

export interface WaveMeta {
  index: number;
  wave: number;
  elite: boolean;
  final: boolean;
  tier: WordTier;
  skills: BossSkill[];
  name: Record<LanguageMode, string>;
}

const THAI_LEADING_VOWEL = /[\u0E40-\u0E44]/;
const THAI_CONSONANT = /[\u0E01-\u0E2E]/;
const THAI_MARK = /[\u0E30-\u0E3A\u0E47-\u0E4E]/;
const SARA_AM = '\u0E33';

/** Groups a Thai base character with its leading vowel, vowels, tone marks and sara am. */
export function clusterize(text: string): string[] {
  const out: string[] = [];
  for (const ch of text.normalize('NFC')) {
    const prev = out[out.length - 1];
    if (!prev) {
      out.push(ch);
      continue;
    }
    const prevIsLeadVowelOnly = prev.length === 1 && THAI_LEADING_VOWEL.test(prev);
    if (THAI_MARK.test(ch) || ch === SARA_AM) {
      out[out.length - 1] = prev + ch;
    } else if (prevIsLeadVowelOnly && THAI_CONSONANT.test(ch)) {
      out[out.length - 1] = prev + ch;
    } else {
      out.push(ch);
    }
  }
  return out;
}

function splitCluster(cluster: string): { base: string; marks: string[] } {
  const base: string[] = [];
  const marks: string[] = [];
  for (const unit of Array.from(cluster)) {
    if (THAI_MARK.test(unit) || unit === SARA_AM) marks.push(unit);
    else base.push(unit);
  }
  return { base: base.join(''), marks };
}

export function clusterEquals(a: string, b: string): boolean {
  const left = splitCluster(a);
  const right = splitCluster(b);
  if (left.base !== right.base) return false;
  if (left.marks.length !== right.marks.length) return false;
  return [...left.marks].sort().join('') === [...right.marks].sort().join('');
}

/** True while the typed cluster is a legitimate incomplete prefix of the target cluster. */
export function isClusterPartial(typed: string, target: string): boolean {
  const typedUnits = Array.from(typed);
  const targetUnits = Array.from(target);
  if (typedUnits.length === 0 || typedUnits.length >= targetUnits.length) return false;
  if (typedUnits[0] !== targetUnits[0]) return false;
  let cursor = 1;
  for (let i = 1; i < typedUnits.length; i += 1) {
    const unit = typedUnits[i];
    if (THAI_MARK.test(unit) || unit === SARA_AM) {
      if (!targetUnits.includes(unit)) return false;
      continue;
    }
    const found = targetUnits.indexOf(unit, cursor);
    if (found === -1) return false;
    cursor = found + 1;
  }
  return true;
}

export interface MatchState {
  complete: number;
  partial: boolean;
  wrong: boolean;
}

export function matchTyped(target: string, typed: string): MatchState {
  const targetClusters = clusterize(target);
  const typedClusters = clusterize(typed);
  let complete = 0;
  while (
    complete < typedClusters.length &&
    complete < targetClusters.length &&
    clusterEquals(typedClusters[complete], targetClusters[complete])
  ) {
    complete += 1;
  }
  if (complete === typedClusters.length) {
    return { complete, partial: false, wrong: false };
  }
  if (
    complete < targetClusters.length &&
    typedClusters.length === complete + 1 &&
    isClusterPartial(typedClusters[complete], targetClusters[complete])
  ) {
    return { complete, partial: true, wrong: false };
  }
  return { complete, partial: false, wrong: true };
}

export function codePointLength(text: string): number {
  return Array.from(text).length;
}

export function normalizeWord(text: string): string {
  return text.normalize('NFC');
}

export function truncateToClusters(word: string, ratio: number): string {
  const clusters = clusterize(word);
  const keep = Math.max(1, Math.ceil(clusters.length * ratio));
  return clusters.slice(0, keep).join('');
}

const TH_WORDS: Record<WordTier, string[]> = {
  1: [
    'กระบี่',
    'มหาเวท',
    'ลมปราณ',
    'ภูเขา',
    'ดวงจันทร์',
    'เงามายา',
    'หยกเขียว',
    'มังกรฟ้า',
    'เพลิงทอง',
    'สายน้ำ',
    'อักขระ',
    'วิญญาณ',
    'ปราการ',
    'ดาบเงิน',
  ],
  2: [
    'ก๋วยเตี๋ยว',
    'ปรากฏการณ์',
    'วรรณยุกต์',
    'วิทยาศาสตร์',
    'สัมพันธไมตรี',
    'อัศจรรย์',
    'พิสดาร',
    'จักรวาล',
    'ยุทธภพ',
    'เศรษฐกิจ',
    'วัฒนธรรม',
    'ยุทธศาสตร์',
    'ภูมิปัญญา',
    'มหัศจรรย์',
  ],
  3: [
    'อักขระสยามพันปี',
    'ลมหายใจของภูผา',
    'ดาบเดียวสะบั้นเมฆา',
    'วิญญาณไฟในทรวงอก',
    'เงามังกรใต้แสงจันทร์',
    'เสียงพิณกลางหุบเขา',
    'รอยยิ้มของจอมมาร',
    'สุภาษิตนักรบ',
    'แผนที่ดาวเหนือ',
    'กลิ่นฝนบนหลังคา',
    'ตำนานผู้เฒ่า',
    'ประตูมิติที่สิบเอ็ด',
  ],
  4: [
    'ความพยายามอยู่ที่ไหนความสำเร็จอยู่ที่นั่น',
    'ผู้ที่หยุดเดินก็ยังก้าวช้ากว่าผู้ที่ไม่เริ่มต้น',
    'ดาบที่คมที่สุดคือดาบที่ไม่ต้องชักออกจากฝัก',
    'ใจที่สงบย่อมเห็นหนทางในความมืดมิด',
    'ไฟที่ลุกโชนจากภายในย่อมไม่ดับด้วยลมภายนอก',
    'ผู้ชนะไม่ใช่ผู้แข็งแกร่งที่สุดแต่คือผู้ไม่ยอมแพ้',
    'ฟ้าสูงแค่ไหนใจคนก็สูงกว่าฟ้านั้นเสมอ',
  ],
};

const EN_WORDS: Record<WordTier, string[]> = {
  1: [
    'phantom',
    'sanctuary',
    'velocity',
    'ember',
    'rune',
    'aether',
    'whisper',
    'eclipse',
    'marrow',
    'talisman',
    'glacier',
    'sigil',
  ],
  2: [
    'Critical_Hit!',
    "Don't_Panic",
    '100%_Power',
    'Aether_Blade',
    'Storm_Rune!',
    'Vow_of_Steel',
    'Nightfall_9',
    'Mind_Over_Matter',
    'Zero_Gravity!',
    'Blade&Blood',
    'Quick_Silver',
    '7th_Circle',
  ],
  3: [
    'the rune remembers your name',
    'steel sings before it breaks',
    'a calm mind cuts the storm',
    'every scar is a map home',
    'the mountain answers in silence',
    'light bends where legends walk',
    'no blade outruns its shadow',
    'the river forgets every stone',
  ],
  4: [
    'The blade remembers every vow and the vow remembers the hand that made it',
    'Speak the true name of the storm and the mountain will kneel before you',
    'A thousand runes burn in the dark but only one of them answers your call',
    'The road home is written in a language that only the lost can read aloud',
    'When the last lantern goes out the stars begin to spell your name',
  ],
};

const ENEMY_NAMES: Array<Record<LanguageMode, string>> = [
  { TH: 'เงาตะคุ่ม', EN: 'Dusk Shade' },
  { TH: 'อสูรเขี้ยวหิน', EN: 'Stonefang Brute' },
  { TH: 'ราชันย์เศียรทอง', EN: 'Gilded Warlord' },
  { TH: 'ภูตหมอกขาว', EN: 'Pale Mist Wraith' },
  { TH: 'มังกรเขาเดียว', EN: 'One-Horn Wyrm' },
  { TH: 'จอมเวทหน้ากากงา', EN: 'Ivory Masked Mage' },
  { TH: 'ผู้เฒ่าใต้ต้นสน', EN: 'Elder of the Pines' },
  { TH: 'หมาป่าโลกันตร์', EN: 'Void Wolf' },
  { TH: 'จักรพรรดิยันต์ดำ', EN: 'Black Sigil Emperor' },
  { TH: 'เทพีเกล็ดน้ำแข็ง', EN: 'Frostscale Matron' },
  { TH: 'อสูรบรรพกาล', EN: 'Primeval Devourer' },
  { TH: 'จอมมารอักขระนิรันดร์', EN: 'Eternal Rune Sovereign' },
];

const WAVE_TIERS: WordTier[] = [1, 1, 3, 2, 2, 3, 3, 3, 4, 4, 4, 4];

const SKILLS_BY_WAVE: Record<number, BossSkill[]> = {
  3: ['STONE_ARMOR'],
  6: ['ILLUSION_MIST'],
  9: ['KILL_INTENT'],
  12: ['STONE_ARMOR', 'KILL_INTENT'],
};

export function waveMeta(index: number): WaveMeta {
  const wave = index + 1;
  const elite = wave % 3 === 0;
  return {
    index,
    wave,
    elite,
    final: wave === TOTAL_WAVES,
    tier: WAVE_TIERS[index] ?? 4,
    skills: SKILLS_BY_WAVE[wave] ?? [],
    name: ENEMY_NAMES[index] ?? ENEMY_NAMES[ENEMY_NAMES.length - 1],
  };
}

export function pickWaveWords(
  language: LanguageMode,
  tier: WordTier,
  count: number,
  rng: () => number,
  recent: string[],
): string[] {
  const pool = language === 'TH' ? TH_WORDS[tier] : EN_WORDS[tier];
  const fresh = pool.filter((word) => !recent.includes(word));
  const source = fresh.length >= count ? fresh : pool;
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}
