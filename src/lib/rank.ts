export const RP_PER_TIER = 1000;
export const ETERNAL_RP = 8500;
export const TOP_CUTOFF = 100;
export const TIER_BAND = RP_PER_TIER / 3;

export interface RankTier {
  index: number;
  th: string;
  en: string;
}

export const RANK_TIERS: readonly RankTier[] = [
  { index: 0, th: 'รวบรวมลมปราณ', en: 'Qi Gathering' },
  { index: 1, th: 'หล่อเลี้ยงรากฐาน', en: 'Foundation Forging' },
  { index: 2, th: 'แก่นทองคำ', en: 'Golden Core' },
  { index: 3, th: 'วิญญาณแรกกำเนิด', en: 'Nascent Soul' },
  { index: 4, th: 'กลั่นวิญญาณเป็นเทพ', en: 'Spirit Severing' },
  { index: 5, th: 'ผสานเต๋า', en: 'Dao Integration' },
  { index: 6, th: 'มหาปรภัสสร', en: 'Mahayana Radiance' },
  { index: 7, th: 'จุติเป็นเซียน', en: 'Celestial Ascension' },
  { index: 8, th: 'ราชันย์นิรันดร์', en: 'Eternal Sovereign' },
];

export const SUB_LABELS_TH = ['ต้น', 'กลาง', 'สูงสุด'] as const;
export const SUB_LABELS_EN = ['Early', 'Mid', 'Peak'] as const;
export const TIER_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'] as const;

export interface RankInfo {
  tierIndex: number;
  tierTH: string;
  tierEN: string;
  numeral: string;
  subIndex: number;
  subTH: string;
  subEN: string;
  labelTH: string;
  labelEN: string;
  rp: number;
  bandStart: number;
  bandEnd: number;
  progress: number;
  nextRp: number | null;
  isEternal: boolean;
  cappedByPosition: boolean;
}

export function getRank(rp: number, position?: number | null): RankInfo {
  const safeRp = Number.isFinite(rp) ? Math.max(0, Math.min(99999, Math.round(rp))) : 0;
  const insideTop = position == null || position <= TOP_CUTOFF;

  if (safeRp >= ETERNAL_RP && insideTop) {
    const tier = RANK_TIERS[8];
    const progress = Math.min(1, (safeRp - ETERNAL_RP) / 800);
    return {
      tierIndex: 8,
      tierTH: tier.th,
      tierEN: tier.en,
      numeral: TIER_NUMERALS[8],
      subIndex: 2,
      subTH: SUB_LABELS_TH[2],
      subEN: SUB_LABELS_EN[2],
      labelTH: `${tier.th} ขั้นสูงสุด`,
      labelEN: tier.en,
      rp: safeRp,
      bandStart: ETERNAL_RP,
      bandEnd: ETERNAL_RP + 800,
      progress,
      nextRp: null,
      isEternal: true,
      cappedByPosition: false,
    };
  }

  const cappedByPosition = safeRp >= ETERNAL_RP;
  const tierIndex = cappedByPosition ? 7 : Math.min(7, Math.floor(safeRp / RP_PER_TIER));
  const tier = RANK_TIERS[tierIndex];
  const within = cappedByPosition ? RP_PER_TIER - 1 : safeRp - tierIndex * RP_PER_TIER;
  const subIndex = Math.min(2, Math.floor(within / TIER_BAND));
  const bandStart = tierIndex * RP_PER_TIER + subIndex * TIER_BAND;
  const bandEnd = Math.min((tierIndex + 1) * RP_PER_TIER, bandStart + TIER_BAND);
  const progress = cappedByPosition ? 1 : Math.min(1, (within - subIndex * TIER_BAND) / TIER_BAND);

  return {
    tierIndex,
    tierTH: tier.th,
    tierEN: tier.en,
    numeral: TIER_NUMERALS[tierIndex],
    subIndex,
    subTH: SUB_LABELS_TH[subIndex],
    subEN: SUB_LABELS_EN[subIndex],
    labelTH: `${tier.th} ขั้น${SUB_LABELS_TH[subIndex]}`,
    labelEN: `${tier.en} ${SUB_LABELS_EN[subIndex]}`,
    rp: safeRp,
    bandStart,
    bandEnd,
    progress: Math.max(0, progress),
    nextRp: cappedByPosition ? null : Math.ceil(bandEnd),
    isEternal: false,
    cappedByPosition,
  };
}
