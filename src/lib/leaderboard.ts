import type { LanguageMode, LeaderboardEntry, PlayerProfile } from '../types';

export type BoardMetric = 'rp' | 'wpm';

export function localEntry(league: LanguageMode, profile: PlayerProfile): LeaderboardEntry {
  const stats = profile.stats[league];
  const accuracy = stats.games > 0 ? stats.accuracySum / stats.games : 0;
  return {
    id: 'player',
    ign: profile.ign,
    classType: profile.classType,
    rp: stats.rp,
    peakWpm: stats.peakWpm,
    accuracy,
    avatarId: profile.equipped.avatarId,
    frameId: profile.equipped.frameId,
    titleId: profile.equipped.titleId,
    guild: 'สำนักของคุณ',
    isPlayer: true,
    position: 1,
    rankPosition: 1,
  };
}

function compare(metric: BoardMetric) {
  return (a: LeaderboardEntry, b: LeaderboardEntry) => {
    if (metric === 'wpm') {
      return b.peakWpm - a.peakWpm || b.rp - a.rp || a.ign.localeCompare(b.ign, 'th');
    }
    return b.rp - a.rp || b.peakWpm - a.peakWpm || a.ign.localeCompare(b.ign, 'th');
  };
}

export function withPositions(entries: LeaderboardEntry[], metric: BoardMetric): LeaderboardEntry[] {
  const byMetric = [...entries].sort(compare(metric));
  const byRp = [...entries].sort(compare('rp'));
  const rpPosition = new Map(byRp.map((entry, index) => [entry.id, index + 1]));
  return byMetric.map((entry, index) => ({
    ...entry,
    position: index + 1,
    rankPosition: rpPosition.get(entry.id) ?? index + 1,
  }));
}

export function buildLeaderboard(
  league: LanguageMode,
  profile: PlayerProfile | null,
  metric: BoardMetric = 'rp',
): LeaderboardEntry[] {
  if (!profile) return [];
  return withPositions([localEntry(league, profile)], metric);
}

export function playerRankPosition(league: LanguageMode, profile: PlayerProfile | null): number | null {
  if (!profile) return null;
  const entry = buildLeaderboard(league, profile, 'rp')[0];
  return entry?.rankPosition ?? null;
}
