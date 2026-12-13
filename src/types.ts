export type LanguageMode = 'TH' | 'EN';
export type ClassType = 'SWORD' | 'MAGE' | 'TAOIST';

export interface EquippedSkins {
  avatarId: string;
  frameId: string;
  bannerId: string;
  titleId: string;
  vfxSkinId:
    | 'DEFAULT'
    | 'SAKURA'
    | 'LIGHTNING'
    | 'INK'
    | 'FROST'
    | 'STARDUST'
    | 'PHOENIX'
    | 'VOID'
    | 'EMBER'
    | 'LEAF'
    | 'RAIN'
    | 'DUST'
    | 'BUBBLE'
    | 'SPARKLE'
    | 'PETALSTORM'
    | 'ASH'
    | 'AURORA'
    | 'OCEAN'
    | 'PRISM'
    | 'GALAXY'
    | 'BLOODMOON'
    | 'DRAGONFIRE'
    | 'CELESTIAL'
    | 'CHAOS';
  sfxSkinId:
    | 'DEFAULT'
    | 'MECH_BLUE'
    | 'GUQIN'
    | 'CRYSTAL'
    | 'SWORD'
    | 'BELL'
    | 'DRUM'
    | 'STORM'
    | 'FLUTE'
    | 'ZITHER'
    | 'THUNDER'
    | 'HORN';
}

export interface BattleResult {
  isWin: boolean;
  language: LanguageMode;
  classUsed: ClassType;
  wavesCleared: number;
  wpm: number;
  accuracy: number;
  maxCombo: number;
  bossesDefeated: number;
  mistakeChars: Record<string, number>;
  earnedStones: number;
  earnedRP: number;
}

export type VfxSkinId = EquippedSkins['vfxSkinId'];
export type SfxSkinId = EquippedSkins['sfxSkinId'];

export type ScreenId = 'lobby' | 'profile' | 'shop' | 'gacha' | 'quests' | 'leaderboard' | 'admin';

export interface BattleArenaProps {
  language: LanguageMode;
  selectedClass: ClassType;
  equippedSkins: EquippedSkins;
  onBattleEnd: (result: BattleResult) => void;
  onExit: () => void;
}

export interface LeagueStats {
  rp: number;
  peakRp: number;
  peakWpm: number;
  wpmSum: number;
  accuracySum: number;
  games: number;
  wins: number;
  bossesDefeated: number;
  peakCombo: number;
  mistakes: Record<string, number>;
}

export interface DailyQuestProgress {
  date: string;
  progress: Record<string, number>;
  claimed: string[];
}

export interface BattleHistoryEntry {
  id: string;
  at: string;
  language: LanguageMode;
  classUsed: ClassType;
  isWin: boolean;
  wpm: number;
  accuracy: number;
  maxCombo: number;
  bossesDefeated: number;
  wavesCleared: number;
  earnedStones: number;
  earnedRP: number;
  rpBefore: number;
  rpAfter: number;
}

export interface BoostState {
  active: { itemId: string; multiplier: number; battlesLeft: number } | null;
  /** Per boost item: how many were bought on `day` (local date) and when the last one was bought. */
  purchases: Record<string, { day: string; count: number; lastAt: number }>;
}

export interface PlayerProfile {
  ign: string;
  classType: ClassType;
  league: LanguageMode;
  createdAt: string;
  exp: number;
  currencies: {
    spiritStones: number;
    imperialJade: number;
  };
  owned: string[];
  marketSold: Record<string, number>;
  equipped: EquippedSkins;
  stats: Record<LanguageMode, LeagueStats>;
  daily: DailyQuestProgress;
  history: BattleHistoryEntry[];
  boosts?: BoostState;
}

export interface SaveFile {
  version: 1;
  savedAt: string;
  profile: PlayerProfile;
}

export type ShopCategory = 'AVATAR' | 'FRAME' | 'BANNER' | 'TITLE' | 'VFX' | 'SFX';

export interface ShopItem {
  id: string;
  category: ShopCategory;
  nameTH: string;
  descTH: string;
  price: number;
  currency: 'STONE' | 'JADE';
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'MYTHIC' | 'LEGENDARY';
  art?: string;
  plateArt?: string;
  accent?: string;
}

export type QuestMetric = 'bosses' | 'combo' | 'accuracy';

export interface QuestDefinition {
  id: string;
  nameTH: string;
  descTH: string;
  target: number;
  metric: QuestMetric;
  rewardStones: number;
  rewardJade: number;
  unit: string;
}

export interface RivalBot {
  id: string;
  ign: string;
  classType: ClassType;
  rp: number;
  peakWpm: number;
  accuracy: number;
  avatarId: string;
  frameId: string;
  titleId: string;
  guild: string;
}

export interface LeaderboardEntry {
  id: string;
  ign: string;
  classType: ClassType;
  rp: number;
  peakWpm: number;
  accuracy: number;
  avatarId: string;
  frameId: string;
  titleId: string;
  guild: string;
  isPlayer: boolean;
  position: number;
  rankPosition: number;
}
