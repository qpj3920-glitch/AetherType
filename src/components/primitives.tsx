import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { formatNumber } from '../lib/format';
import { CLASS_INFO } from '../lib/gameData';
import type { ClassType } from '../types';
import { Icon, type IconName } from './Icon';

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: Array<{ value: T; label: ReactNode }>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div className={cn('segmented', className)} role="group" aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

const PROGRESS_TONES: Record<string, string> = {
  jade: 'bg-gradient-to-r from-[#2f9c7c] to-jade',
  gold: 'bg-gradient-to-r from-[#a4863f] to-gold',
  violet: 'bg-gradient-to-r from-[#6f5bb5] to-violet',
  coral: 'bg-gradient-to-r from-[#b04f42] to-coral',
};

export function ProgressBar({
  value,
  tone = 'jade',
  height = 8,
  className,
  label,
}: {
  value: number;
  tone?: 'jade' | 'gold' | 'violet' | 'coral';
  height?: number;
  className?: string;
  label?: string;
}) {
  const ratio = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <div
      className={cn('w-full overflow-hidden rounded-full bg-[#20202f]', className)}
      style={{ height }}
      role={label ? 'progressbar' : undefined}
      aria-label={label}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      aria-valuenow={label ? Math.round(ratio * 100) : undefined}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-500 ease-out', PROGRESS_TONES[tone])}
        style={{ width: `${ratio * 100}%` }}
      />
    </div>
  );
}

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = 'jade',
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: IconName;
  tone?: 'jade' | 'gold' | 'violet' | 'coral';
  className?: string;
}) {
  const toneClass = {
    jade: 'text-jade',
    gold: 'text-gold',
    violet: 'text-violet',
    coral: 'text-coral',
  }[tone];

  return (
    <div className={cn('stat-tile', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.72rem] leading-snug text-faint">{label}</p>
        {icon ? <Icon name={icon} size={16} className={toneClass} /> : null}
      </div>
      <p className={cn('num mt-2 font-display text-[1.5rem] leading-none', toneClass)}>{value}</p>
      {hint ? <p className="mt-1.5 text-[0.7rem] leading-snug text-faint">{hint}</p> : null}
    </div>
  );
}

export function CurrencyChip({
  kind,
  amount,
  compact = false,
}: {
  kind: 'stone' | 'jade';
  amount: number;
  compact?: boolean;
}) {
  const label = kind === 'stone' ? 'หินวิญญาณ' : 'หยกจักรพรรดิ';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs',
        kind === 'stone'
          ? 'border-jade/25 bg-jade/5 text-jade'
          : 'border-gold/30 bg-gold/5 text-gold',
      )}
      aria-label={`${label} ${formatNumber(amount)}`}
      title={label}
    >
      <Icon name={kind === 'stone' ? 'stone' : 'jade'} size={14} />
      <span className="num font-medium">{formatNumber(amount)}</span>
      {compact ? null : <span className="hidden text-[0.68rem] opacity-70 lg:inline">{label}</span>}
    </span>
  );
}

export function ClassBadge({ classType, withName = true }: { classType: ClassType; withName?: boolean }) {
  const info = CLASS_INFO[classType];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[0.7rem]"
      style={{
        borderColor: `${info.accent}55`,
        backgroundColor: `${info.accent}14`,
        color: info.accent,
      }}
    >
      <Icon name={info.glyph} size={13} />
      {withName ? info.nameTH : <span className="sr-only">{info.nameTH}</span>}
    </span>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
        <h2 className="h-section text-text">{title}</h2>
        {description ? <p className="mt-1.5 max-w-[58ch] text-sm leading-relaxed text-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon = 'scroll',
  title,
  description,
  action,
  className,
}: {
  icon?: IconName;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-10 text-center', className)}>
      <span className="grid h-12 w-12 place-items-center rounded-full border border-line bg-void/60 text-faint">
        <Icon name={icon} size={22} />
      </span>
      <p className="mt-4 font-display text-lg text-text">{title}</p>
      <p className="mt-1.5 max-w-[36ch] text-sm leading-relaxed text-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
