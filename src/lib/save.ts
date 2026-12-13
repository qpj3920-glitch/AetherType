import type {
  BattleHistoryEntry,
  ClassType,
  DailyQuestProgress,
  EquippedSkins,
  LanguageMode,
  LeagueStats,
  PlayerProfile,
  SaveFile,
  SfxSkinId,
  VfxSkinId,
} from '../types';
import { clampInt } from './format';
import { QUEST_IDS } from './quests';
import { emptyBoosts, sanitizeBoosts } from './boosts';
import { DEFAULT_OWNED, SHOP_ITEM_MAP } from './shop';

export const SAVE_KEY = 'aethertype.save.v1';
// Which account the locally cached save belongs to. Missing = guest / pre-account data.
export const SAVE_OWNER_KEY = 'aethertype.save.owner.v1';

export function getSaveOwner(): string | null {
  try {
    return window.localStorage.getItem(SAVE_OWNER_KEY);
  } catch {
    return null;
  }
}

export function setSaveOwner(userId: string | null): void {
  try {
    if (userId) window.localStorage.setItem(SAVE_OWNER_KEY, userId);
    else window.localStorage.removeItem(SAVE_OWNER_KEY);
  } catch {
    /* storage unavailable */
  }
}
export type PlayMode = 'guest' | 'account';
// How this browser is being used right now: signed in, or deliberately playing as a guest
// with a save that never leaves the device. Missing = nobody has chosen yet.
export const PLAY_MODE_KEY = 'aethertype.mode.v1';

export function getPlayMode(): PlayMode | null {
  try {
    const value = window.localStorage.getItem(PLAY_MODE_KEY);
    return value === 'guest' || value === 'account' ? value : null;
  } catch {
    return null;
  }
}

export function setPlayMode(mode: PlayMode | null): void {
  try {
    if (mode) window.localStorage.setItem(PLAY_MODE_KEY, mode);
    else window.localStorage.removeItem(PLAY_MODE_KEY);
  } catch {
    /* storage unavailable */
  }
}

export const SAVE_VERSION = 1;

export const DEFAULT_EQUIPPED: EquippedSkins = {
  avatarId: 'av-sword',
  frameId: 'frame-bamboo',
  bannerId: 'banner-peak',
  titleId: 'title-wanderer',
  vfxSkinId: 'DEFAULT',
  sfxSkinId: 'DEFAULT',
};

export const VFX_IDS: VfxSkinId[] = [
  'DEFAULT', 'SAKURA', 'LIGHTNING', 'INK', 'FROST', 'STARDUST', 'PHOENIX', 'VOID',
  'EMBER', 'LEAF', 'RAIN', 'DUST', 'BUBBLE', 'SPARKLE', 'PETALSTORM', 'ASH',
  'AURORA', 'OCEAN', 'PRISM', 'GALAXY', 'BLOODMOON', 'DRAGONFIRE', 'CELESTIAL', 'CHAOS',
];
export const SFX_IDS: SfxSkinId[] = [
  'DEFAULT', 'MECH_BLUE', 'GUQIN', 'CRYSTAL', 'SWORD', 'BELL', 'DRUM', 'STORM',
  'FLUTE', 'ZITHER', 'THUNDER', 'HORN',
];
const CLASS_IDS: ClassType[] = ['SWORD', 'MAGE', 'TAOIST'];
const KNOWN_ITEM_IDS = new Set(Object.keys(SHOP_ITEM_MAP));

export function emptyLeagueStats(): LeagueStats {
  return {
    rp: 0,
    peakRp: 0,
    peakWpm: 0,
    wpmSum: 0,
    accuracySum: 0,
    games: 0,
    wins: 0,
    bossesDefeated: 0,
    peakCombo: 0,
    mistakes: {},
  };
}

export function todayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function freshDaily(date: Date = new Date()): DailyQuestProgress {
  return { date: todayKey(date), progress: {}, claimed: [] };
}

export function normalizeDaily(daily: DailyQuestProgress, date: Date = new Date()): DailyQuestProgress {
  if (daily.date === todayKey(date)) return daily;
  return freshDaily(date);
}

