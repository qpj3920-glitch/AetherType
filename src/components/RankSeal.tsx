import { cn } from '../lib/cn';
import type { RankInfo } from '../lib/rank';

export function RankSeal({ rank, size = 64, className }: { rank: RankInfo; size?: number; className?: string }) {
  const accent = rank.tierIndex >= 6 ? '#e9c97f' : rank.tierIndex >= 3 ? '#b9a0ff' : '#5ee3b3';
  const circumference = 2 * Math.PI * 21;

  return (
    <span
      className={cn('relative inline-grid shrink-0 place-items-center', className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`แรงค์ ${rank.labelTH}`}
      title={rank.labelTH}
    >
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
        <circle cx="32" cy="32" r="30" fill="rgba(9,9,16,0.72)" stroke="var(--color-line-2)" strokeWidth="1" />
        {Array.from({ length: 9 }, (_, index) => {
          const angle = (index / 9) * Math.PI * 2 - Math.PI / 2;
          const active = index <= rank.tierIndex;
          const x1 = 32 + Math.cos(angle) * 25.4;
          const y1 = 32 + Math.sin(angle) * 25.4;
          const x2 = 32 + Math.cos(angle) * 28.6;
          const y2 = 32 + Math.sin(angle) * 28.6;
          return (
            <line
              key={index}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={active ? accent : 'var(--color-line-2)'}
              strokeWidth={active ? 1.8 : 1}
              strokeLinecap="round"
              opacity={active ? 0.9 : 0.5}
            />
          );
        })}
        <circle cx="32" cy="32" r="21" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="2" />
        <circle
          cx="32"
          cy="32"
          r="21"
          fill="none"
          stroke={accent}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={`${circumference * rank.progress} ${circumference}`}
          transform="rotate(-90 32 32)"
          opacity="0.85"
        />
        <text
          x="32"
          y="31.5"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="14"
          fill={accent}
          fontFamily="var(--font-display)"
        >
          {rank.numeral}
        </text>
        <text x="32" y="45" textAnchor="middle" fontSize="5" letterSpacing="1.6" fill="var(--color-faint)">
          RANK
        </text>
      </svg>
      {rank.isEternal ? (
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-gold shadow-[0_0_10px_rgba(233,201,127,0.9)]" aria-hidden="true" />
      ) : null}
    </span>
  );
}
