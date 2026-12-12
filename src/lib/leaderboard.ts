import type { LanguageMode, LeaderboardEntry, PlayerProfile } from '../types';
import { RIVALS } from './rivals';

export type BoardMetric = 'rp' | 'wpm';

function averageAccuracy(games: number, accuracySum: number): number {
  if (games <= 0) return 0;
  return Math.min(100, accuracySum / games);
}

export function buildLeaderboard(
  league: LanguageMode,
  profile: PlayerProfile | null,
  metric: BoardMetric = 'rp',
): LeaderboardEntry[] {
  const rivals = RIVALS[league].map<Omit<LeaderboardEntry, 'position' | 'rankPosition'>>((rival) => ({
    id: rival.id,
    ign: rival.ign,
    classType: rival.classType,
    rp: rival.rp,
    peakWpm: rival.peakWpm,
    accuracy: rival.accuracy,
    avatarId: rival.avatarId,
    frameId: rival.frameId,
    titleId: rival.titleId,
    guild: rival.guild,
    isPlayer: false,
  }));

  if (profile) {
    const stats = profile.stats[league];
    rivals.push({
      id: 'player',
      ign: profile.ign,
      classType: profile.classType,
      rp: stats.rp,
      peakWpm: stats.peakWpm,
      accuracy: averageAccuracy(stats.games, stats.accuracySum),
      avatarId: profile.equipped.avatarId,
      frameId: profile.equipped.frameId,
      titleId: profile.equipped.titleId,
      guild: 'สำนักของคุณ',
      isPlayer: true,
    });
  }

  const compare = (a: { rp: number; peakWpm: number; ign: string }, b: { rp: number; peakWpm: number; ign: string }) => {
    if (metric === 'wpm') {
      return b.peakWpm - a.peakWpm || b.rp - a.rp || a.ign.localeCompare(b.ign, 'th');
    }
    return b.rp - a.rp || b.peakWpm - a.peakWpm || a.ign.localeCompare(b.ign, 'th');
  };

  const rpOrder = [...rivals].sort((a, b) =>
    b.rp - a.rp || b.peakWpm - a.peakWpm || a.ign.localeCompare(b.ign, 'th'),
  );
  const rankPositions = new Map(rpOrder.map((entry, index) => [entry.id, index + 1]));

  return [...rivals]
    .sort(compare)
    .map((entry, index) => ({
      ...entry,
      position: index + 1,
      rankPosition: rankPositions.get(entry.id) ?? index + 1,
    }));
}

export function playerRankPosition(league: LanguageMode, profile: PlayerProfile | null): number | null {
  if (!profile) return null;
  const board = buildLeaderboard(league, profile, 'rp');
  return board.find((entry) => entry.isPlayer)?.position ?? null;
}

export function leaguePlayers(league: LanguageMode): number {
  return RIVALS[league].length + 1;
}
