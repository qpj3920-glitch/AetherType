import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { buildLeaderboard, localEntry, withPositions, type BoardMetric } from './leaderboard';
import { useAuth } from '../state/AuthContext';
import type { LanguageMode, LeaderboardEntry, PlayerProfile } from '../types';

export function useLeaderboard(
  league: LanguageMode,
  metric: BoardMetric,
  profile: PlayerProfile | null,
): { entries: LeaderboardEntry[]; online: boolean; loading: boolean } {
  const { status } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [online, setOnline] = useState(false);
  const [loading, setLoading] = useState(status === 'online');

  const fallback = useMemo(() => buildLeaderboard(league, profile, metric), [league, profile, metric]);

  useEffect(() => {
    let cancelled = false;
    if (status !== 'online') {
      setEntries(fallback);
      setOnline(false);
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }
    setLoading(true);
    api
      .leaderboard(league, metric)
      .then((list) => {
        if (cancelled) return;
        let next = list;
        if (profile && !next.some((entry) => entry.isPlayer)) {
          next = [...next, localEntry(league, profile)];
        }
        setEntries(withPositions(next, metric));
        setOnline(true);
      })
      .catch(() => {
        if (cancelled) return;
        setEntries(fallback);
        setOnline(false);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, league, metric, profile?.ign, profile?.stats[league].rp, profile?.stats[league].peakWpm]);

  return { entries, online, loading };
}
