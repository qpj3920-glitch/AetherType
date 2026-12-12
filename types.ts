export type LanguageMode = 'TH' | 'EN';
export type ClassType = 'SWORD' | 'MAGE' | 'TAOIST';

export interface EquippedSkins {
  avatarId: string;
  frameId: string;
  bannerId: string;
  titleId: string;
  vfxSkinId: 'DEFAULT' | 'SAKURA' | 'LIGHTNING' | 'INK';
  sfxSkinId: 'DEFAULT' | 'MECH_BLUE' | 'GUQIN' | 'CRYSTAL';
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
