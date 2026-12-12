import { cn } from '../lib/cn';
import type { RankInfo } from '../lib/rank';

const SEAL_BY_TIER = [
  'sparkle',
  'target',
  'star',
  'shield',
  'flame',
  'bolt',
  'crown',
];

export function RankSeal({ rank, size = 64, className }: { rank: RankInfo; size?: number; className?: string }) {
  const accent = rank.tierIndex >= 6 ? '#e9c97f' : rank.tierIndex >= 3 ? '#b9a0ff' : '#5ee3b3';
  const seal = SEAL_BY_TIER[Math.min(SEAL_BY_TIER.length - 1, Math.max(0, rank.tierIndex))];

  return (
    <span
      className={cn('rank-seal', className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`แรงค์ ${rank.labelTH}`}
      title={rank.labelTH}
    >
      <span
        className="rank-seal__ring"
        style={{
          background: `conic-gradient(${accent} ${Math.round(rank.progress * 360)}deg, rgba(255,255,255,0.08) 0deg)`,
        }}
        aria-hidden="true"
      />
      <img src={`/art/icons/${seal}.png`} alt="" aria-hidden="true" className="rank-seal__icon" />
      <span className="rank-seal__numeral" style={{ color: accent }}>
        {rank.numeral}
      </span>
      {rank.isEternal ? <span className="rank-seal__eternal" aria-hidden="true" /> : null}
    </span>
  );
}