export function createProfile(ign: string, classType: ClassType, avatarId: string): PlayerProfile {
  const owned = new Set(DEFAULT_OWNED);
  if (KNOWN_ITEM_IDS.has(avatarId)) owned.add(avatarId);
  return {
    ign: ign.trim(),
    classType,
    league: 'TH',
    createdAt: new Date().toISOString(),
    exp: 0,
    currencies: { spiritStones: 1600, imperialJade: 12 },
    owned: [...owned],
    marketSold: {},
    equipped: { ...DEFAULT_EQUIPPED, avatarId: KNOWN_ITEM_IDS.has(avatarId) ? avatarId : 'av-sword' },
    stats: { TH: emptyLeagueStats(), EN: emptyLeagueStats() },
    daily: freshDaily(),
    history: [],
    boosts: emptyBoosts(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isClass(value: unknown): value is ClassType {
  return typeof value === 'string' && (CLASS_IDS as string[]).includes(value);
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, numeric));
}

function sanitizeMistakes(input: unknown): Record<string, number> {
  if (!isRecord(input)) return {};
  const output: Record<string, number> = {};
  for (const [char, count] of Object.entries(input).slice(0, 40)) {
    if (typeof char !== 'string' || char.length === 0 || char.length > 8) continue;
    const safeCount = clampInt(count, 1, 9999, 0);
    if (safeCount > 0) output[char] = safeCount;
  }
  return output;
}

function sanitizeStats(input: unknown): LeagueStats {
  const src = isRecord(input) ? input : {};
  return {
    rp: clampInt(src.rp, 0, 99999, 0),
    peakRp: clampInt(src.peakRp, 0, 99999, 0),
    peakWpm: clampInt(src.peakWpm, 0, 400, 0),
    wpmSum: clampInt(src.wpmSum, 0, 4000000, 0),
    accuracySum: clampNumber(src.accuracySum, 0, 4000000, 0),
    games: clampInt(src.games, 0, 999999, 0),
    wins: clampInt(src.wins, 0, 999999, 0),
    bossesDefeated: clampInt(src.bossesDefeated, 0, 999999, 0),
    peakCombo: clampInt(src.peakCombo, 0, 99999, 0),
    mistakes: sanitizeMistakes(src.mistakes),
  };
}

function sanitizeEquipped(input: unknown, owned: Set<string>): EquippedSkins {
  const src = isRecord(input) ? input : {};
  const pickOwned = (value: unknown, fallback: string): string => {
    if (typeof value === 'string' && owned.has(value)) return value;
    return fallback;
  };
  const vfx = typeof src.vfxSkinId === 'string' && (VFX_IDS as string[]).includes(src.vfxSkinId)
    ? (src.vfxSkinId as VfxSkinId)
    : DEFAULT_EQUIPPED.vfxSkinId;
  const sfx = typeof src.sfxSkinId === 'string' && (SFX_IDS as string[]).includes(src.sfxSkinId)
    ? (src.sfxSkinId as SfxSkinId)
    : DEFAULT_EQUIPPED.sfxSkinId;
  const vfxOwned = vfx === 'DEFAULT' || owned.has(vfx) ? vfx : 'DEFAULT';
  const sfxOwned = sfx === 'DEFAULT' || owned.has(sfx) ? sfx : 'DEFAULT';
  return {
    avatarId: pickOwned(src.avatarId, DEFAULT_EQUIPPED.avatarId),
    frameId: pickOwned(src.frameId, DEFAULT_EQUIPPED.frameId),
    bannerId: pickOwned(src.bannerId, DEFAULT_EQUIPPED.bannerId),
    titleId: pickOwned(src.titleId, DEFAULT_EQUIPPED.titleId),
    vfxSkinId: vfxOwned,
    sfxSkinId: sfxOwned,
  };
}

function sanitizeDaily(input: unknown): DailyQuestProgress {
  const src = isRecord(input) ? input : {};
  const date = typeof src.date === 'string' ? src.date : '';
  if (date !== todayKey()) return freshDaily();
  const progress: Record<string, number> = {};
  if (isRecord(src.progress)) {
    for (const id of QUEST_IDS) {
      progress[id] = clampNumber(src.progress[id], 0, 100000, 0);
    }
  }
  const claimedSource = Array.isArray(src.claimed) ? src.claimed : [];
  const claimed = [...new Set(claimedSource.filter((id): id is string => typeof id === 'string' && QUEST_IDS.includes(id)))];
  return { date, progress, claimed };
}

function sanitizeHistory(input: unknown): BattleHistoryEntry[] {
  if (!Array.isArray(input)) return [];
  const entries: BattleHistoryEntry[] = [];
  for (const raw of input.slice(0, 20)) {
    if (!isRecord(raw)) continue;
    if (typeof raw.id !== 'string' || raw.id.length === 0) continue;
    const language: LanguageMode = raw.language === 'EN' ? 'EN' : 'TH';
    const classUsed: ClassType = isClass(raw.classUsed) ? raw.classUsed : 'SWORD';
    entries.push({
      id: raw.id.slice(0, 60),
      at: typeof raw.at === 'string' && !Number.isNaN(Date.parse(raw.at)) ? raw.at : new Date().toISOString(),
      language,
      classUsed,
      isWin: raw.isWin === true,
      wpm: clampInt(raw.wpm, 0, 400, 0),
      accuracy: clampNumber(raw.accuracy, 0, 100, 0),
      maxCombo: clampInt(raw.maxCombo, 0, 99999, 0),
      bossesDefeated: clampInt(raw.bossesDefeated, 0, 100, 0),
      wavesCleared: clampInt(raw.wavesCleared, 0, 100, 0),
      earnedStones: clampInt(raw.earnedStones, 0, 1000000, 0),
      earnedRP: clampInt(raw.earnedRP, -500, 500, 0),
      rpBefore: clampInt(raw.rpBefore, 0, 99999, 0),
      rpAfter: clampInt(raw.rpAfter, 0, 99999, 0),
    });
    if (entries.length >= 12) break;
  }
  return entries;
}

function sanitizeMarketSold(input: unknown): Record<string, number> {
  if (!isRecord(input)) return {};
  const output: Record<string, number> = {};
  for (const [key, count] of Object.entries(input).slice(0, 400)) {
    if (!/^\d+:[\w-]{1,60}$/.test(key)) continue;
    const sold = clampInt(count, 0, 99, 0);
    if (sold > 0) output[key] = sold;
  }
  return output;
}

export function sanitizeProfile(input: unknown): PlayerProfile | null {
  if (!isRecord(input)) return null;
  const candidate = isRecord(input.profile) ? input.profile : input;
  const ign = typeof candidate.ign === 'string' ? candidate.ign.trim().slice(0, 24) : '';
  if (ign.length < 1) return null;

  const classType: ClassType = isClass(candidate.classType) ? candidate.classType : 'SWORD';
  const league: LanguageMode = candidate.league === 'EN' ? 'EN' : 'TH';
  const currencies = isRecord(candidate.currencies) ? candidate.currencies : {};
  const statsInput = isRecord(candidate.stats) ? candidate.stats : {};

  const owned = new Set(DEFAULT_OWNED);
  const ownedSource = Array.isArray(candidate.owned) ? candidate.owned : [];
  for (const id of ownedSource) {
    if (typeof id === 'string' && KNOWN_ITEM_IDS.has(id)) owned.add(id);
  }
  const equipped = sanitizeEquipped(candidate.equipped, owned);
  owned.add(equipped.avatarId);
  owned.add(equipped.frameId);
  owned.add(equipped.bannerId);
  owned.add(equipped.titleId);
  if (equipped.vfxSkinId !== 'DEFAULT') owned.add(equipped.vfxSkinId);
  if (equipped.sfxSkinId !== 'DEFAULT') owned.add(equipped.sfxSkinId);

  const createdAt =
    typeof candidate.createdAt === 'string' && !Number.isNaN(Date.parse(candidate.createdAt))
      ? candidate.createdAt
      : new Date().toISOString();

  return {
    ign,
    classType,
    league,
    createdAt,
    exp: clampInt(candidate.exp, 0, 9999999, 0),
    currencies: {
      spiritStones: clampInt(currencies.spiritStones, 0, 9999999, 0),
      imperialJade: clampInt(currencies.imperialJade, 0, 9999999, 0),
    },
    owned: [...owned],
    marketSold: sanitizeMarketSold(candidate.marketSold),
    equipped,
    stats: {
      TH: sanitizeStats(statsInput.TH),
      EN: sanitizeStats(statsInput.EN),
    },
    daily: sanitizeDaily(candidate.daily),
    history: sanitizeHistory(candidate.history),
    boosts: sanitizeBoosts(candidate.boosts),
  };
}

export function loadProfile(): PlayerProfile | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return sanitizeProfile(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function persistProfile(profile: PlayerProfile): boolean {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

export function clearProfile(): void {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function buildSaveFile(profile: PlayerProfile): SaveFile {
  return { version: 1, savedAt: new Date().toISOString(), profile };
}

export function downloadSave(profile: PlayerProfile): void {
  const payload = JSON.stringify(buildSaveFile(profile), null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName = profile.ign.replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 24) || 'aethertype';
  anchor.href = url;
  anchor.download = `aethertype-${safeName}-${todayKey()}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseSaveText(text: string):
  | { ok: true; profile: PlayerProfile }
  | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'ไฟล์นี้ไม่ใช่ JSON ที่ถูกต้อง' };
  }
  if (!isRecord(parsed)) {
    return { ok: false, error: 'โครงสร้างไฟล์เซฟไม่ถูกต้อง' };
  }
  const version = parsed.version;
  if (typeof version === 'number' && version > SAVE_VERSION) {
    return { ok: false, error: 'ไฟล์เซฟมาจากเวอร์ชันใหม่กว่าที่เกมนี้รองรับ' };
  }
  const profile = sanitizeProfile(parsed);
  if (!profile) {
    return { ok: false, error: 'ไม่พบข้อมูลตัวละครที่ใช้ได้ในไฟล์นี้' };
  }
  return { ok: true, profile };
}
